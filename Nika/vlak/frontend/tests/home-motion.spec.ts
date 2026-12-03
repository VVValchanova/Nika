import { expect, test } from "@playwright/test";

test("the Нишка home keeps the whole planner in the first phone viewport, above the dock", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Следваща спирка/ })).toBeVisible();
  const find = page.getByRole("button", { name: "Намери влак" });
  await expect(find).toBeEnabled();
  await expect(find).toBeInViewport({ ratio: 1 });
  const dock = await page.getByRole("navigation", { name: "Мобилна навигация" }).boundingBox();
  const button = await find.boundingBox();
  expect(button!.y + button!.height).toBeLessThanOrEqual(dock!.y);
  await expect(page.locator(".nika-home .map-panel")).toBeAttached();
  await expect(page.getByRole("button", { name: "2D", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("reduced motion freezes the network field and still renders the planner", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".network-field, .network-static").first()).toBeAttached();
  await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
});
