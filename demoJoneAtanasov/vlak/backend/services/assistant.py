import os

import httpx

from services.timetable import lines, local_day, search


async def answer(text, db):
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

    from data.catalog import ST

    question = text.lower()
    stations = sorted((name for name in ST if name.lower() in question), key=lambda name: question.find(name.lower()))
    if len(stations) >= 2:
        a, b = stations[:2]
        journeys = search(db, a, b, local_day(), transfers=False)
        if journeys:
            trip = journeys[0]
            return {"answer": f"Демонстрационен влак {a} → {b} тръгва в {trip['leave']} "
                              f"и пристига в {trip['arrive']}. Билет от {trip['price2']:.2f} €."}
        return {"answer": f"Днес няма предстоящ директен демонстрационен влак от {a} до {b}."}
    if "закъсн" in question:
        return {"answer": "Вижте демонстрационните закъснения в „Радар“."}
    if "връщ" in question or "отказ" in question:
        return {"answer": "Можете да върнете неизползван тестов билет от „Моите билети“."}
    return {"answer": "Посочете начална и крайна гара. Например „Кога тръгва влак от София за Бургас?“."}
