// Capture every route and state at the seven quality-contract widths.
// Usage: node docs/redesign/tools/capture.mjs <baseUrl> <outDir> [--only=<substring>]
// Needs a running production build (pnpm --filter @archmap/web start) and, for the
// hosted states, nothing else: the states are mocked at the network layer, as in
// apps/web/e2e/screenshots.spec.ts. Output: JPEG (quality 72) plus manifest.json.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.resolve("apps/web/package.json"));
const { chromium } = require("@playwright/test");

const [baseURL, outDir] = process.argv.slice(2);
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
if (!baseURL || !outDir) throw new Error("usage: capture.mjs <baseUrl> <outDir>");
mkdirSync(outDir, { recursive: true });

const WIDTHS = [360, 390, 430, 768, 1024, 1440, 1920];
const HEIGHT = (w) => (w >= 1024 ? 900 : w >= 768 ? 1024 : 844);
const MOCK_ID = "3f2b8d3e-7f0a-4a52-9c1f-0e5f2f0d6a11";
const summary = (status, extra = {}) => ({
  id: MOCK_ID,
  repository: {
    owner: "mock-owner",
    repo: "mock-repo",
    url: "https://github.com/mock-owner/mock-repo",
  },
  ref: null,
  commit: "a".repeat(40),
  status,
  error: null,
  analyzerVersion: "0.1.0",
  schemaVersion: "1.0.0",
  stats: null,
  createdAt: new Date(Date.now() - 20_000).toISOString(),
  updatedAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 23 * 3600_000).toISOString(),
  ...extra,
});

// [name, route, fullPage, setup(page)]
const ROUTES = [
  ["home", "/", true],
  ["demo", "/demo", false],
  ["import", "/import", true],
  ["analysis-graph", "/analyses/demo-archmap", false],
  ["analysis-graph-cycle", "/analyses/demo-circular?cycle=first", false],
  ["analysis-graph-large", "/analyses/demo-synthetic-1000", false],
  ["analysis-insights", "/analyses/demo-archmap/insights", true],
  [
    "analysis-files",
    `/analyses/demo-archmap/files?node=${encodeURIComponent("file:packages/graph-core/src/index.ts")}`,
    true,
  ],
  ["analysis-report", "/analyses/demo-archmap/report", true],
  ["docs", "/docs", true],
  ["docs-getting-started", "/docs/getting-started", true],
  ["docs-cli", "/docs/cli", true],
  ["docs-architecture", "/docs/architecture", true],
  ["docs-analysis-coverage", "/docs/analysis-coverage", true],
  ["docs-troubleshooting", "/docs/troubleshooting", true],
  ["privacy", "/privacy", true],
  ["security", "/security", true],
  ["not-found", "/this-page-does-not-exist", true],
];

const MOCKED = [
  ["in-progress", 200, () => summary("analyzing")],
  [
    "failed",
    200,
    () => summary("failed", { error: { code: "limit_exceeded", message: "too many files" } }),
  ],
  ["cancelled", 200, () => summary("cancelled")],
  ["expired", 410, () => ({ error: { code: "expired", message: "x" } })],
  ["not-found", 404, () => ({ error: { code: "not_found", message: "x" } })],
];

const manifest = [];
const browser = await chromium.launch();

async function shot(page, name, width, full) {
  const file = `${name}-${width}.jpg`;
  await page.waitForTimeout(900);
  await page.screenshot({
    path: path.join(outDir, file),
    fullPage: full,
    type: "jpeg",
    quality: 72,
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  manifest.push({ name, width, file, fullPage: full, horizontalOverflowPx: overflow });
}

for (const width of WIDTHS) {
  const ctx = await browser.newContext({
    baseURL,
    viewport: { width, height: HEIGHT(width) },
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("archmap.demo.tour-dismissed", "1");
    } catch {}
  });
  const open = async () => {
    const page = await ctx.newPage();
    await page.route("**/health/ready", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: '{"status":"ok"}' }),
    );
    return page;
  };
  const wanted = (n) => !only || n.includes(only);

  for (const [name, route, full] of ROUTES) {
    if (!wanted(name)) continue;
    const page = await open();
    await page.goto(route, { waitUntil: "networkidle" }).catch(() => {});
    await shot(page, name, width, full);
    await page.close();
  }

  if (wanted("state-demo-selection")) {
    const page = await open();
    await page.goto("/demo", { waitUntil: "networkidle" });
    const node = page.locator(".react-flow__node").filter({ hasText: "index.ts" }).first();
    if (await node.count()) await node.click().catch(() => {});
    else
      await page
        .locator("button[data-row]")
        .first()
        .click()
        .catch(() => {});
    await shot(page, "state-demo-selection", width, false);
    await page.close();
  }
  if (wanted("state-demo-walkthrough")) {
    const page = await open();
    await page.goto("/demo", { waitUntil: "networkidle" });
    await page
      .getByRole("button", { name: "Walkthrough" })
      .click()
      .catch(() => {});
    await shot(page, "state-demo-walkthrough", width, false);
    await page.close();
  }
  if (wanted("state-list-view")) {
    const page = await open();
    await page.goto("/analyses/demo-archmap", { waitUntil: "networkidle" });
    await page
      .getByRole("button", { name: "List" })
      .click()
      .catch(() => {});
    await shot(page, "state-list-view", width, false);
    await page.close();
  }
  if (wanted("state-import-error")) {
    const page = await open();
    await page.goto("/import", { waitUntil: "networkidle" });
    await page.getByLabel("GitHub repository").fill("https://gitlab.com/o/r");
    await page.getByRole("button", { name: /Analyze repository/ }).click();
    await shot(page, "state-import-error", width, true);
    await page.close();
  }
  if (wanted("state-import-rate-limited")) {
    const page = await open();
    await page.route("**/v1/analyses", (r) =>
      r.fulfill({
        status: 429,
        contentType: "application/json",
        body: '{"error":{"code":"rate_limited","message":"x"}}',
        headers: { "retry-after": "1800" },
      }),
    );
    await page.goto("/import", { waitUntil: "networkidle" });
    await page.getByLabel("GitHub repository").fill("owner/repo");
    await page.getByRole("button", { name: /Analyze repository/ }).click();
    await page.getByRole("alert").filter({ hasText: "Too many analyses" }).waitFor();
    await shot(page, "state-import-rate-limited", width, true);
    await page.close();
  }
  for (const [name, status, body] of MOCKED) {
    if (!wanted(`state-analysis-${name}`)) continue;
    const page = await open();
    await page.route(`**/v1/analyses/${MOCK_ID}`, (r) =>
      r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body()) }),
    );
    await page.goto(`/analyses/${MOCK_ID}`);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await shot(page, `state-analysis-${name}`, width, true);
    await page.close();
  }
  await ctx.close();
  console.log(`width ${width} done (${manifest.length} shots)`);
}

await browser.close();
writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
