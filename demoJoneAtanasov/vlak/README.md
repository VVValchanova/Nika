# Влак+ — по-добрият БДЖ
Next.js (мобилен UI) + FastAPI (Python) + SQLite (SQL).

## Backend
cd backend && pip install -r requirements.txt
export ANTHROPIC_API_KEY=...   # по желание – истински AI помощник
uvicorn main:app --reload --host 0.0.0.0

## Frontend
cd frontend && npm install && npm run dev
(за телефон: NEXT_PUBLIC_API=http://<IP-на-компютъра>:8000 npm run dev)

## Какво има
Търсене и цени, покупка на билет (1/2 клас, място, код), връщане, карта с влакове на живо
(симулация по разписание), закъснения, AI помощник (Claude или резервен режим).
## Следващи стъпки
Реални данни/GTFS, плащане (Stripe), вход, push известия, Capacitor за App Store/Google Play.
