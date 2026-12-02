import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("review requests a service report and keeps the last report available for retry", async ({
  page,
}) => {
  await page.goto("/");
  const totals = page.locator(".metrics");
  const fleet = ["10,454,127", "62,655", "0.60%"];
  const values = totals.locator("strong");
  await expect(values).toHaveText(fleet);
  await page.route(
    "**/api/review?service=search",
    (route) => route.fulfill({ status: 503 }),
    { times: 1 },
  );
  await page.getByRole("button", { name: "Review service" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Showing all services",
  );
  await expect(values).toHaveText(fleet);
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(totals).toContainText("1,564,182");
  await page.getByRole("button", { name: "Pie", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Weekly errors by day" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Usage records" }).click();
  await expect(page).toHaveURL(/\/records\?service=search$/);
  await expect(page.getByText("30 records · Page 1 of 2")).toBeVisible();
  await page.goBack();
  await expect(totals).toContainText("42,156");
  await page.goBack();
  await expect(values).toHaveText(fleet);
});

test("submitted search resets the page, survives refresh and history, and recovers from no matches", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/records");
  const next = page.getByRole("button", { name: "Next" });
  const input = page.getByRole("searchbox");
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(25);
  await next.click();
  await expect(page.getByText("238 records · Page 2 of 10")).toBeVisible();
  await input.fill("SEARCH");
  await input.press("Enter");
  await expect(page.getByText("30 records · Page 1 of 2")).toBeVisible();
  await expect(input).toBeFocused();
  await next.click();
  await expect(rows).toHaveCount(5);
  await expect(next).toBeDisabled();
  await page.reload();
  await expect(rows).toHaveCount(5);
  await input.fill("nothing-matches");
  await input.press("Enter");
  await expect(
    page.getByText("No records match these filters.", { exact: false }),
  ).toBeVisible();
  await page.goBack();
  await expect(input).toHaveValue("SEARCH");
  await expect(rows).toHaveCount(5);
  await page.goForward();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("238 records · Page 1 of 10")).toBeVisible();
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  expect(
    await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ]),
  ).toEqual([390, 844]);
  expect(errors).toEqual([]);
});

test("new search wins over a slow previous request", async ({ page }) => {
  await page.goto("/records");
  await expect(page.getByText("238 records · Page 1 of 10")).toBeVisible();
  const search = page.getByRole("searchbox");
  let release!: () => void;
  const slow = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/usage?*q=ledger", async (route) => {
    const response = await route.fetch();
    await slow;
    await route.fulfill({ response });
  });
  const first = page.waitForRequest("**/api/usage?*q=ledger");
  await search.fill("ledger");
  await search.press("Enter");
  await first;
  const cancelled = page.waitForEvent("requestfailed", {
    predicate: (request) => request.url().includes("q=ledger"),
  });
  await search.fill("reports");
  await search.press("Enter");
  await expect(page.getByRole("rowheader").first()).toHaveText("reports");
  release();
  expect((await cancelled).failure()?.errorText).toContain("ABORTED");
  await expect(page.getByRole("rowheader").last()).toHaveText("reports");
});
