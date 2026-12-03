import { randomUUID } from "node:crypto";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const password = () => randomUUID();

async function logIn(context: BrowserContext, role: "admin" | "conductor") {
  const email = process.env[`NIKA_TEST_${role.toUpperCase()}_EMAIL`];
  const secret = process.env[`NIKA_TEST_${role.toUpperCase()}_PASSWORD`];
  if (!email || !secret) throw new Error(`Missing browser fixture for ${role}`);
  const response = await context.request.post("/api/auth/login", { data: { email, password: secret } });
  expect(response.ok()).toBeTruthy();
}

async function register(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Име", { exact: true }).fill("Пътник Тест");
  await page.getByLabel("Имейл").fill(`${randomUUID()}@example.com`);
  await page.getByLabel("Парола", { exact: true }).fill(password());
  await page.getByRole("button", { name: "Създай акаунт" }).click();
  await expect(page.getByRole("heading", { name: "Профил", exact: true })).toBeVisible();
}

test("purchase, show QR, scan a synthetic camera feed and confirm use", async ({ page, browser }) => {
  const baseURL = test.info().project.use.baseURL;
  const admin = await browser.newContext({ baseURL });
  await logIn(admin, "admin");
  const conductor = await browser.newContext({
    baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce",
  });
  await logIn(conductor, "conductor");
  const departure = new Date(Date.now() + 12 * 60_000);
  const timezone = "Europe/Sofia";
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone }).format(departure);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(departure);
  const line = "QA" + randomUUID().slice(0, 7).toUpperCase();
  const id = `${line}f-${time}`;
  const schedule = { stops: [["София", 0], ["Пловдив", 45]], departures: [time], delay: 0, enabled: true };

  try {
    expect((await admin.request.put("/api/admin/schedules/" + line, { data: schedule })).ok()).toBeTruthy();
    await register(page);
    await page.goto("/");
    await page.getByRole("combobox", { name: "До", exact: true }).selectOption("Пловдив");
    await page.getByLabel("Дата", { exact: true }).fill(date);
    await page.getByRole("button", { name: "Намери влак" }).click();
    const trip = page.locator("article").filter({ hasText: id });
    await expect(trip.locator(".result-action")).toContainText("€");
    await trip.getByRole("button", { name: "Спирки и маршрут" }).click();
    await expect(trip.locator(".station-timeline")).toContainText("Пловдив");
    await trip.getByRole("link", { name: "Избери" }).click();
    await page.getByRole("button", { name: "Към пътници" }).click();
    const seat = page.getByRole("radio", { name: /^Вагон 2, място 18,/ });
    await seat.click();
    await expect(seat).toBeChecked();
    await page.getByRole("button", { name: "Преглед на цената" }).click();
    await page.getByRole("button", { name: "Към плащане" }).click();
    await expect(page.locator(".checkout-total")).toContainText("€");
    await expect(page.getByText("Тестово плащане.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Плати тестово" }).click();
    await expect(page.getByText("Билетът е издаден")).toBeVisible();
    await page.getByRole("link", { name: "Моите билети" }).click();
    const ticket = page.locator("article").filter({ hasText: id });
    await expect(ticket.locator(".ticket-details")).toContainText("€");
    await expect(ticket).toContainText("Вагон 2, място 18");
    await ticket.getByRole("button", { name: "Покажи QR" }).click();
    const dialog = page.getByRole("dialog", { name: "QR код на билета" });
    await expect(dialog).toBeVisible();
    const code = (await dialog.locator("code").textContent())!.trim();
    const qr = await dialog.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
    await page.keyboard.press("Escape");
    await expect(ticket.getByRole("button", { name: "Покажи QR" })).toBeFocused();
    await page.goto("/profile");
    await expect(page.locator("article").filter({ hasText: id })).toBeVisible();

    const scanner = await conductor.newPage();
    await scanner.addInitScript(data => {
      Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
        configurable: true,
        value: async () => {
          const image = new Image();
          image.src = data;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = 640;
          canvas.height = 480;
          const context = canvas.getContext("2d")!;
          const render = () => {
            context.fillStyle = "#fff";
            context.fillRect(0, 0, 640, 480);
            context.imageSmoothingEnabled = false;
            context.drawImage(image, 150, 65, 340, 340);
          };
          render();
          const stream = canvas.captureStream(12);
          const timer = setInterval(render, 80);
          const track = stream.getVideoTracks()[0];
          const stop = track.stop.bind(track);
          track.stop = () => { clearInterval(timer); stop(); };
          return stream;
        },
      });
    }, qr);
    await scanner.goto("/scanner");
    await scanner.getByLabel("Дата на курса").fill(date);
    await scanner.getByLabel("Номер на влака").fill(id);
    await scanner.getByRole("button", { name: "Включи камерата" }).click();
    await expect(scanner.getByText("Валиден билет", { exact: true })).toBeVisible({ timeout: 12000 });
    await expect(scanner.locator(".scan-verdict.verdict-valid")).toBeVisible();
    await expect(scanner.getByLabel("Код на билет")).toHaveValue(code);
    await scanner.getByRole("button", { name: "Потвърди използване" }).click();
    await expect(scanner.getByText("Използването е потвърдено")).toBeVisible();
    await expect(scanner.locator(".scan-verdict.verdict-used")).toContainText("Използван билет");
    await scanner.getByRole("button", { name: "Провери", exact: true }).click();
    await expect(scanner.getByText("Вече използван.")).toBeVisible();
    await expect(scanner.locator(".scan-verdict.verdict-used")).toContainText("Използван билет");
    await expect(scanner.getByRole("button", { name: "Потвърди използване" })).toHaveCount(0);
  } finally {
    await admin.request.put("/api/admin/schedules/" + line, { data: { ...schedule, enabled: false } });
    await admin.close();
    await conductor.close();
  }
});

test("show the camera permission failure and accept a manual code", async ({ context, page }) => {
  await logIn(context, "conductor");
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () => Promise.reject(new DOMException("Denied", "NotAllowedError")),
    });
  });
  await page.goto("/scanner");
  await page.getByLabel("Номер на влака").fill("L1f-08:10");
  await page.getByRole("button", { name: "Включи камерата" }).click();
  await expect(page.getByText("Камерата е недостъпна.", { exact: false })).toBeVisible();
  await page.getByLabel("Код на билет").fill("missing-ticket");
  await page.getByRole("button", { name: "Провери", exact: true }).click();
  await expect(page.getByText("Билетът не съществува.")).toBeVisible();
  await expect(page.locator(".scan-verdict.verdict-invalid")).toContainText("Невалиден билет");
  await page.route("**/api/inspection/check", route => route.abort());
  await page.getByRole("button", { name: "Провери", exact: true }).click();
  await expect(page.getByText("Проверката е недостъпна")).toBeVisible();
  await expect(page.locator(".scan-verdict.verdict-unavailable")).toBeVisible();
});

for (const width of [390, 768, 1440]) {
  test(`responsive layout and keyboard navigation at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /Следваща спирка/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByRole("navigation", { name: width < 900 ? "Мобилна навигация" : "Основна навигация" })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Към съдържанието" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    await page.screenshot({ path: info.outputPath(`home-${width}.png`), fullPage: true });
  });
}

test("an installed service worker shows the offline screen without caching API responses", async ({ page, context }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Nika | Железопътни пътувания");
  await expect(page.getByRole("link", { name: "Nika, начало" })).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const manifest = await page.request.get("/manifest.webmanifest");
  expect(await manifest.json()).toMatchObject({ display: "standalone", name: "Nika", short_name: "Nika" });
  await context.setOffline(true);
  await page.goto("/tickets", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Няма интернет връзка" })).toBeVisible();
  await expect(page).toHaveTitle("Nika · Няма връзка");
});

test("passenger information, radar filters and report administration", async ({ page, browser }) => {
  await page.goto("/news");
  await page.getByRole("button", { name: "Съобщения", exact: true }).click();
  await page.getByRole("link", { name: "Демонстрационни разписания", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Демонстрационни разписания" })).toBeVisible();
  await page.goto("/info");
  await expect(page.getByText("Пловдив", { exact: true })).toBeVisible();
  await page.getByText("Къде е електронният ми билет?", { exact: true }).click();
  await expect(page.getByRole("link", { name: "„Моите билети“" })).toBeVisible();
  await page.goto("/guide");
  await expect(page.getByRole("heading", { name: "Проверете QR код" })).toBeVisible();
  await page.goto("/radar");
  await page.getByRole("combobox", { name: "Линия", exact: true }).selectOption("L1");
  await page.getByLabel("Номер на влака").fill("missing-train");
  await expect(page.getByText("Няма влакове по избраните филтри.")).toBeVisible();
  await expect(page.getByText("Демо", { exact: true })).toBeVisible();

  await register(page);
  await page.goto("/reports");
  await page.getByRole("combobox", { name: "Категория" }).selectOption("Гара");
  await page.getByLabel("Описание").fill("Тестов сигнал за информационното табло");
  await page.getByRole("combobox", { name: "Гара (по избор)" }).selectOption("София");
  await page.getByRole("button", { name: "Подай сигнал" }).click();
  const received = page.getByText("Сигналът е получен.", { exact: false });
  await expect(received).toBeVisible();
  const reference = (await received.locator("strong").textContent())!.trim();
  const admin = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  try {
    await logIn(admin, "admin");
    const desk = await admin.newPage();
    await desk.goto("/admin");
    const report = desk.locator("form").filter({ hasText: reference });
    await report.getByRole("combobox", { name: "Статус" }).selectOption("resolved");
    await report.getByRole("button", { name: "Запази" }).click();
    await expect.poll(async () => {
      const response = await page.request.get("/api/reports");
      return (await response.json()).find((item: { reference: string }) => item.reference === reference)?.status;
    }).toBe("resolved");
    await page.reload();
    await expect(page.getByText("Приключен", { exact: true })).toBeVisible();
  } finally {
    await admin.close();
  }
});
