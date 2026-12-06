import { expect, test } from "@playwright/test";
import { expectNoSeriousViolations } from "./helpers";

// Primitive accessibility parity tests (RDX-024): focus return, trap, Escape, aria-modal, live regions,
// roving tabindex, in both densities. Runs against the gallery route of the test build.
test.describe("component gallery", () => {
  test.use({ reducedMotion: "reduce" });
  test.beforeEach(async ({ page }) => {
    await page.goto("/gallery");
    await expect(page.getByRole("heading", { level: 1, name: "Component gallery" })).toBeVisible();
  });

  for (const density of ["Comfortable", "Compact"]) {
    test(`axe: zero serious or critical violations, ${density} density`, async ({ page }) => {
      await page.getByRole("radio", { name: density }).click();
      await expectNoSeriousViolations(page);
    });
  }

  test("every section has a heading and the page has one h1", async ({ page }) => {
    await expect(page.locator("h1")).toHaveCount(1);
    const sections = page.locator("[data-gallery-section]");
    expect(await sections.count()).toBeGreaterThanOrEqual(10);
    for (const s of await sections.all())
      await expect(s.getByRole("heading").first()).toBeVisible();
  });

  test("segmented control: one tab stop, arrows select, Home and End jump", async ({ page }) => {
    const group = page.getByRole("radiogroup", { name: "Group by" });
    const radios = group.getByRole("radio");
    await expect(radios.filter({ has: page.locator(":scope") })).toHaveCount(3);
    await radios.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await expect(radios.nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(radios.nth(2)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(radios.nth(0)).toBeFocused();
    await expect(radios.nth(0)).toHaveAttribute("tabindex", "0");
    await expect(radios.nth(1)).toHaveAttribute("tabindex", "-1");
  });

  test("segmented control: selection is not carried by colour alone", async ({ page }) => {
    const on = page
      .getByRole("radiogroup", { name: "Direction" })
      .getByRole("radio", { checked: true });
    await expect(on.locator("svg")).toHaveCount(1);
    const off = page
      .getByRole("radiogroup", { name: "Direction" })
      .getByRole("radio", { checked: false });
    await expect(off.locator("svg")).toHaveCount(0);
  });

  test("tabs: roving tabindex and panel labelled by its tab", async ({ page }) => {
    const tabs = page.getByRole("tablist", { name: "View" }).getByRole("tab");
    await tabs.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel", { name: "Graph" })).toContainText("Panel for graph");
    await page.keyboard.press("Home");
    await expect(tabs.nth(0)).toBeFocused();
  });

  test("dialog: aria-modal, focus moves in and is trapped, Escape closes, focus returns", async ({
    page,
  }) => {
    const opener = page.getByRole("button", { name: "Open help dialog" });
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("toasts: success is a polite status, error is an alert, both dismissible", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Show success toast" }).click();
    const region = page.getByRole("region", { name: "Notifications" });
    await expect(region.getByRole("status")).toContainText("Exported archmap.svg");
    await page.getByRole("button", { name: "Show error toast" }).click();
    await expect(region.getByRole("alert")).toContainText("Export failed");
    await region.getByRole("button", { name: "Dismiss notification" }).first().click();
    await expect(region.getByRole("status")).toHaveCount(0);
  });

  test("tooltip: shown on focus, described by, dismissed with Escape", async ({ page }) => {
    const btn = page.getByRole("button", { name: "Search modules" });
    await btn.focus();
    const tip = page.getByRole("tooltip");
    await expect(tip).toHaveText("Search modules (/)");
    await expect(btn).toHaveAttribute("aria-describedby", /.+/);
    await page.keyboard.press("Escape");
    await expect(tip).toHaveCount(0);
  });

  test("disabled and busy are real attributes", async ({ page }) => {
    await expect(page.locator("button[disabled]", { hasText: "Export SVG" })).toBeDisabled();
    await expect(page.locator('button[aria-busy="true"]', { hasText: "Analyzing" })).toBeVisible();
  });

  test("targets are at least 24 px in both densities", async ({ page }) => {
    for (const density of ["Comfortable", "Compact"]) {
      await page.getByRole("radio", { name: density }).click();
      const small = await page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLElement>(
            "main button, main input, main [role=radio], main [role=tab]",
          ),
        ]
          .filter((e) => !e.hasAttribute("disabled"))
          .map((e) => ({
            n: e.textContent?.trim() || e.getAttribute("aria-label"),
            r: e.getBoundingClientRect(),
          }))
          .filter((x) => x.r.height < 24 || x.r.width < 24)
          .map((x) => `${x.n}: ${Math.round(x.r.width)}x${Math.round(x.r.height)}`),
      );
      expect(small, density).toEqual([]);
    }
  });
});
