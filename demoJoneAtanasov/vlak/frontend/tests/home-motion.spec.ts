import { expect, test } from "@playwright/test";

test("the night-express home shows the whole planner in the first phone viewport, with and without motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Следваща спирка/ })).toBeVisible();
  const find = page.getByRole("button", { name: "Намери влак" });
  await expect(find).toBeEnabled();
  await expect(find).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("combobox", { name: "До", exact: true })).toBeInViewport({ ratio: 1 });
  const dock = await page.getByRole("navigation", { name: "Мобилна навигация" }).boundingBox();
  const planner = await page.locator(".hero-planner").boundingBox();
  expect(planner!.y + planner!.height).toBeLessThanOrEqual(dock!.y);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(".the-line-lit")).toBeAttached();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".the-line-lit")).toBeHidden();
  await expect(page.getByRole("button", { name: "2D", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
