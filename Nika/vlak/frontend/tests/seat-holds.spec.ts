import { randomUUID } from "node:crypto";
import { expect, test, type Page, type Route } from "@playwright/test";

const seat = (page: Page, number: number) => page.getByRole("radio", { name: new RegExp(`^Вагон 2, място ${number},`) });

test("laptop and phone share seat holds while separate checkouts stay isolated", async ({ browser, baseURL }, info) => {
  test.setTimeout(60000);
  const laptop = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, colorScheme: "light" });
  const phone = await browser.newContext({
    baseURL: process.env.NIKA_TEST_LAN_URL ?? baseURL,
    viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true, colorScheme: "dark",
  });
  const email = `${randomUUID()}@example.com`;
  const password = randomUUID();
  const desktop = await laptop.newPage();
  const mobile = await phone.newPage();
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Sofia" }).format(new Date(Date.now() + 86400000));
  const query = new URLSearchParams({ a: "София", b: "Пловдив", date: day, trip: "L1f-08:10" });
  const checkouts = new Map<Page, string>();
  async function login(page: Page) {
    await page.goto("/login");
    await page.getByLabel("Имейл").fill(email);
    await page.getByLabel("Парола", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Влез", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Профил", exact: true })).toBeVisible();
  }
  try {
    expect((await laptop.request.post("/api/auth/register", { data: { email, password, name: "Демо Пътник" } })).status()).toBe(201);
    await Promise.all([login(desktop), login(mobile)]);
    for (const page of [desktop, mobile]) {
      await page.goto(`/purchase?${query}`);
      const request = page.waitForRequest(item => new URL(item.url()).pathname === "/api/tickets/seats");
      await page.getByRole("button", { name: "Към пътници" }).click();
      const checkoutId = new URL((await request).url()).searchParams.get("checkout_id");
      expect(checkoutId).toBeTruthy();
      checkouts.set(page, checkoutId!);
      await expect(seat(page, 16)).toBeEnabled();
    }

    await seat(desktop, 16).focus();
    await desktop.keyboard.press("Space");
    await expect(seat(desktop, 16)).toBeChecked();
    await expect(seat(mobile, 16)).toHaveAccessibleName(/Временно заето/);
    await expect(seat(mobile, 16)).toBeDisabled();
    const grid = mobile.locator(".seat-picker .sm-grid");
    expect(await grid.evaluate(element => ({
      fits: element.scrollWidth === element.clientWidth,
      tracks: getComputedStyle(element).gridTemplateColumns.split(" ").length,
    }))).toEqual({ fits: true, tracks: 5 });

    // Freeze just the availability view to exercise a race before the next poll.
    const pattern = "**/api/tickets/seats?*";
    let cached: unknown;
    const stale = async (route: Route) => {
      cached ??= await (await route.fetch()).json();
      await route.fulfill({ json: cached });
    };
    await mobile.route(pattern, stale);
    await expect.poll(() => !!cached).toBe(true);
    await seat(desktop, 17).click();
    await expect(seat(desktop, 17)).toBeChecked();
    await expect(seat(mobile, 17)).toBeEnabled();
    const conflict = mobile.waitForResponse(response => response.url().endsWith("/tickets/seats/hold"));
    await seat(mobile, 17).tap();
    expect((await conflict).status()).toBe(409);
    const picker = mobile.getByRole("group", { name: "Избор на място" });
    await expect(picker.getByRole("alert")).toContainText("Избраното място вече е заето. Избери друго място.");
    await mobile.unroute(pattern, stale);
    await expect(seat(mobile, 17)).toBeDisabled();
    await expect(seat(mobile, 16)).toBeEnabled();
    await seat(mobile, 18).tap();
    await expect(seat(mobile, 18)).toBeChecked();
    await expect(seat(desktop, 18)).toBeDisabled();
    await phone.setOffline(true);
    await expect(picker.getByRole("alert")).toContainText("Няма връзка със сървъра");
    await phone.setOffline(false);
    const retry = picker.getByRole("button", { name: "Опитай отново" });
    if (await retry.isVisible()) await retry.click();
    await expect(seat(mobile, 18)).toBeChecked();
    await expect(seat(mobile, 19)).toBeEnabled();
    await seat(mobile, 42).scrollIntoViewIfNeeded();
    await expect(picker.getByRole("list", { name: "Легенда" })).toBeInViewport({ ratio: 1 });
    await mobile.locator(".seat-picker .sm-coach").scrollIntoViewIfNeeded();
    await mobile.screenshot({ path: info.outputPath("phone-dark-seat-map.png") });
    await desktop.locator(".seat-picker .sm-coach").scrollIntoViewIfNeeded();
    await desktop.screenshot({ path: info.outputPath("laptop-light-seat-map.png") });

    await mobile.setViewportSize({ width: 390, height: 844 });
    await mobile.getByRole("radio", { name: "Светла", exact: true }).click();
    await expect(mobile.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(seat(mobile, 18)).toBeChecked();
    expect(await grid.evaluate(element => element.scrollWidth === element.clientWidth)).toBe(true);

    await mobile.getByRole("button", { name: "Преглед на цената" }).click();
    await mobile.getByRole("button", { name: "Към плащане" }).click();
    await mobile.getByRole("button", { name: "Плати тестово" }).click();
    await expect(mobile.getByText("Билетът е издаден")).toBeVisible();
    await expect(mobile.getByText("Място: Вагон 2, място 18")).toBeVisible();
    await expect(seat(desktop, 18)).toHaveAccessibleName(/, Заето$/);
    await desktop.getByRole("button", { name: "Освободи мястото" }).click();
    await expect(seat(desktop, 17)).toBeEnabled();
    const sold = (await (await phone.request.get("/api/tickets")).json())[0];
    expect((await phone.request.delete(`/api/tickets/${sold.code}`)).ok()).toBe(true);
  } finally {
    await phone.setOffline(false);
    await Promise.allSettled([...checkouts].map(([page, id]) => page.request.post("/api/tickets/seats/release", {
      data: { checkout_id: id },
    })));
    await Promise.all([laptop.close(), phone.close()]);
  }
});
