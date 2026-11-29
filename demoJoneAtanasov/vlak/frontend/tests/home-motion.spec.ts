import { expect, test } from "@playwright/test";

test("the redesigned home keeps the planner usable with and without scroll animations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Следваща спирка/ })).toBeVisible();
  await page.getByRole("link", { name: "Към разписанието" }).click();
  await expect(page).toHaveURL(/#trip-planner$/);
  await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
  const map = page.locator(".nika-home .map-panel");
  const supportsTimeline = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
  if (supportsTimeline) {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await map.scrollIntoViewIfNeeded();
    await expect(map).toHaveCSS("animation-name", "map-arrival");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(map).toHaveCSS("animation-name", "none");
  }
  await expect(page.getByRole("button", { name: "2D", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
