import { expect, test } from "@playwright/test";

const tilePattern = "**/elevation-tiles-prod/terrarium/**";

for (const width of [390, 1440]) {
  test(`Bulgaria map retains its route through all themes and modes at ${width}px`, async ({ page }, info) => {
    test.setTimeout(75_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/");
    const map = page.locator(".rail-map");
    const scene = map.locator(".rail-map-canvas");
    const mode2 = map.getByRole("button", { name: "2D" });
    const mode3 = map.getByRole("button", { name: "3D" });
    const theme = page.getByRole("radiogroup", { name: "Тема" });
    const pick = (label: string) => theme.getByRole("radio", { name: label }).check();

    await expect(map).toHaveAttribute("data-map-state", "available", { timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
    await page.getByRole("button", { name: "Варна", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "До", exact: true })).toHaveValue("Варна");
    await expect(map.getByRole("button", { name: "Гара Варна", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Размени гарите" }).click();
    await expect(page.getByRole("combobox", { name: "От", exact: true })).toHaveValue("Варна");
    await page.getByRole("button", { name: "Размени гарите" }).click();
    await expect(map.getByText("Схематичен маршрут")).toBeVisible();
    const tomorrow = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Sofia" })
      .format(new Date(Date.now() + 86_400_000));
    await page.getByLabel("Дата", { exact: true }).fill(tomorrow);
    await page.getByRole("combobox", { name: "Покажи курс" }).selectOption({ index: 1 });
    const stop = map.getByRole("button", { name: "Гара Плевен", exact: true });
    await expect(stop).toHaveAttribute("aria-pressed", "true");
    await map.getByRole("button", { name: "Увеличи", exact: true }).click();
    await expect(scene).toHaveAttribute("data-zoom", /\d+\.\d+/);
    const zoom = await scene.getAttribute("data-zoom");
    const center = (await scene.getAttribute("data-center"))!.split(",").map(Number);

    for (const palette of ["light", "dark"]) {
      await pick(palette === "light" ? "Светла" : "Тъмна");
      await expect(page.locator("html")).toHaveAttribute("data-theme", palette);
      await expect(mode2).toHaveAttribute("aria-pressed", "true");
      await page.screenshot({ path: info.outputPath(`home-${width}-${palette}-2d.png`), fullPage: true });
      const terrainResponse = palette === "light" ? page.waitForResponse(response =>
        response.url().includes("/elevation-tiles-prod/terrarium/") && response.ok(), { timeout: 20_000 }) : undefined;
      await mode3.click();
      await terrainResponse;
      await expect(map).toHaveAttribute("data-relief", "ready", { timeout: 18_000 });
      await expect(scene).toHaveAttribute("data-pitch", "52.0");
      await expect(scene).toHaveAttribute("data-zoom", zoom!);
      const tiltedCenter = (await scene.getAttribute("data-center"))!.split(",").map(Number);
      expect(Math.abs(tiltedCenter[0] - center[0])).toBeLessThan(.02);
      expect(Math.abs(tiltedCenter[1] - center[1])).toBeLessThan(.02);
      await expect(map.getByRole("button", { name: "Гара Варна", exact: true })).toHaveAttribute("aria-pressed", "true");
      await expect(stop).toHaveAttribute("aria-pressed", "true");
      await page.screenshot({ path: info.outputPath(`home-${width}-${palette}-3d.png`), fullPage: true });
      await mode2.click();
      await expect(scene).toHaveAttribute("data-pitch", "0.0");
    }
    await page.reload();
    await expect(theme.getByRole("radio", { name: "Тъмна" })).toBeChecked();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await pick("Системна");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
}

test("a tile failure retains selection on the 2D map", async ({ page, context }) => {
  await context.route(tilePattern, route => route.abort());
  await page.goto("/");
  const map = page.locator(".rail-map");
  const mode3 = map.getByRole("button", { name: "3D" });
  await expect(map).toHaveAttribute("data-map-state", "available");
  await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
  await map.getByRole("button", { name: "Гара Пловдив", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "До", exact: true })).toHaveValue("Пловдив");
  await mode3.click();
  await expect(map.getByText("3D релефът е недостъпен.", { exact: false })).toBeVisible({ timeout: 18_000 });
  await expect(map).toHaveAttribute("data-map-view", "2D");
  await expect(map.getByRole("button", { name: "Гара Пловдив", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("radar links a selected marker with the details and list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/live", route => route.fulfill({ json: [
    { id: "L1f-08:10", line: "L1", to: "Бургас", lat: 42.6, lon: 25.6, next: "Сливен", eta: 20, delay: 4, speed: 102, demo: true },
  ] }));
  await page.goto("/radar");
  const marker = page.locator(".rail-map").getByRole("button", { name: "Влак L1f-08:10", exact: true });
  await expect(page.locator(".rail-map")).toHaveAttribute("data-map-state", "available");
  await marker.click();
  const sheet = page.getByRole("region", { name: "Подробности за избора" });
  await expect(sheet).toContainText("Сливен");
  await expect(sheet).toContainText("+4 мин");
  await expect(page.locator(".train-list button").first()).toHaveAttribute("aria-pressed", "true");
  await sheet.getByRole("button", { name: "Затвори подробностите" }).click();
  await expect(sheet).toHaveCount(0);
  await page.locator(".train-list button").first().click();
  await expect(marker).toHaveAttribute("aria-pressed", "true");
});
