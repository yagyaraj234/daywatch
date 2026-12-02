import { expect, test } from "@playwright/test";

test("applied dates update the finding and survive drilldown, reload and Back", async ({
  page,
}) => {
  await page.goto("/");
  const from = page.getByLabel("From", { exact: true });
  const to = page.getByLabel("To", { exact: true });
  const day = "2026-10-15";
  const finding = page.getByRole("complementary").getByRole("heading");
  await expect(finding).toHaveText("search");
  await to.fill(day);
  await page.getByRole("button", { name: "Apply dates" }).click();
  await expect(to).toBeFocused();
  await expect(
    page.getByText("Choose an end date on or after the start date."),
  ).toBeVisible();
  await from.fill(day);
  await page.getByRole("button", { name: "Apply dates" }).click();
  await expect(finding).toHaveText("ledger");
  await page.getByRole("button", { name: "View data" }).click();
  const dataRows = page
    .getByRole("region", { name: "Daily error rate values" })
    .locator("tbody tr");
  await expect(dataRows).toHaveCount(1);
  await expect(dataRows.first()).toContainText("Oct 15");
  await page.getByRole("button", { name: "Review service" }).click();
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Service" })).toContainText(
    "ledger",
  );
  await expect(from).toHaveValue(day);
  await expect(to).toHaveValue(day);
  await page.getByRole("button", { name: "Latest week" }).click();
  await expect(from).toHaveValue("2026-10-24");
  await page.goBack();
  await expect(from).toHaveValue(day);
  await expect(to).toHaveValue(day);
});

test("search narrows the breakdown in place and opens a matching service", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Search services" });
  const count = page.locator("#services output");
  await search.fill("unknown");
  await expect(count).toHaveText("0 services");
  await expect(page.getByText("No services match your search.")).toBeVisible();
  await search.fill(" LED ");
  await expect(search).toBeFocused();
  await expect(count).toHaveText("1 service");
  await page.getByRole("button", { name: "ledger", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Service" })).toContainText(
    "ledger",
  );
});

test("shared links show the server report for valid and incomplete dates", async ({
  page,
}) => {
  await page.route("**/api/review**", (route) => route.abort());
  const finding = page.getByRole("complementary").getByRole("heading");
  await page.goto("/?from=2026-10-15&to=2026-10-15");
  await expect(finding).toHaveText("ledger");
  await page.goto("/?from=2026-10-15");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Invalid date range",
  );
  await expect(finding).toHaveText("search");
});
