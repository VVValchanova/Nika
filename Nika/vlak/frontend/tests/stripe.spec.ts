import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("Stripe checkout returns to a pending payment and then links to the issued tickets", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Sofia" }).format(new Date(Date.now() + 86400000));
  const email = `${randomUUID()}@example.com`;
  const password = randomUUID();
  expect((await page.request.post("/api/auth/register", { data: { email, password, name: "Пътник" } })).ok()).toBe(true);
  expect((await page.request.post("/api/auth/login", { data: { email, password } })).ok()).toBe(true);
  const order = randomUUID();
  const checkout = "https://checkout.stripe.com/c/pay/cs_test_nika";
  await page.route("**/api/payment-mode", route => route.fulfill({ json: { demo: false, stripe: true } }));
  await page.route("**/api/payments/stripe", route => {
    expect(route.request().method()).toBe("POST");
    return route.fulfill({ json: { order_id: order, checkout_url: checkout, status: "pending" } });
  });
  await page.route(checkout, route => route.fulfill({
    status: 302, headers: { location: new URL(`/payment-status?order=${order}`, page.url()).href },
  }));
  let status = "pending";
  await page.route(`**/api/payments/stripe/${order}`, route => route.fulfill({ json: { status } }));
  const query = new URLSearchParams({ a: "София", b: "Пловдив", date, trip: "L1f-08:10" });
  await page.goto(`/purchase?${query}`);
  await page.getByRole("button", { name: "Към пътници" }).click();
  await page.getByRole("button", { name: "Преглед на цената" }).click();
  await page.getByRole("button", { name: "Към плащане" }).click();
  await page.getByRole("button", { name: "Плати с карта" }).click();
  await expect(page.getByText("Очакваме потвърждение от Stripe", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Моите билети", exact: true })).toHaveCount(0);
  status = "paid";
  await expect(page.getByText("Плащането е потвърдено", { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("link", { name: "Моите билети", exact: true })).toHaveAttribute("href", "/tickets");
});
