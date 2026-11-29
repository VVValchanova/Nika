import { expect, test } from "@playwright/test";

test("the route board previews real departure details with and without reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /С влак през/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
  const tomorrow = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Sofia" })
    .format(new Date(Date.now() + 86_400_000));
  await page.getByRole("button", { name: "Варна", exact: true }).click();
  await page.getByLabel("Дата", { exact: true }).fill(tomorrow);
  const departures = page.getByRole("combobox", { name: "Покажи курс" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await departures.selectOption({ index: 1 });
  const details = page.locator(".route-selected");
  await expect(details).toContainText("€");
  await expect(details.getByRole("list", { name: "Спирки по маршрута" })).toContainText("Плевен");
  await expect(details).toHaveCSS("animation-name", "show-departure");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(details).toHaveCSS("animation-name", "none");
  await expect(details).toContainText("Варна");
  await expect(page.getByRole("button", { name: "2D", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
