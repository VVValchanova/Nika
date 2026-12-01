from datetime import timedelta

from fastapi import HTTPException
from sqlalchemy import tuple_

from data import seat_allocations as allocations
from data.models import SeatReservation
from services.accounts import digest
from services.clock import now

# Demo rolling stock: one fixed coach for each class, shared by all passengers.
COACHES = {1: (1, 24), 2: (2, 48)}
SEAT_TAKEN = "Избраното място вече е заето. Избери друго място."
HOLD_EXPIRED = "Задържането на мястото е изтекло или е освободено. Избери място отново."


def scope_for(user_id, token, checkout_id):
    return (digest(f"{token}:{checkout_id}"), user_id) if user_id and token and checkout_id else None


def sections(leg):
    return [(leg["course"], origin, destination) for origin, destination in zip(leg["via"], leg["via"][1:])]


def section_key(row):
    return row.course, row.origin, row.destination


def inventory(klass):
    coach, capacity = COACHES[klass]
    return [f"{coach}-{number}" for number in range(1, capacity + 1)]


def availability(db, trip, klass, scope=None):
    result = []
    timestamp = now()
    for part, leg in enumerate(trip["legs"]):
        keys = sections(leg)
        by_seat = {}
        for allocation in allocations.active(db, keys, timestamp):
            by_seat.setdefault(allocation.seat, []).append(allocation)
        options = []
        for number, seat in enumerate(inventory(klass), 1):
            rows = by_seat.get(seat, [])
            state = "free"
            details = {}
            if any(row.ticket_code for row in rows):
                state = "taken"
            elif rows:
                state = "held"
                if len(rows) == len(keys) and scope and all(
                    (row.checkout_key, row.holder_id) == scope and row.leg == part
                    and row.passenger == rows[0].passenger for row in rows
                ):
                    details = {"passenger": rows[0].passenger, "expires_at": min(row.expires_at for row in rows)}
            options.append({
                "id": seat, "coach": COACHES[klass][0], "number": number,
                "available": state == "free", "state": state, **details,
            })
        result.append({"course": leg["course"], "seats": options})
    return result


def choose(db, trip, form, scope):
    if form.leg >= len(trip["legs"]) or (form.seat and form.seat not in inventory(form.klass)):
        raise HTTPException(422, "Избери валидно място и влак.")
    allocations.lock_checkout(db, scope[0])
    allocations.lock_courses(db, scope, extra=[trip["legs"][form.leg]["course"]])
    slot = (SeatReservation.passenger == form.passenger, SeatReservation.leg == form.leg)
    if form.seat is None:
        allocations.release(db, scope, *slot)
    else:
        keys = sections(trip["legs"][form.leg])
        timestamp = now()
        existing = list(db.scalars(allocations.owned(db, scope).where(*slot)))
        if not (
            {section_key(row) for row in existing} == set(keys)
            and all(row.seat == form.seat and row.expires_at > timestamp for row in existing)
        ):
            if not allocations.claim(
                db, keys, form.seat, scope, form.passenger, form.leg, timestamp, timestamp + timedelta(minutes=5)
            ):
                raise HTTPException(409, SEAT_TAKEN)
            allocations.release(
                db, scope, *slot,
                ~tuple_(
                    SeatReservation.course, SeatReservation.origin, SeatReservation.destination, SeatReservation.seat,
                ).in_([(*key, form.seat) for key in keys]),
            )
    db.commit()
    return availability(db, trip, form.klass, scope)


def release(db, scope, keep_passengers):
    allocations.lock_checkout(db, scope[0])
    allocations.lock_courses(db, scope)
    allocations.release(db, scope, SeatReservation.passenger >= keep_passengers)
    db.commit()


def validate(db, trip, request, passenger_count, scope=None, lock=False):
    selections = request.seats
    if selections is None:
        return []
    if len(selections) != passenger_count or any(len(row) != len(trip["legs"]) for row in selections):
        raise HTTPException(422, "Избери места за всеки пътник и влак.")
    valid = set(inventory(request.klass))
    expected = {}
    for part, leg in enumerate(trip["legs"]):
        picked = [row[part] for row in selections if row[part] is not None]
        if len(picked) != len(set(picked)) or not set(picked) <= valid:
            raise HTTPException(422, "Избери различни валидни места за пътниците.")
        for passenger, row in enumerate(selections):
            if seat := row[part]:
                expected[passenger, part, seat] = set(sections(leg))
    if not expected:
        return []
    if not scope:
        raise HTTPException(409, HOLD_EXPIRED)
    query = allocations.owned(db, scope).where(
        tuple_(SeatReservation.passenger, SeatReservation.leg, SeatReservation.seat).in_(expected),
    )
    if lock:
        query = query.order_by(
            SeatReservation.course, SeatReservation.origin, SeatReservation.destination, SeatReservation.seat
        ).with_for_update()
    rows = list(db.scalars(query))
    timestamp = now()
    rows = [row for row in rows if row.expires_at > timestamp]
    actual = {}
    for row in rows:
        actual.setdefault((row.passenger, row.leg, row.seat), set()).add(section_key(row))
    if actual != expected:
        raise HTTPException(409, HOLD_EXPIRED)
    return rows


def label(selection):
    if not selection or not any(selection):
        return "Свободно"
    return " / ".join(seat.replace("-", ":") if seat else "—" for seat in selection)


def convert(rows, tickets):
    for row in rows:
        row.ticket_code = tickets[row.passenger].code
        row.checkout_key = row.holder_id = row.passenger = row.leg = row.expires_at = None
