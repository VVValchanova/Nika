from datetime import UTC, date, datetime, time, timedelta
from decimal import ROUND_HALF_UP, Decimal

from fastapi import HTTPException

from data.catalog import ST
from data.models import TrainSchedule
from data.repositories import Schedules
from services.clock import SOFIA, now


def money(minutes, klass):
    fare = Decimal(300) + Decimal("4.5") * minutes
    if klass == 1:
        fare *= Decimal("1.4")
    return int(fare.quantize(Decimal(1), rounding=ROUND_HALF_UP))


def timings(schedule, direction):
    stops = schedule.stops
    duration = stops[-1][1]
    return stops if direction == "f" else [(name, duration - mins) for name, mins in reversed(stops)]


def courses(schedules, days):
    for day in days:
        for schedule in schedules:
            for direction in ("f", "r"):
                stops = timings(schedule, direction)
                for departure in schedule.departures:
                    start = datetime.combine(day, time.fromisoformat(departure), SOFIA).astimezone(UTC)
                    yield schedule, direction, departure, start, stops


def leg(schedule, direction, departure, start, stops, a, b):
    names = [name for name, _ in stops]
    if a not in names or b not in names or names.index(a) >= names.index(b):
        return None
    first, last = names.index(a), names.index(b)
    leave = (start + timedelta(minutes=stops[first][1])).astimezone(SOFIA)
    arrive = (start + timedelta(minutes=stops[last][1])).astimezone(SOFIA)
    delay = schedule.delay
    return {
        "id": f"{schedule.id}{direction}-{departure}",
        "course": f"{start.astimezone(SOFIA).date()}/{schedule.id}{direction}-{departure}",
        "line": schedule.id, "dir": direction, "dep": departure, "from": a, "to": b,
        "leave": leave.strftime("%H:%M"), "arrive": arrive.strftime("%H:%M"),
        "departure_at": leave.isoformat(), "arrival_at": arrive.isoformat(),
        "minutes": stops[last][1] - stops[first][1], "delay": delay, "via": names[first:last + 1],
    }


def journey(legs):
    first, last = legs[0], legs[-1]
    total = datetime.fromisoformat(last["arrival_at"]) - datetime.fromisoformat(first["departure_at"])
    return {
        **first,
        "id": f"{first['course']}+{last['course']}@{first['to']}" if len(legs) > 1 else first["id"],
        "to": last["to"], "arrive": last["arrive"], "arrival_at": last["arrival_at"],
        "minutes": int(total.total_seconds() // 60), "transfers": len(legs) - 1, "legs": legs,
        "via": [*first["via"], *last["via"][1:]] if len(legs) > 1 else first["via"],
        "price2": sum(money(item["minutes"], 2) for item in legs) / 100,
        "price1": sum(money(item["minutes"], 1) for item in legs) / 100,
    }


def search(db, a, b, day, transfers=True, include_past=False):
    if a not in ST or b not in ST or a == b:
        raise HTTPException(422, "Изберете две различни гари.")
    if not 2 <= day.year <= 9998:
        raise HTTPException(422, "Изберете валидна дата за пътуване.")
    schedules = Schedules(db).all()
    upcoming = now()
    connections = list(courses(schedules, (day - timedelta(days=1), day, day + timedelta(days=1))))
    direct = []
    first_legs = []
    for train in connections:
        result = leg(*train, a, b)
        if result and eligible(result, day, upcoming, include_past):
            direct.append(journey([result]))
        if transfers and not result:
            for station, _ in train[-1]:
                if station not in (a, b):
                    first = leg(*train, a, station)
                    if first and eligible(first, day, upcoming, include_past):
                        first_legs.append(first)
    for first in first_legs:
        arrival = datetime.fromisoformat(first["arrival_at"]) + timedelta(minutes=first["delay"])
        onward = []
        for train in connections:
            second = leg(*train, first["to"], b)
            if not second or a in second["via"] or first["course"] == second["course"]:
                continue
            leave = datetime.fromisoformat(second["departure_at"]) + timedelta(minutes=second["delay"])
            if timedelta(minutes=10) <= leave - arrival <= timedelta(hours=2):
                onward.append(second)
        if onward:
            direct.append(journey([first, min(onward, key=lambda item: item["arrival_at"])]))
    return sorted(direct, key=lambda item: (item["departure_at"], item["arrival_at"]))


def eligible(item, day, upcoming, include_past):
    departure = datetime.fromisoformat(item["departure_at"])
    return departure.date() == day and (
        include_past or departure + timedelta(minutes=item["delay"]) >= upcoming
    )


def radar(db):
    local = now().astimezone(SOFIA)
    days = (local.date() - timedelta(days=1), local.date())
    results = []
    for schedule, direction, dep, start, stops in courses(Schedules(db).all(), days):
        elapsed = (local - start).total_seconds() / 60 - schedule.delay
        for (a, first), (b, last) in zip(stops, stops[1:]):
            if first <= elapsed < last:
                ratio = (elapsed - first) / (last - first)
                lat, lon = ST[a]
                dest_lat, dest_lon = ST[b]
                results.append({
                    "id": f"{schedule.id}{direction}-{dep}", "line": schedule.id, "to": stops[-1][0],
                    "lat": lat + (dest_lat - lat) * ratio, "lon": lon + (dest_lon - lon) * ratio,
                    "next": b, "eta": round(last - elapsed), "delay": schedule.delay,
                    "speed": 95 + int(elapsed * 7) % 30, "demo": True,
                })
                break
    return results


def save(db, schedule_id, values):
    stops = values["stops"]
    if any(name not in ST for name, _ in stops) or len({name for name, _ in stops}) != len(stops):
        raise HTTPException(422, "Гарите трябва да са познати и да се срещат само веднъж.")
    offsets = [offset for _, offset in stops]
    if offsets[0] != 0 or offsets != sorted(set(offsets)) or offsets[-1] > 720:
        raise HTTPException(422, "Минутите започват от 0 и нарастват до най-много 720.")
    values["departures"] = sorted(set(values["departures"]))
    db.merge(TrainSchedule(id=schedule_id, **values))
    db.commit()


def local_day() -> date:
    return now().astimezone(SOFIA).date()


def lines(db, admin=False):
    schedules = Schedules(db).all(enabled_only=not admin)
    if admin:
        return [{"id": item.id, "stops": item.stops, "departures": item.departures,
                 "delay": item.delay, "enabled": item.enabled} for item in schedules]
    return [{"id": item.id, "stops": [name for name, _ in item.stops]} for item in schedules]
