import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { dismissTour } from "./helpers";

/**
 * Memory growth over repeated open and close of an analysis (Chromium only, needs CDP).
 *   PERF=1 pnpm --filter @archmap/web test:e2e memory --project=chromium
 * Leaves the graph view for Insights and returns 50 times (client-side navigation, so the graph unmounts and remounts), forcing GC before each reading. A lab check for
 * a leak that grows with every visit, not a statement about any real device.
 */
test.skip(process.env.PERF !== "1", "set PERF=1 to benchmark");

const CYCLES = 50;
const WARMUP = 5;
const BUDGET_MB = 25;

test("heap does not grow with repeated open and close of an analysis", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "uses the Chrome DevTools protocol");
  test.setTimeout(180_000);
  await dismissTour(context);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  const heapMb = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    const { metrics } = await cdp.send("Performance.getMetrics");
    return metrics.find((m) => m.name === "JSHeapUsedSize")!.value / 1048576;
  };
  // Client-side navigation only: a full page load would discard the heap and make the test vacuous.
  const nav = page.getByRole("navigation", { name: "Analysis sections" });
  await page.goto("/analyses/demo-circular");
  await expect(page.getByRole("region", { name: "Dependency graph" })).toBeVisible();
  const visit = async () => {
    await nav.getByRole("link", { name: "Insights" }).click();
    await expect(page.getByRole("heading", { name: "Repository metrics" })).toBeVisible();
    await nav.getByRole("link", { name: "Graph" }).click();
    await expect(page.getByRole("region", { name: "Dependency graph" })).toBeVisible();
  };
  for (let i = 0; i < WARMUP; i++) await visit();
  const start = await heapMb();
  const samples = [start];
  for (let i = 0; i < CYCLES; i++) {
    await visit();
    if ((i + 1) % 10 === 0) samples.push(await heapMb());
  }
  const growth = samples.at(-1)! - start;
  const dir = path.resolve(import.meta.dirname, "../test-results");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    path.join(dir, "memory.json"),
    JSON.stringify(
      { cycles: CYCLES, startMb: start, samplesMb: samples, growthMb: growth },
      null,
      2,
    ),
  );
  expect(growth).toBeLessThan(BUDGET_MB);
});
