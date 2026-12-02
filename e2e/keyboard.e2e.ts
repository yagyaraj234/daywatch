import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, test } from "@playwright/test";

async function expectFocusVisible(control: Locator) {
  await expect(control).toBeFocused();
  const visible = await control.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    return [rect.top + 1, rect.bottom - 1].every((y) =>
      element.contains(document.elementFromPoint(x, y)),
    );
  });
  expect(visible, await control.innerText()).toBe(true);
}

for (const [width, height] of [
  [1366, 768],
  [390, 844],
  [320, 568],
]) {
  test(`service focus clears the sticky header at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.getByRole("link", { name: "Services", exact: true }).click();
    const services = page.getByRole("table").getByRole("button");
    await services.first().focus();
    const count = await services.count();
    expect(count).toBe(8);
    for (let i = 1; i < count; i++) await page.keyboard.press("Tab");
    await expectFocusVisible(services.last());
    for (let i = count - 2; i >= 0; i--) {
      await page.keyboard.press("Shift+Tab");
      await expectFocusVisible(services.nth(i));
    }
  });
}

test("short desktop rail scrolls the focused API link into view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1120, height: 265 });
  await page.goto("/");
  await page.getByRole("link", { name: "Data quality", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expectFocusVisible(page.getByRole("link", { name: "Usage API" }));
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    265,
  );
});

test("open picker isolates the workspace and returns focus on dismissal and selection", async ({
  page,
}) => {
  await page.goto("/");
  const trigger = page.getByRole("combobox", { name: "Service" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  const scan = await new AxeBuilder({ page })
    .withRules(["aria-hidden-focus"])
    .analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole("option", { name: "search", exact: true }).click();
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(/\?service=search$/);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Line", exact: true }),
  ).toBeFocused();
});
