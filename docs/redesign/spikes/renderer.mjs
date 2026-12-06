// P4 renderer spike: measures the shipped renderer (React Flow + ELK in a Web Worker, production build) on synthetic graphs.
// node docs/redesign/spikes/renderer.mjs http://localhost:3200 docs/redesign/evidence/p4/renderer.json
// Method notes live in docs/redesign/adr-drafts or the renderer ADR. Numbers are one laptop, headless Chromium, 1440x900.
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "../../..");
const { chromium } = createRequire(path.join(root, "apps/web/package.json"))("@playwright/test");
const base = process.argv[2] ?? "http://localhost:3200";
const out = process.argv[3] ?? path.join(root, "docs/redesign/evidence/p4/renderer.json");
const pct = (xs, p) =>
  [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.ceil(xs.length * p) - 1)];
const r1 = (n) => Math.round(n * 10) / 10;

const browser = await chromium.launch();
const rows = [];

async function run({ size, grouping, throttle }) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem("archmap.demo.tour-dismissed", "1"));
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  if (throttle > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  const row = { size, grouping, cpuThrottle: throttle };
  const t0 = Date.now();
  await page.goto(`${base}/analyses/demo-synthetic-${size}`);
  const canvas = page.getByRole("region", { name: "Dependency graph" });
  await canvas.locator(".react-flow__node").first().waitFor({ timeout: 180_000 });
  row.firstNodeMs = Date.now() - t0;

  if (grouping !== "auto") {
    await page.getByRole("tab", { name: "View" }).click();
    const t1 = Date.now();
    await page.locator("#grouping").selectOption(grouping);
    await page.waitForFunction(() => !document.body.innerText.includes("Updating layout"), null, {
      timeout: 180_000,
      polling: 100,
    });
    await page.waitForTimeout(500);
    await page.waitForFunction(() => !document.body.innerText.includes("Updating layout"), null, {
      timeout: 180_000,
      polling: 100,
    });
    row.regroupToStableMs = Date.now() - t1;
  }
  await page.waitForTimeout(800);
  row.layoutLabel =
    (
      await page
        .getByText(/ELK \w+ layout/)
        .first()
        .textContent()
        .catch(() => null)
    )?.trim() ?? null;
  row.domNodes = await page.locator(".react-flow__node").count();
  row.domEdges = await page.locator(".react-flow__edge").count();
  const heap = async () =>
    (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === "JSHeapUsedSize")
      .value /
    2 ** 20;
  row.heapMiB = r1(await heap());

  // frame times during a pan (drag) and a zoom (wheel)
  await page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const tick = (t) => {
      window.__frames.push(t - last);
      last = t;
      window.__raf = requestAnimationFrame(tick);
    };
    window.__raf = requestAnimationFrame(tick);
  });
  const box = await canvas.boundingBox();
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  const frames = async (fn) => {
    await page.evaluate(() => {
      window.__frames.length = 0;
    });
    await fn();
    await page.waitForTimeout(150);
    return page.evaluate(() => window.__frames.slice());
  };
  const pan = await frames(async () => {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let i = 0; i < 40; i++) await page.mouse.move(cx - i * 8, cy - i * 4);
    await page.mouse.up();
  });
  const zoom = await frames(async () => {
    await page.mouse.move(cx, cy);
    for (let i = 0; i < 20; i++) {
      await page.mouse.wheel(0, i < 10 ? -120 : 120);
    }
  });
  const stat = (f) => ({
    frames: f.length,
    p50: r1(pct(f, 0.5)),
    p95: r1(pct(f, 0.95)),
    max: r1(Math.max(...f)),
    over33ms: f.filter((x) => x > 33.4).length,
  });
  row.pan = stat(pan);
  row.zoom = stat(zoom);

  // selection latency: click a visible module, two animation frames
  const sel = [];
  const nodes = canvas.locator(".react-flow__node");
  const n = Math.min(await nodes.count(), 8);
  for (let i = 0; i < n; i++) {
    const ms = await nodes.nth(i).evaluate(async (el) => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const t = performance.now();
      el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      await frame();
      return performance.now() - t;
    });
    sel.push(ms);
  }
  row.selection = { samples: sel.length, p50: r1(pct(sel, 0.5)), max: r1(Math.max(...sel)) };
  row.heapAfterMiB = r1(await heap());
  await ctx.close();
  return row;
}

const plan = [
  ...[100, 500, 1000, 5000].map((size) => ({ size, grouping: "auto", throttle: 1 })),
  ...[100, 500, 1000].map((size) => ({ size, grouping: "none", throttle: 1 })),
  ...[1000, 5000].map((size) => ({ size, grouping: "auto", throttle: 4 })),
  ...[500, 1000].map((size) => ({ size, grouping: "none", throttle: 4 })),
];
for (const p of plan) {
  try {
    const r = await run(p);
    rows.push(r);
    console.log(JSON.stringify(r));
  } catch (e) {
    rows.push({ ...p, error: String(e.message).split("\n")[0] });
    console.log("ERR", JSON.stringify(p), String(e.message).split("\n")[0]);
  }
}
await browser.close();
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(
  out,
  JSON.stringify(
    {
      date: new Date().toISOString().slice(0, 10),
      device: {
        cpu: os.cpus()[0]?.model,
        cores: os.cpus().length,
        memGB: Math.round(os.totalmem() / 2 ** 30),
        node: process.version,
        browser: `Chromium ${browser.version()}`,
      },
      method:
        "production build, headless, 1440x900, fresh context per row; pan = 40 mouse moves while dragging, zoom = 20 wheel events; frame times from requestAnimationFrame deltas; selection = synthetic click then two animation frames",
      rows,
    },
    null,
    2,
  ) + "\n",
);
