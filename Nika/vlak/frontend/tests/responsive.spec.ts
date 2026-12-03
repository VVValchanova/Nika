import { expect, test, type Locator } from "@playwright/test";

const withinViewport = (element: Locator) => expect.poll(() => element.evaluate(node => {
  const rect = node.getBoundingClientRect();
  return rect.left >= -1 && rect.right <= document.documentElement.clientWidth + 1 && rect.width > 0;
})).toBe(true);

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`planner and navigation fit at ${width}px`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      baseURL, viewport: { width, height: 844 }, hasTouch: width < 900,
      isMobile: width < 900, colorScheme: width === 390 ? "dark" : "light", reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.goto("/");
      await withinViewport(page.locator(".fn-pill"));
      await expect(page.getByRole("navigation", {
        name: width < 900 ? "Мобилна навигация" : "Основна навигация",
      })).toBeVisible();

      const planner = page.locator(".hero-planner");
      const search = planner.getByRole("button", { name: "Намери влак" });
      await expect(search).toBeEnabled();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await withinViewport(search);
      const quickStop = planner.getByRole("button", { name: "Стара Загора", exact: true });
      await withinViewport(quickStop);
      expect(await quickStop.evaluate(node => {
        const button = node.getBoundingClientRect();
        const group = node.parentElement!.getBoundingClientRect();
        return button.left >= group.left && button.right <= group.right + 1;
      })).toBe(true);
      if (width === 320) {
        await quickStop.tap();
        await expect(planner.getByRole("combobox", { name: "До", exact: true })).toHaveValue("Стара Загора");
      }

      const route = page.locator(".f-pass .bp-route");
      const stub = page.locator(".f-pass .bp-stub");
      if (width < 700) {
        const routeBox = await route.boundingBox();
        const stubBox = await stub.boundingBox();
        expect(stubBox!.y).toBeGreaterThanOrEqual(routeBox!.y + routeBox!.height);
      }

      await search.click();
      await expect(page).toHaveURL(/\/timetable\?/);
      const timetable = page.locator(".planner-bar");
      await withinViewport(timetable.getByRole("combobox", { name: "До", exact: true }));
      await withinViewport(timetable.getByRole("button", { name: "Намери влак" }));
    } finally {
      await context.close();
    }
  });
}

test("assistant composer remains reachable in landscape", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto("/more");
  await page.getByRole("button", { name: "Помощник Nika" }).click();
  const composer = page.getByRole("textbox", { name: "Въпрос към Nika" });
  await expect(composer).toBeInViewport();
  await composer.fill("Как да покажа QR кода си?");
  await expect(page.getByRole("button", { name: "Изпрати" })).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Помощник Nika" })).toBeFocused();
});
