import { expect, test, type Page, type Route } from "@playwright/test";
import { ErrorCode, JobErrorCode } from "@archmap/contracts";
import { ERROR_COPY } from "../src/lib/api/errors";
import { MOCK_ID, summary } from "./helpers";

/**
 * P8: every error code and hosted state, with the API mocked so each case is exact. For each one the page
 * shows the human title and message, never the server's own text, and exactly one primary recovery action.
 */

const json = (route: Route, status: number, body: unknown, headers: Record<string, string> = {}) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers });
const err = (code: string) => ({ error: { code, message: "server detail" } });

const STATUS: Record<ErrorCode, number> = {
  invalid_request: 400,
  invalid_repository: 400,
  unsupported_provider: 400,
  repository_not_found: 404,
  repository_not_public: 403,
  ref_not_found: 404,
  rate_limited: 429,
  github_unavailable: 503,
  imports_disabled: 503,
  queue_full: 503,
  service_unavailable: 503,
  not_found: 404,
  expired: 410,
  not_ready: 409,
  unauthorized: 401,
  conflict: 409,
  limit_exceeded: 413,
  analysis_timeout: 504,
  internal: 500,
};

/** The client retries these on its own with backoff (about 30 s), so the stall test covers them, not this one. */
const RETRIED_ON_GET = new Set<ErrorCode>([
  "rate_limited",
  "github_unavailable",
  "imports_disabled",
  "queue_full",
  "service_unavailable",
  "analysis_timeout",
  "internal",
]);

const mockGet = (page: Page, handler: (route: Route, n: number) => unknown) => {
  let n = 0;
  return page.route(`**/v1/analyses/${MOCK_ID}`, (route) => handler(route, n++));
};

test.describe("every ErrorCode on the import page", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/health/ready", (route) => json(route, 200, { status: "ok" }));
    await page.goto("/import");
  });
  for (const code of ErrorCode.options) {
    test(`${code}: message and one recovery action`, async ({ page }) => {
      await page.route("**/v1/analyses", (route) =>
        json(
          route,
          STATUS[code],
          err(code),
          code === "rate_limited" ? { "retry-after": "60" } : {},
        ),
      );
      await page.getByLabel("GitHub repository").fill("owner/repo");
      await page.getByRole("button", { name: /Analyze repository/ }).click();
      const alert = page.getByRole("alert").filter({ hasText: ERROR_COPY[code].title });
      await expect(alert).toBeVisible();
      await expect(alert).not.toContainText("server detail");
      await expect(alert.locator(".am-btn-primary")).toHaveCount(1);
      await expect(page.getByRole("button", { name: /Analyze repository/ })).toBeEnabled();
    });
  }
});

test.describe("every ErrorCode on an analysis page", () => {
  for (const code of ErrorCode.options.filter((c) => !RETRIED_ON_GET.has(c))) {
    test(`${code}: message and one recovery action`, async ({ page }) => {
      await mockGet(page, (route) => json(route, STATUS[code], err(code)));
      await page.goto(`/analyses/${MOCK_ID}`);
      await expect(
        page.getByRole("heading", { level: 1, name: ERROR_COPY[code].title }),
      ).toBeVisible();
      await expect(page.locator("main .am-btn-primary")).toHaveCount(1);
    });
  }
});

test.describe("every job error on a failed analysis", () => {
  for (const code of JobErrorCode.options) {
    test(`${code}: reason, code and one recovery action`, async ({ page }) => {
      await mockGet(page, (route) =>
        json(route, 200, summary("failed", { error: { code, message: "server detail" } })),
      );
      await page.goto(`/analyses/${MOCK_ID}`);
      await expect(
        page.getByRole("heading", { level: 1, name: `Analysis failed: ${ERROR_COPY[code].title}` }),
      ).toBeVisible();
      const card = page.getByRole("alert").filter({ hasText: "Analysis failed" });
      await expect(card).toContainText(code);
      const primary = card.locator(".am-btn-primary");
      await expect(primary).toHaveCount(1);
      await expect(primary).toHaveText(ERROR_COPY[code].actionLabel);
      const action = ERROR_COPY[code].action;
      await expect(primary).toHaveAttribute(
        "href",
        action === "cli" ? "/docs/cli" : /\/import\?repo=mock-owner%2Fmock-repo/,
      );
    });
  }
});

test.describe("hosted states", () => {
  const manage = (page: Page) =>
    page.addInitScript((id) => sessionStorage.setItem(`archmap.manage.${id}`, "1"), MOCK_ID);

  test("completed with limitations says so and keeps the graph", async ({ page }) => {
    await mockGet(page, (route) => json(route, 200, summary("completed_with_limitations")));
    await page.route(`**/v1/analyses/${MOCK_ID}/graph`, async (route) =>
      json(
        route,
        200,
        (await import("../src/demo-data/circular.json", { with: { type: "json" } })).default,
      ),
    );
    await page.goto(`/analyses/${MOCK_ID}`);
    await expect(page.getByText("Completed with limitations").first()).toBeVisible();
    await expect(page.locator(".react-flow__node").first()).toBeVisible();
  });

  test("cancel asks first, says what happens, and Keep leaves the analysis running", async ({
    page,
  }) => {
    await manage(page);
    let cancels = 0;
    await mockGet(page, (route) => json(route, 200, summary("analyzing")));
    await page.route(`**/v1/analyses/${MOCK_ID}/cancel`, (route) => {
      cancels++;
      return route.fulfill({ status: 202 });
    });
    await page.goto(`/analyses/${MOCK_ID}`);
    await page.getByRole("button", { name: "Cancel analysis" }).click();
    const dialog = page.getByRole("dialog", { name: "Cancel this analysis?" });
    await expect(dialog).toContainText("cannot be resumed");
    await expect(dialog).toContainText("anyone with the link");
    await expect(dialog.getByRole("button", { name: "Keep it running" })).toBeFocused();
    await dialog.getByRole("button", { name: "Keep it running" }).click();
    await expect(dialog).toHaveCount(0);
    expect(cancels).toBe(0);
    await page.getByRole("button", { name: "Cancel analysis" }).click();
    await dialog.getByRole("button", { name: "Cancel analysis" }).click();
    await expect(page.getByText("Cancellation requested.")).toBeVisible();
    expect(cancels).toBe(1);
  });

  test("delete states the lost-cookie consequence honestly", async ({ page }) => {
    await manage(page);
    await mockGet(page, (route) => json(route, 200, summary("completed")));
    await page.route(`**/v1/analyses/${MOCK_ID}/graph`, async (route) =>
      json(
        route,
        200,
        (await import("../src/demo-data/circular.json", { with: { type: "json" } })).default,
      ),
    );
    await page.goto(`/analyses/${MOCK_ID}`);
    await page.getByRole("button", { name: "Delete" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete this analysis?" });
    await expect(dialog).toContainText("for everyone who has the link");
    await expect(dialog).toContainText("if its session ends first");
    await expect(dialog).toContainText("24 hours");
  });

  test("a conflict while cancelling shows the current state", async ({ page }) => {
    await manage(page);
    let n = 0;
    await mockGet(page, (route) =>
      json(route, 200, summary(n++ === 0 ? "analyzing" : "cancelled")),
    );
    await page.route(`**/v1/analyses/${MOCK_ID}/cancel`, (route) =>
      json(route, 409, err("conflict")),
    );
    await page.goto(`/analyses/${MOCK_ID}`);
    await page.getByRole("button", { name: "Cancel analysis" }).click();
    await page
      .getByRole("dialog", { name: "Cancel this analysis?" })
      .getByRole("button", { name: "Cancel analysis" })
      .click();
    await expect(page.getByText(/changed state before the request arrived/)).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "This analysis was cancelled" }),
    ).toBeVisible();
  });

  test("polling stops while the tab is hidden and resumes at once when it returns", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    let polls = 0;
    await mockGet(page, (route) => {
      polls++;
      return json(route, 200, summary("analyzing"));
    });
    await page.goto(`/analyses/${MOCK_ID}`);
    await expect.poll(() => polls, { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
    const setHidden = (hidden: boolean) =>
      page.evaluate((h) => {
        Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    await setHidden(true);
    await page.waitForTimeout(400); // let an in-flight request land
    const frozen = polls;
    await page.waitForTimeout(6_000); // longer than the longest poll delay (5 s)
    expect(polls).toBe(frozen);
    await setHidden(false);
    await expect.poll(() => polls, { timeout: 1_500 }).toBeGreaterThan(frozen);
  });
});
