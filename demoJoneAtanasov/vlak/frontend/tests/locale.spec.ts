import { expect, test } from "@playwright/test";

test("switches languages in place and preserves a journey", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto("/bg");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("С влак през България");
  await page.getByRole("button", { name: "Варна", exact: true }).click();
  const group = page.getByRole("group", { name: "Language / Език" });
  await page.locator("#trip-planner").scrollIntoViewIfNeeded();
  await group.getByRole("button", { name: "EN" }).evaluate(element => element.focus({ preventScroll: true }));
  const position = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Travel by train across Bulgaria");
  await expect(page.getByRole("combobox", { name: "To", exact: true })).toHaveValue("Варна");
  await expect(page.getByRole("combobox", { name: "To", exact: true }).locator("option:checked")).toHaveText("Varna");
  await expect(page).toHaveTitle("Nika | Rail travel");
  expect(Math.abs(await page.evaluate(() => window.scrollY) - position)).toBeLessThan(20);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.reload();
  await expect(group.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("serves English deep links, metadata and a localised assistant response", async ({ page }) => {
  const response = await page.goto("/en/info");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Information centre" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('link[rel="alternate"][hreflang="bg"]')).toHaveAttribute("href", /\/bg\/info$/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Timetables, digital tickets/);
  const manifest = await page.request.get("/manifest.webmanifest?lang=en");
  expect(await manifest.json()).toMatchObject({ lang: "en", start_url: "/en" });
  const reply = await page.request.post("/api/assistant", { data: { text: "How do I show my QR code?", locale: "en" } });
  expect(await reply.json()).toMatchObject({ answer: expect.stringContaining("Show QR"), href: "/tickets" });
});
