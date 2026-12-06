import { expect, test } from "@playwright/test";
import { dismissTour } from "./helpers";

test.describe("landing", () => {
  test("phone page height stays under its budget (P10 defect D8, was 14,211 px at P0)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForLoadState("load");
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    // measured 11,224 px in Chromium after P11; the budget leaves about 3 percent for font differences
    expect(h).toBeLessThan(11_600);
  });

  test("hero states the value and leads to the demo", async ({ page, context }) => {
    await dismissTour(context);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "See the architecture behind your code.",
    );
    await page.getByRole("link", { name: "Explore the live demo" }).first().click();
    await expect(page).toHaveURL(/\/demo$/);
    await expect(page.getByText("Demonstration data").first()).toBeVisible();
  });

  test("has all fifteen sections from the spec", async ({ page }) => {
    await page.goto("/");
    // 1 navigation and 15 footer are landmarks; 2-14 are headed sections
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
    for (const name of [
      /See the architecture behind your code/,
      /nobody draws it/,
      /Four deterministic steps/,
      /A workspace for understanding/,
      /One import statement becomes one edge/,
      /Pick a module/,
      /Find the loops/,
      /Runs on your machine/,
      /Clear about where your code goes/,
      /This is the real workspace, on real data/,
      /Plain answers/,
      /Look at your own architecture/,
    ])
      await expect(page.getByRole("heading", { name }), String(name)).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toBeVisible();
    // the interactive preview is real graph data, not a placeholder
    await expect(
      page.getByRole("group", { name: /Dependency graph of ARCHMAP's own source files/ }),
    ).toBeVisible();
  });

  test("hero graph preview is interactive and reports real counts", async ({ page }) => {
    await page.goto("/");
    const graph = page.getByRole("group", {
      name: /Dependency graph of ARCHMAP's own source files/,
    });
    const nodes = graph.getByRole("button");
    expect(await nodes.count()).toBeGreaterThan(5);
    const status = page.locator("figcaption[role='status']");
    await nodes.nth(1).click();
    await expect(status).toContainText(/imports \d+ modules? and is imported by \d+ modules?/);
    await nodes.nth(1).press("Enter");
    await expect(status).toContainText("Select a module");
  });

  test("every call to action leads somewhere real", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page
      .locator("main a[href]")
      .evaluateAll((as) => [
        ...new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute("href")!)),
      ]);
    expect(hrefs.length).toBeGreaterThan(8);
    for (const href of hrefs.filter((h) => h.startsWith("/"))) {
      const res = await request.get(href.split("#")[0]!);
      expect(res.status(), href).toBeLessThan(400);
    }
  });

  test("content stays visible without JavaScript", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Plain answers/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Four deterministic steps/ })).toBeVisible();
    // the graph is server-rendered SVG, real nodes included
    await expect(page.locator("svg text").filter({ hasText: "index.ts" }).first()).toBeAttached();
    await expect(page.getByText("What does it understand, and what does it miss?")).toBeVisible();
    for (const h of await page.getByRole("heading", { level: 2 }).all())
      expect(await h.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    await ctx.close();
  });

  test("scroll reveals never leave content hidden, and reduced motion skips them", async ({
    browser,
  }) => {
    // G-XB-01 closed in P7: the reveal is CSS scroll-driven, so a section skipped by a fast scroll is
    // already complete. This runs in every engine, WebKit included.
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      const ctx = await browser.newContext({
        reducedMotion,
        viewport: { width: 1280, height: 800 },
      });
      const page = await ctx.newPage();
      await page.goto("/");
      if (reducedMotion === "reduce") {
        // no animation is attached at all
        const animated = await page.evaluate(
          () =>
            [...document.querySelectorAll(".am-reveal, .am-closing")].filter(
              (e) => getComputedStyle(e).animationName !== "none",
            ).length,
        );
        expect(animated).toBe(0);
      }
      // a fast jump to the bottom, then back up: nothing waits for a timer
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(600);
      const stuck = await page.evaluate(
        () =>
          [...document.querySelectorAll("main *")].filter((el) => {
            const s = getComputedStyle(el);
            return (
              Number(s.opacity) < 0.99 &&
              (el as HTMLElement).offsetHeight > 20 &&
              !el.closest("[aria-hidden='true']") &&
              el.getBoundingClientRect().top < window.innerHeight
            );
          }).length,
      );
      expect(stuck, `partly transparent elements in view (${reducedMotion})`).toBe(0);
      // every element is at full opacity once its range has been passed
      await page.evaluate(() => window.scrollTo(0, 0));
      for (let y = 0; y < 12_000; y += 900) {
        await page.mouse.wheel(0, 900);
        await page.waitForTimeout(20);
      }
      await page.waitForTimeout(200);
      const dim = await page.evaluate(
        () =>
          [...document.querySelectorAll("main .am-reveal")].filter(
            (el) => getComputedStyle(el).opacity !== "1",
          ).length,
      );
      expect(dim, `reveal elements not at full opacity after scrolling (${reducedMotion})`).toBe(0);
      await ctx.close();
    }
  });

  test("the reveal is CSS: no script, no hidden pose without support", async ({
    page,
    browserName,
  }) => {
    await page.goto("/");
    const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
    // all three engines support it (ADR-0009); where it were missing, elements would simply be visible
    expect(supported, browserName).toBe(true);
    const inlineHidden = await page.evaluate(
      () =>
        [...document.querySelectorAll("main *")].filter(
          (e) => (e as HTMLElement).style?.opacity === "0",
        ).length,
    );
    expect(inlineHidden).toBe(0);
  });

  test("the hero shows one real statement with its location, and the cycle edges are sequenced", async ({
    page,
  }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-h']");
    const block = hero.locator("figure", { hasText: "One edge, as the analyzer recorded it" });
    await expect(block.locator("pre code")).toContainText(/import|export|require/);
    await expect(block.locator("figcaption")).toContainText(/\S+:\d+:\d+/);
    const order = await page
      .locator("#cycles-h")
      .locator("xpath=ancestor::section")
      .locator("path.am-closing")
      .count();
    expect(order).toBeGreaterThanOrEqual(3);
  });

  test("the code-to-graph story and exploration showcase respond", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /import ".\/c"/ }).click();
    await expect(page.getByText("Highlighted: the edge from")).toContainText("b.ts");
    await page.getByRole("button", { name: "Imported by" }).click();
    await expect(page.getByRole("button", { name: "Imported by" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("the live product section drives the real inspector", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("section", {
      has: page.getByRole("heading", { name: /This is the real workspace/ }),
    });
    await section.getByRole("treeitem").filter({ hasText: "main.ts" }).first().click();
    await expect(section.getByRole("heading", { name: /^Imports \(/ })).toBeVisible();
    await expect(section.getByText(/Potential change impact/)).toBeVisible();
  });
});
