import { expect, test } from "@playwright/test";
import { STATIC_ROUTES, dismissTour } from "./helpers";

/**
 * Automated parts of docs/a11y/manual-test-plan.md: reflow, text spacing, forced colors and keyboard
 * traversal. Passing here does not make A11Y-003 Verified; that needs the manual screen-reader runs.
 */
const ROUTES = STATIC_ROUTES.filter((r) => r !== "/this-page-does-not-exist");
const noHorizontalScroll = () =>
  document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;

test.describe("reflow at 320 CSS px (equals 400% zoom of 1280 px)", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const route of ROUTES)
    test(`no horizontal page scroll: ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator("main").first()).toBeVisible();
      expect(await page.evaluate(noHorizontalScroll)).toBe(true);
    });
});

test.describe("text spacing override (WCAG 1.4.12)", () => {
  for (const route of ["/", "/import", "/docs/cli"])
    test(`content survives increased spacing: ${route}`, async ({ page }) => {
      await page.goto(route);
      await page.evaluate(() => {
        const st = document.createElement("style");
        st.textContent = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
          p { margin-bottom: 2em !important; }`;
        document.head.append(st);
      });
      await expect(page.locator("main").first()).toBeVisible();
      expect(await page.evaluate(noHorizontalScroll)).toBe(true);
    });
});

test.describe("forced colors", () => {
  test.use({ colorScheme: "light" });
  for (const route of ["/", "/import", "/analyses/demo-circular"])
    test(`renders with forced-colors active: ${route}`, async ({ page, context }) => {
      await dismissTour(context);
      await page.emulateMedia({ forcedColors: "active" });
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      const matches = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
      // WebKit does not implement the emulation; skip the claim there rather than pass vacuously.
      test.skip(!matches, "forced-colors emulation not supported by this engine");
      expect(await page.evaluate(noHorizontalScroll)).toBe(true);
    });
});

test.describe("keyboard traversal", () => {
  for (const route of ["/", "/import", "/docs"])
    test(`every tab stop shows a focus indicator and focus never leaves the page: ${route}`, async ({
      page,
    }, testInfo) => {
      // Safari's default Tab order skips links (Option+Tab is needed), so the count below would be meaningless.
      test.skip(testInfo.project.name === "webkit", "WebKit default Tab order skips links");
      await page.goto(route);
      const seen = new Set<string>();
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press("Tab");
        // Under reduced motion the global rule gives every property a 0.01 ms transition, so a style read in
        // the same frame still shows the old value. Let two frames pass before reading.
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        );
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el);
          // SVG graph nodes show focus as a thicker stroke on their first rect, not an outline.
          const rect = el instanceof SVGElement ? el.querySelector(":scope > rect") : null;
          const ring =
            (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) ||
            cs.boxShadow !== "none" ||
            (rect !== null && parseFloat(getComputedStyle(rect).strokeWidth) >= 3);
          const r = el.getBoundingClientRect();
          return {
            key: `${el.tagName}:${el.getAttribute("href") ?? el.textContent?.trim().slice(0, 30)}`,
            ring,
            sized: r.width > 0 && r.height > 0,
          };
        });
        if (!info) break; // focus left the document (browser chrome): the page was fully traversed
        expect(info.sized, info.key).toBe(true);
        expect(info.ring, `no focus indicator on ${info.key}`).toBe(true);
        seen.add(info.key);
      }
      expect(seen.size).toBeGreaterThan(3);
    });
});
