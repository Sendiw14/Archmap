// P4 font spike: layout shift and swap cost of a Newsreader display face with and without a size-adjusted fallback.
// node docs/redesign/spikes/fonts.mjs <path to newsreader latin 500 woff2> docs/redesign/evidence/p4/fonts.json
// The font file is downloaded outside the repository for measurement only (SIL OFL, Google Fonts). Nothing here ships.
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "../../..");
const { chromium } = createRequire(path.join(root, "apps/web/package.json"))("@playwright/test");
const fontPath = process.argv[2];
const out = process.argv[3] ?? path.join(root, "docs/redesign/evidence/p4/fonts.json");
const font = readFileSync(fontPath);
const SAMPLE =
  "Every import points at the line that created it. The dependency is a citation, so the page is a ledger.";

const page = (variant, adj) => `<!doctype html><meta charset=utf-8><style>
@font-face{font-family:NR;src:url(/nr.woff2) format('woff2');font-weight:500;font-display:swap}
@font-face{font-family:NRFallback;src:local('Times New Roman');${adj ? `size-adjust:${adj.size}%;ascent-override:${adj.asc}%;descent-override:${adj.desc}%;line-gap-override:0%;` : ""}}
body{margin:0;padding:24px;font:400 16px/1.55 Arial,sans-serif;width:1100px}
h1{font-family:NR,${variant === "adjusted" ? "NRFallback" : "'Times New Roman'"},serif;font-weight:500;font-size:64px;line-height:1.15;margin:0 0 16px;max-width:900px}
p{max-width:680px}
</style><h1 id=h>${SAMPLE}</h1><p>Body copy in the interface face follows the heading and must not move when the display face arrives. ${SAMPLE}</p><p>Second paragraph. ${SAMPLE}</p>`;

const server = createServer((req, res) => {
  if (req.url === "/nr.woff2") {
    setTimeout(() => {
      res.writeHead(200, { "content-type": "font/woff2" });
      res.end(font);
    }, 0);
    return;
  }
  const m = /^\/p\/(\w+)\/?(\d+)?\/?(\d+)?\/?(\d+)?/.exec(req.url) ?? [];
  const adj = m[1] === "adjusted" ? { size: m[2], asc: m[3], desc: m[4] } : null;
  res.writeHead(200, { "content-type": "text/html" });
  res.end(page(m[1] ?? "plain", adj));
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch();

// 1. derive size-adjust from real widths: same text in the loaded web font and in the fallback
const probe = await (await browser.newContext()).newPage();
await probe.goto(`http://localhost:${port}/p/plain`);
await probe.evaluate(() => document.fonts.ready);
await probe.waitForTimeout(500);
const widths = await probe.evaluate(async (text) => {
  await document.fonts.load("500 64px NR");
  const c = document.createElement("canvas").getContext("2d");
  c.font = "500 64px NR";
  const web = c.measureText(text).width;
  c.font = "500 64px 'Times New Roman'";
  const fb = c.measureText(text).width;
  return { web, fb };
}, SAMPLE);
const size = +((widths.web / widths.fb) * 100).toFixed(2);
// Newsreader hhea: ascent 0.735, descent 0.265 (fontTools). Overrides are relative to the adjusted size.
const asc = +((0.735 / (size / 100)) * 100).toFixed(2);
const desc = +((0.265 / (size / 100)) * 100).toFixed(2);

const run = async (variant, path_) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (0.75 * 1024 * 1024) / 8,
  });
  await p.addInitScript(() => {
    window.__cls = 0;
    window.__shifts = [];
    new PerformanceObserver((l) => {
      for (const e of l.getEntries())
        if (!e.hadRecentInput) {
          window.__cls += e.value;
          window.__shifts.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime) });
        }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await p.goto(`http://localhost:${port}${path_}`);
  const swap = await p.evaluate(async () => {
    const t = performance.now();
    await document.fonts.load("500 64px NR");
    await document.fonts.ready;
    return Math.round(performance.now() - 0 > 0 ? performance.now() : t);
  });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => ({
    cls: +window.__cls.toFixed(4),
    shifts: window.__shifts,
    fontLoaded: document.fonts.check("500 64px NR"),
  }));
  await ctx.close();
  return { variant, swapSeenAtMs: swap, ...r };
};
const results = [
  await run("unadjusted Times New Roman fallback", "/p/plain"),
  await run("size-adjusted fallback", `/p/adjusted/${size}/${asc}/${desc}`),
];
await browser.close();
server.close();
const rec = {
  date: new Date().toISOString().slice(0, 10),
  fontBytes: font.length,
  derived: { widths, sizeAdjustPct: size, ascentOverridePct: asc, descentOverridePct: desc },
  network: "CDP 1.6 Mbps down, 150 ms latency",
  results,
};
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(rec, null, 2) + "\n");
console.log(JSON.stringify(rec));
