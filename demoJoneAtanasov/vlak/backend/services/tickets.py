import json
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from secrets import token_urlsafe
from uuid import UUID, uuid4

from fastapi import HTTPException
from sqlalchemy import delete
from sqlalchemy.exc import IntegrityError

from data import seat_allocations
from data.models import Order, SeatReservation, Ticket, TicketUse
from data.repositories import Sales
from services import seats
from services.accounts import digest
from services.clock import now
from services.fares import BGN, EUR, fare_for_journey, lev_minor_to_euro_minor
from services.timetable import search


def guest_claim(owner):
    if not owner:
        return None
    try:
        claim = UUID(owner)
        if claim.version == 4:
            return digest(str(claim))
    except ValueError:
        pass
    raise HTTPException(422, "Невалиден ключ за гост.")


def resolve_trip(db, request):
    trip = next((
        item for item in search(db, request.a, request.b, request.date)
        if item["id"] == request.trip_id
    ), None)
    if not trip:
        raise HTTPException(400, "Този курс вече не е наличен. Потърсете отново.")
    return trip


def quote(db, request, scope=None):
    trip = resolve_trip(db, request)
    seats.validate(db, trip, request, len(request.passengers or [request.name]), scope)
    price = fare_for_journey(trip["legs"], request.klass)
    return trip, price


def present(ticket, order):
    trip = ticket.journey
    price = ticket.price
    if order.currency == BGN:
        trip = {
            **trip,
            "price1": lev_minor_to_euro_minor(Decimal(str(trip["price1"])) * 100) / 100,
            "price2": lev_minor_to_euro_minor(Decimal(str(trip["price2"])) * 100) / 100,
        }
        price = lev_minor_to_euro_minor(price)
    return {
        **trip, "code": ticket.code, "name": ticket.name, "date": ticket.travel_date,
        "klass": ticket.klass, "seat": ticket.seat, "price": price / 100, "currency": EUR,
        "status": ticket.status, "a": trip["from"], "b": trip["to"], "order_id": order.id,
        "valid_from": ticket.valid_from.astimezone(UTC), "valid_until": ticket.valid_until.astimezone(UTC),
    }


def window(item):
    delay = timedelta(minutes=item["delay"])
    return (
        datetime.fromisoformat(item["departure_at"]) + delay - timedelta(minutes=30),
        datetime.fromisoformat(item["arrival_at"]) + delay + timedelta(hours=2),
    )


def buy(db, request, owner_id, demo_enabled, scope=None):
    if not demo_enabled:
        raise HTTPException(503, "Няма конфигуриран доставчик на плащания.")
    claim = guest_claim(request.owner) if owner_id is None else None
    if owner_id is None and not claim:
        raise HTTPException(401, "Влезте в акаунта си.")
    if request.passengers is not None and request.name is not None:
        raise HTTPException(422, "Използвайте един формат за пътниците.")
    names = [name.strip() for name in (request.passengers or [request.name or ""])]
    if not all(names):
        raise HTTPException(422, "Въведете име за всеки пътник.")
    sales = Sales(db)
    request_id = str(request.request_id) if request.request_id and owner_id is not None else None
    request_hash = digest(json.dumps(
        [request.trip_id, request.a, request.b, str(request.date), request.klass, names,
         *([request.seats] if request.seats is not None else []),
         *([str(request.checkout_id)] if request.checkout_id else [])],
        ensure_ascii=False,
    ))

    def existing():
        order = sales.order_for_request(owner_id, request_id) if request_id else None
        if order and order.request_hash != request_hash:
            raise HTTPException(409, "Тази заявка вече е използвана за друга покупка.")
        return [present(ticket, order) for ticket in sales.order_tickets(order.id)] if order else None

    seat_allocations.lock_checkout(db, scope[0] if scope else None)
    if previous := existing():
        return previous
    trip = resolve_trip(db, request)
    price = fare_for_journey(trip["legs"], request.klass)
    if scope:
        seat_allocations.lock_courses(db, scope)
    holds = seats.validate(db, trip, request, len(names), scope, lock=True)
    order = Order(
        id=str(uuid4()), owner_id=owner_id, guest_digest=claim, request_id=request_id,
        request_hash=request_hash, amount=price * len(names), currency=EUR, status="paid", paid_at=now(),
    )
    first, last = trip["legs"][0], trip["legs"][-1]
    try:
        db.add(order)
        db.flush()
        tickets = [Ticket(
            code=token_urlsafe(24), order_id=order.id, name=name, journey=trip,
            travel_date=request.date, klass=request.klass, seat=seats.label(selection), price=price,
            status="valid", valid_from=window(first)[0], valid_until=window(last)[1],
        ) for name, selection in zip(names, request.seats or [None] * len(names))]
        db.add_all(tickets)
        db.flush()
        seats.convert(holds, tickets)
        db.flush()
        if scope:
            seat_allocations.release(db, scope)
        db.commit()
    except IntegrityError:
        db.rollback()
        if previous := existing():
            return previous
        raise
    return [present(ticket, order) for ticket in sorted(tickets, key=lambda ticket: ticket.code)]


def personal(db, owner_id, guest):
    claim = guest_claim(guest) if guest else None
    if owner_id is None and claim is None:
        raise HTTPException(401, "Влезте в акаунта си.")
    return [present(ticket, order) for ticket, order in Sales(db).for_owner(owner_id, claim)]


def refund(db, code, owner_id, guest):
    item = Sales(db).get(code, lock=True)
    if not item:
        raise HTTPException(404, "Билетът не съществува.")
    ticket, order = item
    owner_matches = owner_id is not None and owner_id == order.owner_id
    guest_matches = guest and guest_claim(guest) == order.guest_digest
    if not owner_matches and not guest_matches:
        raise HTTPException(404, "Билетът не съществува.")
    if ticket.status != "valid" or Sales(db).uses(code):
        raise HTTPException(409, "Билетът вече е използван или върнат.")
    if ticket.seat != "Свободно":
        seat_allocations.lock_courses(db, extra=[leg["course"] for leg in ticket.journey["legs"]])
    db.execute(delete(SeatReservation).where(SeatReservation.ticket_code == code))
    ticket.status = "refunded"
    db.commit()


def check(db, code, course, inspector_id, confirm=False):
    sales = Sales(db)
    item = sales.get(code, lock=confirm)
    if not item:
        return {"valid": False, "reason": "Билетът не съществува."}
    ticket, order = item
    if order.status != "paid" or ticket.status == "refunded":
        return {"valid": False, "reason": "Билетът не е активен."}
    leg = next((part for part in ticket.journey["legs"] if part["course"] == course), None)
    if not leg:
        return {"valid": False, "reason": "За друг влак."}
    if db.get(TicketUse, (code, course)):
        return {"valid": False, "reason": "Вече използван."}
    timestamp = now()
    earliest, latest = window(leg)
    if timestamp < earliest:
        return {"valid": False, "reason": "Билетът още не е валиден."}
    if timestamp > latest:
        return {"valid": False, "reason": "Изтекъл."}
    result = {"valid": True, "confirmed": confirm, "route": f"{leg['from']} → {leg['to']}"}
    if confirm:
        try:
            db.add(TicketUse(ticket_code=code, course=course, inspector_id=inspector_id, used_at=timestamp))
            already_used = len(sales.uses(code))
            if already_used == len(ticket.journey["legs"]):
                ticket.status = "used"
            db.commit()
        except IntegrityError:
            db.rollback()
            return {"valid": False, "reason": "Вече използван."}
        result["used_at"] = timestamp
    return result
