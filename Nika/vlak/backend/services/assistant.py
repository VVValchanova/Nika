import os
from urllib.parse import urlencode

import httpx

from data.catalog import ST
from services.timetable import lines, local_day, search


async def answer(text, db):
    question = text.casefold()
    if any(word in question for word in ("qr", "код на билет", "сканира")):
        return {"answer": "В „Моите билети“ отвори билета и натисни „Покажи QR“. "
                "Покажи кода на кондуктора с увеличена яркост на екрана.", "href": "/tickets"}
    if "сигнал" in question:
        return {"answer": "В „Сигнали“ влез в профила си, избери категория и опиши какво се е случило. "
                "След подаване ще получиш номер за проследяване.", "href": "/reports"}
    if any(word in question for word in ("радар", "следя", "прослед", "закъсн", "позици")):
        return {"answer": "В „Радар“ можеш да разгледаш картата и да отвориш официалния "
                "радар на БДЖ за актуални позиции и закъснения.", "href": "/radar"}
    if "връщ" in question or "отказ" in question:
        return {"answer": "Можеш да върнеш неизползван тестов билет от „Моите билети“.", "href": "/tickets"}

    stations = sorted((name for name in ST if name.casefold() in question), key=lambda name: question.find(name.casefold()))
    if len(stations) >= 2:
        a, b = stations[:2]
        day = local_day()
        journeys = search(db, a, b, day)
        href = "/timetable?" + urlencode({"a": a, "b": b, "date": day})
        if journeys:
            trip = journeys[0]
            connection = " с прекачване" if trip["transfers"] else ""
            return {"answer": f"Следващият демо курс {a} → {b}{connection} тръгва в {trip['leave']} "
                    f"и пристига в {trip['arrive']}. Билет от {trip['price2']:.2f} €.", "href": href}
        return {"answer": f"Днес няма предстоящ демонстрационен курс от {a} до {b}. "
                "Можеш да избереш друга дата в разписанието.", "href": href}
    if "билет" in question or "куп" in question:
        return {"answer": "Избери курс от „Разписание“ и натисни „Избери“. "
                "След тестовото плащане ще намериш билета в „Моите билети“.", "href": "/timetable"}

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
                        "system": "Ти си помощник на Nika. Отговаряй кратко на български. "
                                  "Следните разписания са демонстрационни. Цените са в евро. " + context,
                        "messages": [{"role": "user", "content": text}],
                    },
                )
                result.raise_for_status()
            return {"answer": result.json()["content"][0]["text"]}
        except (httpx.HTTPError, KeyError, IndexError, ValueError):
            pass

    return {"answer": "Мога да помогна с демо курс, покупка, QR код или проследяване. "
            "За разписание посочи начална и крайна гара, например София и Бургас."}
