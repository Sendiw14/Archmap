// Lab measurements per route on a running production build.
// Usage: node docs/redesign/tools/measure.mjs <baseUrl> <out.json>
// Profiles: "desktop" (1440x900, no throttling) and "mobile-mid" (390x844, CPU 4x slowdown,
// 1.6 Mbps down / 750 kbps up / 150 ms RTT). Reports first-load JavaScript (decoded and gzip
// bytes of same-origin scripts), LCP, CLS, long-task total (a TBT proxy) and DOM node count.
// These are lab proxies on one machine, not Core Web Vitals field data and not Lighthouse.
import { writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { gzipSync } from "node:zlib";

const require = createRequire(path.resolve("apps/web/package.json"));
const { chromium } = require("@playwright/test");
const [baseURL, out] = process.argv.slice(2);

const ROUTES = [
  "/",
  "/demo",
  "/import",
  "/analyses/demo-archmap",
  "/analyses/demo-archmap/insights",
  "/analyses/demo-archmap/report",
  "/analyses/demo-synthetic-1000",
  "/docs",
  "/privacy",
];
const PROFILES = {
  desktop: { viewport: { width: 1440, height: 900 }, cpu: 1, net: null },
  "mobile-mid": {
    viewport: { width: 390, height: 844 },
    cpu: 4,
    net: { latency: 150, downloadThroughput: (1.6 * 1e6) / 8, uploadThroughput: (0.75 * 1e6) / 8 },
  },
};

const browser = await chromium.launch();
const result = {
  date: new Date().toISOString(),
  cpu: os.cpus()[0]?.model,
  cores: os.cpus().length,
  platform: `${os.platform()} ${os.release()}`,
  node: process.version,
  browser: `Chromium ${browser.version()}`,
  build:
    "next start (production build), memory-free: demo data only, cold browser context per route",
  profiles: {},
};

for (const [pname, p] of Object.entries(PROFILES)) {
  result.profiles[pname] = {
    cpuSlowdown: p.cpu,
    network: p.net ? "1.6 Mbps / 150 ms RTT" : "none",
    routes: {},
  };
  for (const route of ROUTES) {
    const ctx = await browser.newContext({
      baseURL,
      viewport: p.viewport,
      reducedMotion: "reduce",
    });
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem("archmap.demo.tour-dismissed", "1");
      } catch {}
      window.__m = { lcp: 0, cls: 0, longMs: 0 };
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__m.lcp = e.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__m.longMs += Math.max(0, e.duration - 50);
      }).observe({ type: "longtask", buffered: true });
    });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    if (p.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });
    if (p.net) await cdp.send("Network.emulateNetworkConditions", { offline: false, ...p.net });
    const js = { decoded: 0, gzip: 0, files: 0 };
    page.on("response", async (r) => {
      const u = new URL(r.url());
      if (u.origin !== new URL(baseURL).origin) return;
      if (!(r.headers()["content-type"] ?? "").includes("javascript")) return;
      try {
        const b = await r.body();
        js.decoded += b.length;
        js.gzip += gzipSync(b).length;
        js.files += 1;
      } catch {}
    });
    const t0 = Date.now();
    await page.goto(route, { waitUntil: "networkidle", timeout: 120_000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => ({
      ...window.__m,
      dom: document.getElementsByTagName("*").length,
    }));
    result.profiles[pname].routes[route] = {
      firstLoadJsKiB: {
        decoded: +(js.decoded / 1024).toFixed(1),
        gzip: +(js.gzip / 1024).toFixed(1),
        files: js.files,
      },
      lcpMs: Math.round(m.lcp),
      cls: +m.cls.toFixed(4),
      longTaskOver50msTotalMs: Math.round(m.longMs),
      domNodes: m.dom,
      networkIdleMs: Date.now() - t0,
    };
    await ctx.close();
    console.log(pname, route, JSON.stringify(result.profiles[pname].routes[route]));
  }
}
await browser.close();
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
