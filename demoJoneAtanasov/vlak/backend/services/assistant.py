import os
from urllib.parse import urlencode

import httpx

from services.timetable import lines, local_day, search

STATION_EN = {
    "София": "Sofia", "Пловдив": "Plovdiv", "Стара Загора": "Stara Zagora", "Сливен": "Sliven",
    "Бургас": "Burgas", "Плевен": "Pleven", "Горна Оряховица": "Gorna Oryahovitsa", "Варна": "Varna", "Русе": "Ruse",
}


async def answer(text, db, locale="bg"):
    question = text.casefold()

    def reply(bg, en, href=None):
        response = {"answer": en if locale == "en" else bg}
        return {**response, "href": href} if href else response

    if any(word in question for word in ("qr", "код на билет", "сканира")):
        return reply(
            "В „Моите билети“ отвори билета и натисни „Покажи QR“. "
            "Покажи кода на кондуктора с увеличена яркост на екрана.",
            "Open a ticket in My tickets and select Show QR. Turn up your screen brightness and show the code to the conductor.",
            "/tickets",
        )
    if any(word in question for word in ("сигнал", "report")):
        return reply(
            "В „Сигнали“ влез в профила си, избери категория и опиши какво се е случило. "
            "След подаване ще получиш номер за проследяване.",
            "Sign in, open Reports, and choose a category before describing what happened. You will receive a tracking reference.",
            "/reports",
        )
    if any(word in question for word in ("радар", "следя", "прослед", "закъсн", "позици", "radar", "track", "delay")):
        return reply(
            "В „Радар“ можеш да разгледаш картата и да отвориш официалния радар на БДЖ за актуални позиции и закъснения.",
            "Open Radar for the map and the link to the official BDZ radar for current train positions and delays.",
            "/radar",
        )
    if any(word in question for word in ("връщ", "отказ", "return", "refund")):
        return reply("Можеш да върнеш неизползван тестов билет от „Моите билети“.",
                     "You can return an unused demo ticket under My tickets.", "/tickets")

    positions = {}
    for name, english in STATION_EN.items():
        matches = [position for label in (name, english) if (position := question.find(label.casefold())) >= 0]
        if matches:
            positions[name] = min(matches)
    stations = sorted(positions, key=positions.__getitem__)
    if len(stations) >= 2:
        a, b = stations[:2]
        start, end = STATION_EN[a], STATION_EN[b]
        day = local_day()
        journeys = search(db, a, b, day)
        href = "/timetable?" + urlencode({"a": a, "b": b, "date": day})
        if journeys:
            trip = journeys[0]
            connection = " с прекачване" if trip["transfers"] else ""
            change = " with a change" if trip["transfers"] else ""
            return reply(
                f"Следващият демо курс {a} → {b}{connection} тръгва в {trip['leave']} "
                f"и пристига в {trip['arrive']}. Билет от {trip['price2']:.2f} €.",
                f"The next demo service from {start} to {end}{change} leaves at {trip['leave']} "
                f"and arrives at {trip['arrive']}. Fares from €{trip['price2']:.2f}.", href,
            )
        return reply(
            f"Днес няма предстоящ демонстрационен курс от {a} до {b}. Можеш да избереш друга дата в разписанието.",
            f"There are no remaining demo services from {start} to {end} today. Choose another date in the timetable.", href,
        )
    if any(word in question for word in ("билет", "куп", "ticket", "buy", "fare")):
        return reply(
            "Избери курс от „Разписание“ и натисни „Избери“. След тестовото плащане ще намериш билета в „Моите билети“.",
            "Choose a service in the timetable and click Select. After the demo payment, open My tickets.", "/timetable",
        )

    if key := os.getenv("ANTHROPIC_API_KEY"):
        context = "; ".join(
            f"{line['id']}: " + " – ".join(name for name, _ in line["stops"])
            + " (" + ", ".join(line["departures"]) + ")"
            for line in lines(db, admin=True) if line["enabled"]
        )
        try:
            async with httpx.AsyncClient(timeout=8) as client:
                result = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={"x-api-key": key, "anthropic-version": "2023-06-01"},
                    json={
                        "model": os.getenv("CLAUDE_MODEL", "claude-sonnet-4-6"),
                        "max_tokens": 500,
                        "system": f"You are the Nika railway assistant. Answer briefly in "
                                  f"{'English' if locale == 'en' else 'Bulgarian'}. "
                                  "These timetables are illustrative. Fares are in euros. " + context,
                        "messages": [{"role": "user", "content": text}],
                    },
                )
                result.raise_for_status()
            return {"answer": result.json()["content"][0]["text"]}
        except (httpx.HTTPError, KeyError, IndexError, ValueError):
            pass

    return reply(
        "Мога да помогна с демо курс, покупка, QR код или проследяване. "
        "За разписание посочи начална и крайна гара, например София и Бургас.",
        "I can help with demo services, buying a ticket, QR codes and tracking. "
        "For timetables, enter departure and arrival stations such as Sofia and Burgas.",
    )
