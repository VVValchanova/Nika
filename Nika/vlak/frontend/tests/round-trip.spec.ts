import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("buy a round trip with separate seats and a single payment on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const date = (days: number) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Sofia" })
    .format(new Date(Date.now() + days * 86_400_000));
  const email = `${randomUUID()}@example.com`;
  const password = randomUUID();
  expect((await page.request.post("/api/auth/register", { data: { email, password, name: "Пътник" } })).status()).toBe(201);
  expect((await page.request.post("/api/auth/login", { data: { email, password } })).ok()).toBe(true);

  const query = new URLSearchParams({ a: "София", b: "Пловдив", date: date(1) });
  await page.goto(`/timetable?${query}`);
  const outbound = page.locator("article").filter({ hasText: "L1f-08:10" });
  await outbound.getByRole("link", { name: "Двупосочен билет" }).click();
  await expect(page.getByRole("checkbox", { name: "Двупосочен билет" })).toBeChecked();
  const reverseDate = page.getByLabel("Дата на връщане");
  await expect(reverseDate).toHaveValue(date(1));
  await reverseDate.fill(date(2));
  await page.getByLabel("Влак за връщане").selectOption("L1r-08:10");
  await page.getByRole("button", { name: "Към пътници" }).click();

  for (const [title, seatNumber] of [["Места на отиване", "38"], ["Места на връщане", "39"]]) {
    const picker = page.getByRole("group", { name: title });
    const seat = picker.getByRole("radio", { name: new RegExp(`^Вагон 2, място ${seatNumber},`) });
    await seat.click();
    await expect(seat).toBeChecked();
  }
  await page.getByRole("button", { name: "Преглед на цената" }).click();
  await expect(page.getByRole("heading", { name: "Преглед на поръчката" })).toBeVisible();
  await expect(page.getByText("Общо", { exact: true }).locator("..")).toContainText("8,58");
  await page.getByRole("button", { name: "Към плащане" }).click();
  await page.getByRole("button", { name: "Плати тестово" }).click();
  await expect(page.getByText("Билетите са издадени")).toBeVisible();
  await expect(page.getByText("Място: Вагон 2, място 38")).toBeVisible();
  await expect(page.getByText("Място: Вагон 2, място 39")).toBeVisible();
  await page.getByRole("link", { name: "Моите билети", exact: true }).click();
  await expect(page.getByRole("button", { name: "Покажи QR" })).toHaveCount(2);
  for (const ticket of await (await page.request.get("/api/tickets")).json()) {
    expect((await page.request.delete(`/api/tickets/${ticket.code}`)).ok()).toBe(true);
  }
});
