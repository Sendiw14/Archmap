// P4 animation spike: browser support for the CSS features motion.md would use, and the frame cost of the hero contract.
// node docs/redesign/spikes/animation.mjs docs/redesign/evidence/p4/animation.json
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "../../..");
const pw = createRequire(path.join(root, "apps/web/package.json"))("@playwright/test");
const out = process.argv[2] ?? path.join(root, "docs/redesign/evidence/p4/animation.json");

const supports = () => ({
  scrollDrivenView: CSS.supports("animation-timeline: view()"),
  scrollDrivenScroll: CSS.supports("animation-timeline: scroll()"),
  animationRange: CSS.supports("animation-range: entry 0% cover 40%"),
  viewTransitionApi: typeof document.startViewTransition === "function",
  crossDocumentViewTransition: typeof CSSViewTransitionRule !== "undefined",
  startingStyle: typeof CSSStartingStyleRule !== "undefined",
  waapi: typeof Element.prototype.animate === "function",
  intersectionObserver: typeof IntersectionObserver === "function",
  scrollend: "onscrollend" in window,
  reducedMotionQuery: matchMedia("(prefers-reduced-motion: reduce)").media !== "not all",
});

// 60 SVG groups fading in with a 28 ms stagger: the hero graph contract in motion.md.
const HERO = `<!doctype html><style>
@keyframes f{from{opacity:0}to{opacity:1}} g{animation:f 480ms cubic-bezier(.2,.7,.2,1) both}
</style><svg width="1200" height="700" id="s"></svg>`;

const rows = {};
for (const [name, type] of [
  ["chromium", pw.chromium],
  ["firefox", pw.firefox],
  ["webkit", pw.webkit],
]) {
  const browser = await type.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.setContent(HERO);
  const sup = await page.evaluate(supports);
  const frame = await page.evaluate(async () => {
    const svg = document.getElementById("s");
    const NS = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 60; i++) {
      const g = document.createElementNS(NS, "g");
      g.style.animationDelay = `${i * 28}ms`;
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("x", String((i % 10) * 110));
      r.setAttribute("y", String(Math.floor(i / 10) * 90 + 20));
      r.setAttribute("width", "100");
      r.setAttribute("height", "50");
      r.setAttribute("fill", "none");
      r.setAttribute("stroke", "#000");
      g.appendChild(r);
      svg.appendChild(g);
    }
    const d = [];
    let last = performance.now();
    await new Promise((res) => {
      const t0 = last;
      const tick = (t) => {
        d.push(t - last);
        last = t;
        if (t - t0 < 2400) requestAnimationFrame(tick);
        else res();
      };
      requestAnimationFrame(tick);
    });
    d.sort((a, b) => a - b);
    return {
      frames: d.length,
      p50: +d[Math.floor(d.length / 2)].toFixed(1),
      p95: +d[Math.ceil(d.length * 0.95) - 1].toFixed(1),
      max: +d[d.length - 1].toFixed(1),
    };
  });
  rows[name] = { version: browser.version(), supports: sup, heroOpacity60Elements: frame };
  if (name === "chromium") {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p2 = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p2);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p2.setContent(HERO);
    rows.chromiumCpu4x = await p2.evaluate(async () => {
      const svg = document.getElementById("s");
      const NS = "http://www.w3.org/2000/svg";
      for (let i = 0; i < 60; i++) {
        const g = document.createElementNS(NS, "g");
        g.style.animationDelay = `${i * 28}ms`;
        const r = document.createElementNS(NS, "rect");
        r.setAttribute("x", String((i % 10) * 110));
        r.setAttribute("y", String(Math.floor(i / 10) * 90 + 20));
        r.setAttribute("width", "100");
        r.setAttribute("height", "50");
        r.setAttribute("fill", "none");
        r.setAttribute("stroke", "#000");
        g.appendChild(r);
        svg.appendChild(g);
      }
      const d = [];
      let last = performance.now();
      await new Promise((res) => {
        const t0 = last;
        const tick = (t) => {
          d.push(t - last);
          last = t;
          if (t - t0 < 2400) requestAnimationFrame(tick);
          else res();
        };
        requestAnimationFrame(tick);
      });
      d.sort((a, b) => a - b);
      return {
        frames: d.length,
        p50: +d[Math.floor(d.length / 2)].toFixed(1),
        p95: +d[Math.ceil(d.length * 0.95) - 1].toFixed(1),
        max: +d[d.length - 1].toFixed(1),
      };
    });
  }
  await browser.close();
}
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(
  out,
  JSON.stringify(
    {
      date: new Date().toISOString().slice(0, 10),
      method:
        "feature detection in each installed Playwright browser; 60 SVG groups, opacity 0 to 1, 28 ms stagger, 480 ms, frame deltas over 2.4 s",
      rows,
    },
    null,
    2,
  ) + "\n",
);
console.log(JSON.stringify(rows, null, 1));
