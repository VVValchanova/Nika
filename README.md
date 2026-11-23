# Влак+

Приложение за железопътни разписания, електронни билети, проверка на QR кодове и информация за пътниците. Интерфейсът е на български.

## Локално стартиране

Необходим е Docker с Compose. От корена на репото:

```bash
cp .env.example .env
```

В PowerShell командата е `Copy-Item .env.example .env`. Задайте локална парола в `POSTGRES_PASSWORD` в копирания файл.

```bash
docker compose up -d --build --wait
docker compose ps
```

- Приложение: http://localhost:3000
- OpenAPI: http://127.0.0.1:8000/docs
- При зает порт задайте `FRONTEND_PORT` или `BACKEND_PORT` в `.env`.

Compose изчаква PostgreSQL, изпълнява `alembic upgrade head` и добавя демо разписания и статии. Инициализацията запазва локалните редакции. Данните се пазят във volume `postgres`. Архивирайте го преди промени в базата. Проследяваният файл `vlak.db` е оригиналната празна SQLite база на демото. Приложението използва PostgreSQL.

За промени във frontend-а стартирайте `npm ci` и `npm run dev` от `demoJoneAtanasov/vlak/frontend`. Backend-ът може да остане в Compose. Задайте `BACKEND_URL` за Next.js, ако API е на различен порт. Клиентските заявки минават през Next.js на същия origin.

## Акаунти и права

Пътник се регистрира от интерфейса. За локални ролеви акаунти изпълнете командите и въведете различна парола от поне 12 знака при поканата.

```bash
docker compose exec backend python -m data.seed --create-user passenger --email passenger@example.com --name "Demo Passenger"
docker compose exec backend python -m data.seed --create-user conductor --email conductor@example.com --name "Demo Conductor"
docker compose exec backend python -m data.seed --create-user admin --email admin@example.com --name "Demo Administrator"
```

Кондукторът и администраторът имат достъп до скенера. Администраторът може да добавя и редактира линии и статии, да деактивира линии и да променя статуса на сигналите. Разписанията се повтарят ежедневно и се показват по часовата зона Europe/Sofia.

## Демо на билет и QR проверка

1. За предвидима проверка администраторът може да добави линия с час на отпътуване около 10 минути напред. Примерни гари и отмествания са `София | 0` и `Пловдив | 45`.
2. Като пътник отворете „Разписание“, изберете курса и преминете през прегледа на пътниците и цената. Завършете с „Плати тестово“.
3. В „Моите билети“ отворете новия билет. QR кодът съдържа случаен идентификатор. Кодът за ръчно въвеждане е под него.
4. В отделен браузърен профил влезте като кондуктор и отворете „Сканиране“. Въведете датата на тръгване от началната гара и номера на влака, например `L1f-08:10`.
5. Натиснете „Провери“ след въвеждане на кода или включете камерата. След валиден резултат натиснете „Потвърди използване“. При повторна проверка на същия курс ще видите „Вече използван“.
6. При прекачване използвайте същия QR код за двата курса. Всеки курс се потвърждава по веднъж.

Билетът може да се провери от 30 минути преди тръгване до два часа след пристигане за съответния сегмент, с отчитане на заложеното демонстрационно закъснение. Потвърждението записва кондуктора и часа. Проверката изисква интернет връзка към сървъра.

`DEMO_PAYMENTS=true` активира симулирано плащане без платежни данни. `DEMO_PAYMENTS=false` изключва покупката, докато няма интегриран доставчик. Разписанията и позициите са демонстрационни. Помощникът запазва локалните си отговори и може да ползва Anthropic при предоставен `ANTHROPIC_API_KEY` в средата на backend-а.

## Инсталиране и HTTPS

- **Android** — в Chrome изберете Install app или Add to Home screen.
- **iOS/iPadOS** — в Safari изберете Share и Add to Home Screen.
- **Desktop** — в Chrome или Edge използвайте бутона за инсталиране в адресната лента или в менюто.

За телефон използвайте доверен HTTPS адрес, който насочва към frontend контейнера и запазва публичния Host header. Задайте `SECURE_COOKIES=true` за HTTPS. HTTP localhost е достатъчен за тестване на същия компютър. Вътрешен IP адрес през HTTP обичайно не предоставя достъп до камерата. Service worker-ът показва offline екран и не кешира заявки за билети или проверки. Подробните стъпки за проверка с два физически телефона са в [docs/verification.md](docs/verification.md).

## Архитектура и проверки

| Слой | Код |
| --- | --- |
| Presentation | `frontend/app`, `frontend/components`, `backend/presentation` |
| Business logic | `backend/services` |
| Data access | `backend/data`, `backend/migrations` |

FastAPI routers валидират входа и делегират към услугите. Репозиториите изпълняват заявките към PostgreSQL. Покупката и потвърждението на използване са транзакционни. Записът за използване има уникален ключ за билет и курс, а потвърждението заключва билета в PostgreSQL.

Съществуващите публични адреси за гари, линии, директни маршрути, позиции и помощник остават достъпни. Старият формат за покупка допуска UUIDv4 като ключ за гост. Връщането изисква удостоверен собственик или същия ключ за гост чрез `owner`. Интерфейсът работи с акаунт и HttpOnly сесия.

```bash
docker compose exec -T backend pip install -r requirements-dev.txt
docker compose exec -T backend alembic check
docker compose exec -T backend ruff check .
docker compose exec -T backend python -m pytest -q

cd demoJoneAtanasov/vlak/frontend
npm ci
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Изпълнявайте интеграционните тестове срещу локална тестова база. За Playwright настройте `NIKA_TEST_ADMIN_EMAIL`, `NIKA_TEST_ADMIN_PASSWORD`, `NIKA_TEST_CONDUCTOR_EMAIL` и `NIKA_TEST_CONDUCTOR_PASSWORD` с ролевите акаунти. Задайте `NIKA_TEST_BASE_URL`, ако ползвате различен frontend адрес. Офлайн тестът очаква production build. GitHub Actions създава временни ролеви акаунти и изпълнява проверките автоматично.

Снимката на началния екран е генерирана илюстрация на железопътна гара.
