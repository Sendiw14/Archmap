import { expect, test } from "@playwright/test";
import { dismissTour } from "./helpers";

/**
 * Layout stability on a phone-class device (P10 defect D4).
 * Lab conditions match docs/redesign/evidence/p10/lab-metrics.json "mobile-mid": 4x CPU slowdown,
 * 1.6 Mbps, 150 ms round trip. They are needed because on a fast connection the late content that
 * moved the page had already arrived by first paint. Chromium only (CDP throttling and the
 * layout-shift entry type). Budget 0.02, well inside the "good" threshold of 0.1.
 */
const BUDGET = 0.02;

test.describe("layout shift on a phone", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "needs Chromium CDP and layout-shift");
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  test.beforeEach(async ({ context }) => dismissTour(context));

  for (const route of ["/import", "/demo", "/analyses/demo-archmap"]) {
    test(`${route} stays put while it hydrates and loads data`, async ({ page, context }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number; __shifts: string[] };
        w.__cls = 0;
        w.__shifts = [];
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as {
            hadRecentInput: boolean;
            value: number;
            sources?: { node?: Node }[];
          }[]) {
            if (e.hadRecentInput) continue;
            w.__cls += e.value;
            w.__shifts.push(
              `${e.value.toFixed(4)} ${(e.sources ?? []).map((s) => (s.node as Element | undefined)?.className ?? "?").join(" | ")}`,
            );
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      // the late health answer that adds a warning is the case that used to push the form down
      if (route === "/import") await page.route("**/health/ready", (r) => r.abort());
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6e6 / 8) | 0,
        uploadThroughput: (750e3 / 8) | 0,
      });
      await page.goto(route);
      await page.waitForLoadState("load");
      await page.waitForTimeout(7000);
      const { cls, shifts } = await page.evaluate(() => {
        const w = window as unknown as { __cls: number; __shifts: string[] };
        return { cls: w.__cls, shifts: w.__shifts };
      });
      expect(cls, `layout shifts: ${shifts.join(" ;; ")}`).toBeLessThan(BUDGET);
    });
  }
});

test.describe("demo banner is in the server HTML (P10 defect D5)", () => {
  test.use({ javaScriptEnabled: false });
  test("/demo carries its banner before any script runs", async ({ page }) => {
    await page.goto("/demo");
    await expect(page.getByText("Real ARCHMAP analyzer output for")).toBeVisible();
    await expect(page.getByText("Demonstration data").first()).toBeVisible();
  });
});
