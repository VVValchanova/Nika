# „Нишка“ · 00 — Audit (Phase 0)

Date: 2026-11-30 · Branch: `redesign/nishka` (from `c0d347c`, the committed „Нощен експрес“ snapshot).

## Starting state

- The previous redesign was already committed as `c0d347c` on `feature/railway-redesign` (not pushed),
  so it lives in history as the "before". Nothing was discarded to start this branch.
- Rollback points: tag `pre-nocturne` (before any redesign) and commit `c0d347c` (nocturne).

## Baseline checks (before any „Нишка“ change)

| Check | Result |
|---|---|
| `npm run lint` | pass |
| `npm run typecheck` | pass |
| `npm run build` | pass |
| backend `pytest` (in Compose) | 10 passed |
| Playwright (Compose stack `nika-nishka`, production build) | 11 passed, **3 failed** (all 45 s timeouts) |

Failing at baseline:
1. `passenger.spec.ts` › purchase, show QR, scan a synthetic camera feed and confirm use
2. `redesign.spec.ts` › a tile failure retains selection on the 2D map
3. `redesign.spec.ts` › radar links a selected marker with the details and list

The local stack runs as Compose project `nika-nishka` on ports 18020 (API) / 13020 (web), because
3000/8000 on this machine belong to an unrelated project. Credentials are throwaway values
generated with `openssl rand`, the same way CI does it.

## Before screenshots

`docs/evidence/nishka/before/` (WebP, viewport only, to keep the repo small): the committed
„Нощен експрес“ production build from the Compose stack, every route at 1440×900, 390×844 and
393×851 (Pixel 5) in the dark theme; the light pass covers `/`, `/timetable`, `/purchase` and
`/tickets` before `/radar` timed out on load. Signed-out, so account screens show the sign-in
prompt. The earlier nocturne checkpoint images are in `before/old-nocturne/`.

## Decisions on the test contract

- **Theme control:** stays a radiogroup named „Тема“ with radios „Системна“, „Светла“, „Тъмна“
  (a segmented pill). `redesign.spec.ts` already uses the radiogroup (changed in `c0d347c`).
- **Navigation names:** „Основна навигация“ (desktop) and „Мобилна навигация“ (dock, < 900 px) stay.
  The footer link group is a separate nav named „Долна навигация“; no spec targets it.
- **Station fields:** „От“ / „До“ remain native `<select>` elements so `selectOption` keeps working;
  the „Нишка“ field is drawn around them (see `docs/WHY_WE_CHOSE.md`).
- Plain test classes stay on the element they mark: `.rail-map`, `.rail-map-canvas`,
  `.nika-home .map-panel`, `.train-list button`, `.ticket-details`, `.station-timeline`,
  `.result-action`, `.checkout-total`.

## Licence findings

The repo `LICENSE` is GPL-2.0 with no "or later" grant from the authors → treat as **GPL-2.0-only**.
Apache-2.0 code is not compatible with GPL-2.0-only. Findings among shipped (non-dev) packages:

| Package | Licence | Where it runs | Note |
|---|---|---|---|
| `@zxing/library` (pulled in by `@zxing/browser`, which itself is MIT) | Apache-2.0 | browser, `/scanner` | **Flag for Alex.** The QR decoder. |
| `@swc/helpers` (pulled in by `next`) | Apache-2.0 | browser bundles | Part of every Next.js app. Flag. |
| `sharp` + `@img/*` (optional dep of `next`) | Apache-2.0 / LGPL-3.0-or-later | server image optimiser | Not used by Nika's code; flag. |
| `@zxing/text-encoding` | Unlicense OR Apache-2.0 | browser | Use under the Unlicense option. |
| `@maplibre/mlt` | MIT OR Apache-2.0 | browser | Use under the MIT option. |
| `caniuse-lite` | CC-BY-4.0 | build tool data | Build-time only. |

Dev-only (not distributed): `typescript`, `@playwright/test` (Apache-2.0).
These are flagged, not changed. Not legal advice; Alex decides how to handle them.

## Deleted in Phase 0

Removed (in the Phase 0+1 commit, because each deleted file is replaced by its „Нишка“ version): every file in `app/styles/`,
the old `components/ui` primitives (Bento, Button, CommandPalette, Dock, EmptyState, Field, FlapText,
LiveDot, Loader, Masthead, NextTrip, RailCanvas, Skeleton, StationPicker, StatusPill, Wordmark,
spotlight), `components/home.tsx`, and the „Нощен експрес“ docs. `nav.ts` keeps the route list and
`isCurrent`. Screen JSX is replaced screen by screen in Phases 2–6 (blanking it now would break the
app and the logic it carries); every screen is rewritten, not re-skinned.

## Grep check

`grep -rniE "nocturne|нощен|5b8cff|2f5bea|f7f3ff|221733|surface-1|hairline|bento|flap"` over the
frontend now only matches (a) the required **SplitFlap** component (the brief asks for it while also
banning "flap" in this grep; the component is new code, not the old FlapText) and (b) the Bulgarian
phrase „нощен курс“ on the scanner, which means "night service" and is not the old identity.

## Full test contract (`grep -rn "getBy\|locator" frontend/tests`)

```
tests/assistant.spec.ts:5:  const launcher = page.getByRole("button", { name: "Помощник Nika" });
tests/assistant.spec.ts:7:  await expect(page.getByRole("button", { name: "Затвори помощника" })).toBeFocused();
tests/assistant.spec.ts:8:  await page.getByRole("button", { name: "Как да покажа QR кода си?" }).click();
tests/assistant.spec.ts:9:  await expect(page.getByRole("log")).toContainText("Покажи QR");
tests/assistant.spec.ts:10:  await expect(page.getByRole("link", { name: "Отвори билетите" })).toHaveAttribute("href", "/tickets");
tests/home-motion.spec.ts:6:  await expect(page.getByRole("heading", { level: 1, name: /Следваща спирка/ })).toBeVisible();
tests/home-motion.spec.ts:7:  const find = page.getByRole("button", { name: "Намери влак" });
tests/home-motion.spec.ts:10:  await expect(page.getByRole("combobox", { name: "До", exact: true })).toBeInViewport({ ratio: 1 });
tests/home-motion.spec.ts:11:  const dock = await page.getByRole("navigation", { name: "Мобилна навигация" }).boundingBox();
tests/home-motion.spec.ts:12:  const planner = await page.locator(".hero-planner").boundingBox();
tests/home-motion.spec.ts:16:  await expect(page.locator(".the-line-lit")).toBeAttached();
tests/home-motion.spec.ts:18:  await expect(page.locator(".the-line-lit")).toBeHidden();
tests/home-motion.spec.ts:19:  await expect(page.getByRole("button", { name: "2D", exact: true })).toBeVisible();
tests/passenger.spec.ts:16:  await page.getByLabel("Име", { exact: true }).fill("Пътник Тест");
tests/passenger.spec.ts:17:  await page.getByLabel("Имейл").fill(`${randomUUID()}@example.com`);
tests/passenger.spec.ts:18:  await page.getByLabel("Парола", { exact: true }).fill(password());
tests/passenger.spec.ts:19:  await page.getByRole("button", { name: "Създай акаунт" }).click();
tests/passenger.spec.ts:20:  await expect(page.getByRole("heading", { name: "Профил", exact: true })).toBeVisible();
tests/passenger.spec.ts:45:    await page.getByRole("combobox", { name: "До", exact: true }).selectOption("Пловдив");
tests/passenger.spec.ts:46:    await page.getByLabel("Дата", { exact: true }).fill(date);
tests/passenger.spec.ts:47:    await page.getByRole("button", { name: "Намери влак" }).click();
tests/passenger.spec.ts:48:    const trip = page.locator("article").filter({ hasText: id });
tests/passenger.spec.ts:49:    await expect(trip.locator(".result-action")).toContainText("€");
tests/passenger.spec.ts:50:    await trip.getByRole("button", { name: "Спирки и маршрут" }).click();
tests/passenger.spec.ts:51:    await expect(trip.locator(".station-timeline")).toContainText("Пловдив");
tests/passenger.spec.ts:52:    await trip.getByRole("link", { name: "Избери" }).click();
tests/passenger.spec.ts:53:    await page.getByRole("button", { name: "Към пътници" }).click();
tests/passenger.spec.ts:54:    await page.getByRole("combobox", { name: "Място за пътник 1" }).selectOption("2-18");
tests/passenger.spec.ts:55:    await page.getByRole("button", { name: "Преглед на цената" }).click();
tests/passenger.spec.ts:56:    await page.getByRole("button", { name: "Към плащане" }).click();
tests/passenger.spec.ts:57:    await expect(page.locator(".checkout-total")).toContainText("€");
tests/passenger.spec.ts:58:    await expect(page.getByText("Тестово плащане.", { exact: false })).toBeVisible();
tests/passenger.spec.ts:59:    await page.getByRole("button", { name: "Плати тестово" }).click();
tests/passenger.spec.ts:60:    await expect(page.getByText("Билетът е издаден")).toBeVisible();
tests/passenger.spec.ts:61:    await page.getByRole("link", { name: "Моите билети" }).click();
tests/passenger.spec.ts:62:    const ticket = page.locator("article").filter({ hasText: id });
tests/passenger.spec.ts:63:    await expect(ticket.locator(".ticket-details")).toContainText("€");
tests/passenger.spec.ts:65:    await ticket.getByRole("button", { name: "Покажи QR" }).click();
tests/passenger.spec.ts:66:    const dialog = page.getByRole("dialog", { name: "QR код на билета" });
tests/passenger.spec.ts:68:    const code = (await dialog.locator("code").textContent())!.trim();
tests/passenger.spec.ts:69:    const qr = await dialog.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
tests/passenger.spec.ts:71:    await expect(ticket.getByRole("button", { name: "Покажи QR" })).toBeFocused();
tests/passenger.spec.ts:73:    await expect(page.locator("article").filter({ hasText: id })).toBeVisible();
tests/passenger.spec.ts:104:    await scanner.getByLabel("Дата на курса").fill(date);
tests/passenger.spec.ts:105:    await scanner.getByLabel("Номер на влака").fill(id);
tests/passenger.spec.ts:106:    await scanner.getByRole("button", { name: "Включи камерата" }).click();
tests/passenger.spec.ts:107:    await expect(scanner.getByText("Валиден билет", { exact: true })).toBeVisible({ timeout: 12000 });
tests/passenger.spec.ts:108:    await expect(scanner.getByLabel("Код на билет")).toHaveValue(code);
tests/passenger.spec.ts:109:    await scanner.getByRole("button", { name: "Потвърди използване" }).click();
tests/passenger.spec.ts:110:    await expect(scanner.getByText("Използването е потвърдено")).toBeVisible();
tests/passenger.spec.ts:111:    await scanner.getByRole("button", { name: "Провери", exact: true }).click();
tests/passenger.spec.ts:112:    await expect(scanner.getByText("Вече използван.")).toBeVisible();
tests/passenger.spec.ts:128:  await page.getByLabel("Номер на влака").fill("L1f-08:10");
tests/passenger.spec.ts:129:  await page.getByRole("button", { name: "Включи камерата" }).click();
tests/passenger.spec.ts:130:  await expect(page.getByText("Камерата е недостъпна.", { exact: false })).toBeVisible();
tests/passenger.spec.ts:131:  await page.getByLabel("Код на билет").fill("missing-ticket");
tests/passenger.spec.ts:132:  await page.getByRole("button", { name: "Провери", exact: true }).click();
tests/passenger.spec.ts:133:  await expect(page.getByText("Билетът не съществува.")).toBeVisible();
tests/passenger.spec.ts:135:  await page.getByRole("button", { name: "Провери", exact: true }).click();
tests/passenger.spec.ts:136:  await expect(page.getByText("Проверката е недостъпна")).toBeVisible();
tests/passenger.spec.ts:144:    await expect(page.getByRole("heading", { level: 1, name: /Следваща спирка/ })).toBeVisible();
tests/passenger.spec.ts:145:    await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
tests/passenger.spec.ts:147:    await expect(page.getByRole("navigation", { name: width < 900 ? "Мобилна навигация" : "Основна навигация" })).toBeVisible();
tests/passenger.spec.ts:149:    await expect(page.getByRole("link", { name: "Към съдържанието" })).toBeFocused();
tests/passenger.spec.ts:151:    await expect(page.getByRole("main")).toBeFocused();
tests/passenger.spec.ts:163:  await expect(page.getByRole("link", { name: "Nika, начало" })).toBeVisible();
tests/passenger.spec.ts:169:  await expect(page.getByRole("heading", { name: "Няма интернет връзка" })).toBeVisible();
tests/passenger.spec.ts:175:  await page.getByRole("button", { name: "Съобщения", exact: true }).click();
tests/passenger.spec.ts:176:  await page.getByRole("link", { name: "Демонстрационни разписания", exact: true }).click();
tests/passenger.spec.ts:177:  await expect(page.getByRole("heading", { name: "Демонстрационни разписания" })).toBeVisible();
tests/passenger.spec.ts:179:  await expect(page.getByText("Пловдив", { exact: true })).toBeVisible();
tests/passenger.spec.ts:180:  await page.getByText("Къде е електронният ми билет?", { exact: true }).click();
tests/passenger.spec.ts:181:  await expect(page.getByRole("link", { name: "„Моите билети“" })).toBeVisible();
tests/passenger.spec.ts:183:  await expect(page.getByRole("heading", { name: "Проверете QR код" })).toBeVisible();
tests/passenger.spec.ts:185:  await page.getByRole("combobox", { name: "Линия", exact: true }).selectOption("L1");
tests/passenger.spec.ts:186:  await page.getByLabel("Номер на влака").fill("missing-train");
tests/passenger.spec.ts:187:  await expect(page.getByText("Няма влакове по избраните филтри.")).toBeVisible();
tests/passenger.spec.ts:188:  await expect(page.getByText("Демо", { exact: true })).toBeVisible();
tests/passenger.spec.ts:192:  await page.getByRole("combobox", { name: "Категория" }).selectOption("Гара");
tests/passenger.spec.ts:193:  await page.getByLabel("Описание").fill("Тестов сигнал за информационното табло");
tests/passenger.spec.ts:194:  await page.getByRole("combobox", { name: "Гара (по избор)" }).selectOption("София");
tests/passenger.spec.ts:195:  await page.getByRole("button", { name: "Подай сигнал" }).click();
tests/passenger.spec.ts:196:  const received = page.getByText("Сигналът е получен.", { exact: false });
tests/passenger.spec.ts:198:  const reference = (await received.locator("strong").textContent())!.trim();
tests/passenger.spec.ts:204:    const report = desk.locator("form").filter({ hasText: reference });
tests/passenger.spec.ts:205:    await report.getByRole("combobox", { name: "Статус" }).selectOption("resolved");
tests/passenger.spec.ts:206:    await report.getByRole("button", { name: "Запази" }).click();
tests/passenger.spec.ts:212:    await expect(page.getByText("Приключен", { exact: true })).toBeVisible();
tests/radar.spec.ts:10:  await expect(page.getByRole("link", { name: "Официален радар на БДЖ" })).toHaveAttribute("href", "https://radar.bdz.bg/bg");
tests/radar.spec.ts:11:  await page.getByRole("button", { name: "Данни на БДЖ" }).click();
tests/radar.spec.ts:12:  const pin = page.getByRole("button", { name: "Влак 1621", exact: true });
tests/radar.spec.ts:15:  await expect(page.getByRole("heading", { name: "Влак 1621" })).toBeVisible();
tests/radar.spec.ts:16:  await expect(page.getByText("Обновено", { exact: false })).toBeVisible();
tests/radar.spec.ts:17:  await expect(page.getByRole("link", { name: "Условия за използване" })).toBeVisible();
tests/radar.spec.ts:18:  await expect(page.getByText("Навреме", { exact: true })).toHaveCount(0);
tests/redesign.spec.ts:11:    const map = page.locator(".rail-map");
tests/redesign.spec.ts:12:    const scene = map.locator(".rail-map-canvas");
tests/redesign.spec.ts:13:    const mode2 = map.getByRole("button", { name: "2D" });
tests/redesign.spec.ts:14:    const mode3 = map.getByRole("button", { name: "3D" });
tests/redesign.spec.ts:15:    const theme = page.getByRole("radiogroup", { name: "Тема" });
tests/redesign.spec.ts:16:    const pick = (label: string) => theme.getByRole("radio", { name: label }).check();
tests/redesign.spec.ts:19:    await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
tests/redesign.spec.ts:20:    await page.getByRole("button", { name: "Варна", exact: true }).click();
tests/redesign.spec.ts:21:    await expect(page.getByRole("combobox", { name: "До", exact: true })).toHaveValue("Варна");
tests/redesign.spec.ts:22:    await expect(map.getByRole("button", { name: "Гара Варна", exact: true })).toHaveAttribute("aria-pressed", "true");
tests/redesign.spec.ts:23:    await page.getByRole("button", { name: "Размени гарите" }).click();
tests/redesign.spec.ts:24:    await expect(page.getByRole("combobox", { name: "От", exact: true })).toHaveValue("Варна");
tests/redesign.spec.ts:25:    await page.getByRole("button", { name: "Размени гарите" }).click();
tests/redesign.spec.ts:26:    await expect(map.getByText("Схематичен маршрут")).toBeVisible();
tests/redesign.spec.ts:29:    await page.getByLabel("Дата", { exact: true }).fill(tomorrow);
tests/redesign.spec.ts:30:    await page.getByRole("combobox", { name: "Покажи курс" }).selectOption({ index: 1 });
tests/redesign.spec.ts:31:    const stop = map.getByRole("button", { name: "Гара Плевен", exact: true });
tests/redesign.spec.ts:33:    await map.getByRole("button", { name: "Увеличи", exact: true }).click();
tests/redesign.spec.ts:40:      await expect(page.locator("html")).toHaveAttribute("data-theme", palette);
tests/redesign.spec.ts:53:      await expect(map.getByRole("button", { name: "Гара Варна", exact: true })).toHaveAttribute("aria-pressed", "true");
tests/redesign.spec.ts:60:    await expect(theme.getByRole("radio", { name: "Тъмна" })).toBeChecked();
tests/redesign.spec.ts:61:    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
tests/redesign.spec.ts:64:    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
tests/redesign.spec.ts:71:  const map = page.locator(".rail-map");
tests/redesign.spec.ts:72:  const mode3 = map.getByRole("button", { name: "3D" });
tests/redesign.spec.ts:74:  await expect(page.getByRole("button", { name: "Намери влак" })).toBeEnabled();
tests/redesign.spec.ts:75:  await map.getByRole("button", { name: "Гара Пловдив", exact: true }).click();
tests/redesign.spec.ts:76:  await expect(page.getByRole("combobox", { name: "До", exact: true })).toHaveValue("Пловдив");
tests/redesign.spec.ts:78:  await expect(map.getByText("3D релефът е недостъпен.", { exact: false })).toBeVisible({ timeout: 18_000 });
tests/redesign.spec.ts:80:  await expect(map.getByRole("button", { name: "Гара Пловдив", exact: true })).toHaveAttribute("aria-pressed", "true");
tests/redesign.spec.ts:89:  const marker = page.locator(".rail-map").getByRole("button", { name: "Влак L1f-08:10", exact: true });
tests/redesign.spec.ts:90:  await expect(page.locator(".rail-map")).toHaveAttribute("data-map-state", "available");
tests/redesign.spec.ts:92:  const sheet = page.getByRole("region", { name: "Подробности за избора" });
tests/redesign.spec.ts:95:  await expect(page.locator(".train-list button").first()).toHaveAttribute("aria-pressed", "true");
tests/redesign.spec.ts:96:  await sheet.getByRole("button", { name: "Затвори подробностите" }).click();
tests/redesign.spec.ts:98:  await page.locator(".train-list button").first().click();

```
