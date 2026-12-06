import { expect, test, type Page } from "@playwright/test";
import { dismissTour, expectNoSeriousViolations } from "./helpers";

// Phase 6 contract tests (docs/redesign/quality-contract.md): chrome height, default zoom floor, edges on
// demand above the aggregation threshold, and the ledger at hundreds of rows (ADR-0006 condition 2).

const FLOOR = 11 / 12;

async function waitForLayout(page: Page) {
  await page.waitForFunction(() => !document.body.innerText.includes("Updating layout"), null, {
    timeout: 120_000,
    polling: 100,
  });
}

async function fileLevel(page: Page) {
  await page.goto("/analyses/demo-synthetic-1000");
  const canvas = page.getByRole("region", { name: "Dependency graph" });
  await canvas.locator(".react-flow__node").first().waitFor({ timeout: 120_000 });
  await page.getByRole("tab", { name: "View" }).click();
  await page.locator("#grouping").selectOption("none");
  await waitForLayout(page);
  await canvas.locator(".react-flow__node").first().waitFor();
  return canvas;
}

const scaleOf = (page: Page) =>
  page.evaluate(() => {
    const t = getComputedStyle(document.querySelector(".react-flow__viewport")!).transform;
    return new DOMMatrixReadOnly(t).a;
  });

test.describe("workspace phase 6", () => {
  test.beforeEach(async ({ context }) => dismissTour(context));

  test("the canvas starts within 112 px of the top of the page at 1440 by 900", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/analyses/demo-archmap");
    const canvas = page.getByRole("region", { name: "Dependency graph" });
    await expect(canvas.locator(".react-flow__node").first()).toBeVisible({ timeout: 30_000 });
    const top = (await canvas.boundingBox())!.y;
    expect(top, "canvas top").toBeLessThanOrEqual(112);
    // the toolbar is still reachable and named
    await expect(page.getByRole("toolbar", { name: "Workspace tools" })).toBeVisible();
    await expectNoSeriousViolations(page);
  });

  test("at file level the default view keeps labels at or above 11 px and draws no edges until selection", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const canvas = await fileLevel(page);
    expect(await scaleOf(page)).toBeGreaterThanOrEqual(FLOOR - 0.001);
    // above the aggregation threshold edges are on demand
    await expect(canvas.locator(".react-flow__edge")).toHaveCount(0);
    await expect(canvas.getByText(/Edges are drawn for the selection/)).toBeVisible();
    await canvas.locator(".react-flow__node").first().click();
    await expect.poll(() => canvas.locator(".react-flow__edge").count()).toBeGreaterThan(0);
  });

  test("the ledger at 1,000+ modules announces its size, exposes row positions and is keyboard operable", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/analyses/demo-synthetic-1000");
    await page.getByRole("radio", { name: "Ledger" }).click();
    const table = page.getByRole("table");
    const total = Number(await table.getAttribute("aria-rowcount"));
    expect(total).toBeGreaterThan(1000);
    await expect(table.locator("caption")).toContainText(`${total - 1} modules`);
    const rows = page.locator("button[data-row]");
    await expect(rows).toHaveCount(300);
    await expect(table.locator("tbody tr").first()).toHaveAttribute("aria-rowindex", "2");
    await expect(table.locator("tbody tr").last()).toHaveAttribute("aria-rowindex", "301");
    await rows.first().focus();
    await page.keyboard.press("End");
    await expect(rows.last()).toBeFocused();
    await page.getByRole("button", { name: /Show 300 more/ }).click();
    await expect(rows).toHaveCount(600);
    await expect(table.locator("caption")).toContainText("600 shown");
    await expectNoSeriousViolations(page);
  });
});

test.describe("default view of a large graph (P10 defect D1)", () => {
  test.beforeEach(async ({ context }) => dismissTour(context));

  test("the first screen shows a crowded part of the grouped overview, not one lone group", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/analyses/demo-synthetic-1000");
    const canvas = page.getByRole("region", { name: "Dependency graph" });
    await canvas.locator(".react-flow__node").first().waitFor({ timeout: 120_000 });
    await waitForLayout(page);
    await page.waitForTimeout(800); // let the initial fit settle
    const box = (await canvas.boundingBox())!;
    const inView = await canvas.locator(".react-flow__node").evaluateAll(
      (els, b) =>
        els.filter((e) => {
          const r = e.getBoundingClientRect();
          return (
            r.left >= b.x && r.right <= b.x + b.width && r.top >= b.y && r.bottom <= b.y + b.height
          );
        }).length,
      box,
    );
    // P10 measured 6 of 39 partly or wholly in view and a nearly empty canvas; require a screenful.
    expect(inView).toBeGreaterThanOrEqual(12);
  });
});

test("mobile header keeps Share, Export, Details and Help on one row with their names (P10 defect D2)", async ({
  page,
  context,
}) => {
  await dismissTour(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/analyses/demo-archmap");
  const header = page
    .locator("header")
    .filter({ has: page.getByRole("heading", { level: 1 }) })
    .last();
  const controls = [
    header.getByRole("button", { name: "Share" }),
    header.getByRole("link", { name: "Export" }),
    header.locator("summary"),
    header.getByRole("button", { name: "Help" }),
  ];
  const tops: number[] = [];
  for (const c of controls) {
    const box = (await c.boundingBox())!;
    tops.push(Math.round(box.y));
    expect(box.height).toBeGreaterThanOrEqual(40);
  }
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(2);
  const h = (await header.boundingBox())!.height;
  expect(h).toBeLessThan(180); // P10 measured 200 px with the buttons on two rows
});

test("mobile workspace title is shown in full, not cut to its first letters (G-UX-03, RDX-088)", async ({
  page,
  context,
}) => {
  await dismissTour(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/analyses/demo-archmap");
  const title = page.getByRole("heading", { level: 1 }).last();
  await expect(title).toHaveText(/ARCHMAP/);
  const clipped = await title.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(clipped, "title text overflows its box and would be ellipsised").toBe(false);
});
