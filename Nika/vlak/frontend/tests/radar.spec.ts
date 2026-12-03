import { expect, test } from "@playwright/test";

test("shows attributed official position markers separately from demo data", async ({ page }) => {
  await page.route("**/api/live/bdz", route => route.fulfill({ json: {
    enabled: true,
    terms_url: "https://example.org/terms",
    trains: [{ id: "position-1", label: "1621", lat: 42.52, lon: 25.54, updated_at: "2026-11-29T09:59:35Z" }],
  }}));
  await page.goto("/radar");
  await expect(page.getByRole("link", { name: "Официален радар на БДЖ" })).toHaveAttribute("href", "https://radar.bdz.bg/bg");
  await page.getByRole("button", { name: "Данни на БДЖ" }).click();
  const pin = page.getByRole("button", { name: "Влак 1621", exact: true });
  await expect(pin).toHaveCSS("background-image", /train-marker\.svg/);
  await pin.click();
  await expect(page.getByRole("heading", { name: "Влак 1621" })).toBeVisible();
  await expect(page.getByText("Обновено", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Условия за използване" })).toBeVisible();
  await expect(page.getByText("Навреме", { exact: true })).toHaveCount(0);
});
