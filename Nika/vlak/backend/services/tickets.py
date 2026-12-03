import json
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from secrets import token_urlsafe
from types import SimpleNamespace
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


def directions(db, request, scope, return_scope):
    returning = request.return_journey
    if returning and (request.passengers is None or (scope and scope == return_scope)):
        raise HTTPException(422, "Избери пътници и отделни места за всяка посока.")
    trip = resolve_trip(db, request)
    result = [(trip, request, scope)]
    if returning:
        choice = SimpleNamespace(
            a=request.b, b=request.a, date=returning.date, trip_id=returning.trip_id,
            klass=request.klass, seats=returning.seats,
        )
        back = resolve_trip(db, choice)
        last, first = trip["legs"][-1], back["legs"][0]
        arrival = datetime.fromisoformat(last["arrival_at"]) + timedelta(minutes=last["delay"])
        departure = datetime.fromisoformat(first["departure_at"]) + timedelta(minutes=first["delay"])
        if departure < arrival:
            raise HTTPException(422, "Влакът за връщане трябва да тръгва след пристигането на отиване.")
        result.append((back, choice, return_scope))
    return result


def quote(db, request, scope=None, return_scope=None):
    count = len(request.passengers or [request.name])
    result = []
    for trip, choice, owner in directions(db, request, scope, return_scope):
        seats.validate(db, trip, choice, count, owner)
        result.append((trip, fare_for_journey(trip["legs"], choice.klass)))
    trip, _ = result[0]
    price = sum(fare for _, fare in result)
    payload = {"trip": trip, "currency": trip["currency"], "unit_price": price / 100, "total": price * count / 100}
    if len(result) == 2:
        payload["return_trip"] = result[1][0]
    return payload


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


def buy(db, request, owner_id, demo_enabled, scope=None, return_scope=None, start_payment=None):
    if not demo_enabled and not start_payment:
        raise HTTPException(503, "Няма конфигуриран доставчик на плащания.")
    if start_payment and (owner_id is None or request.request_id is None or request.passengers is None):
        raise HTTPException(422, "Плащането през Stripe изисква акаунт и валидна поръчка.")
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
         *([str(request.checkout_id)] if request.checkout_id else []),
         *([request.return_journey.model_dump(mode="json")] if request.return_journey else [])],
        ensure_ascii=False,
    ))

    def purchase_result(order):
        if start_payment:
            return {"order_id": order.id, "checkout_url": order.stripe_checkout_url, "status": order.status}
        return [present(ticket, order) for ticket in sales.order_tickets(order.id)]

    def existing():
        order = sales.order_for_request(owner_id, request_id) if request_id else None
        if order and (order.request_hash != request_hash or bool(order.stripe_session_id) != bool(start_payment)):
            raise HTTPException(409, "Тази заявка вече е използвана за друга покупка.")
        return purchase_result(order) if order else None

    if start_payment:
        seat_allocations.lock_checkout(db, f"payment:{owner_id}:{request_id}")
    scopes = sorted({item for item in (scope, return_scope) if item})
    for key, _ in scopes:
        seat_allocations.lock_checkout(db, key)
    if previous := existing():
        return previous
    journeys = directions(db, request, scope, return_scope)
    seat_allocations.lock_courses(db, *scopes)
    priced = [
        (trip, choice, fare_for_journey(trip["legs"], choice.klass),
         seats.validate(db, trip, choice, len(names), owner, lock=True))
        for trip, choice, owner in journeys
    ]
    order = Order(
        id=str(uuid4()), owner_id=owner_id, guest_digest=claim, request_id=request_id,
        request_hash=request_hash, amount=sum(price for _, _, price, _ in priced) * len(names),
        currency=EUR, status="pending" if start_payment else "paid", paid_at=now(),
    )
    try:
        db.add(order)
        db.flush()
        tickets = []
        for trip, choice, price, holds in priced:
            first, last = trip["legs"][0], trip["legs"][-1]
            issued = [Ticket(
                code=token_urlsafe(24), order_id=order.id, name=name, journey=trip,
                travel_date=choice.date, klass=choice.klass, seat=seats.label(selection), price=price,
                status="pending" if start_payment else "valid", valid_from=window(first)[0], valid_until=window(last)[1],
            ) for name, selection in zip(names, choice.seats or [None] * len(names))]
            db.add_all(issued)
            db.flush()
            seats.convert(holds, issued)
            tickets.extend(issued)
        db.flush()
        for owner in scopes:
            seat_allocations.release(db, owner)
        if start_payment:
            order.stripe_session_id, order.stripe_checkout_url = start_payment(order, tickets)
        db.commit()
    except IntegrityError:
        db.rollback()
        if previous := existing():
            return previous
        raise
    return purchase_result(order)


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
    if order.stripe_session_id:
        raise HTTPException(409, "За възстановяване на плащане през Stripe се свържи с поддръжката.")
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
    if previous_use := db.get(TicketUse, (code, course)):
        return {"valid": False, "already_used": True, "reason": "Вече използван.", "used_at": previous_use.used_at}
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
            return {"valid": False, "already_used": True, "reason": "Вече използван."}
        result["used_at"] = timestamp
    return result
