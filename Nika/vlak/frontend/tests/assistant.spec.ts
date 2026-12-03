import { expect, test } from "@playwright/test";

test("opens the travel assistant, answers a QR question and restores keyboard focus", async ({ page }) => {
  await page.goto("/");
  const launcher = page.getByRole("button", { name: "Помощник Nika" });
  await launcher.click();
  await expect(page.getByRole("button", { name: "Затвори помощника" })).toBeFocused();
  await page.getByRole("button", { name: "Как да покажа QR кода си?" }).click();
  await expect(page.getByRole("log")).toContainText("Покажи QR");
  await expect(page.getByRole("link", { name: "Отвори билетите" })).toHaveAttribute("href", "/tickets");
  await page.keyboard.press("Escape");
  await expect(launcher).toBeFocused();
  await expect(launcher).toHaveAttribute("aria-expanded", "false");
});
