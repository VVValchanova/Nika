from fastapi import HTTPException
from sqlalchemy import select, tuple_

from data.models import SeatReservation

# Demo rolling stock: one fixed coach for each class, shared by all passengers.
COACHES = {1: (1, 24), 2: (2, 48)}
SEAT_TAKEN = "Избраното място вече е заето. Избери друго място."


def sections(leg):
    return [(leg["course"], origin, destination) for origin, destination in zip(leg["via"], leg["via"][1:])]


def inventory(klass):
    coach, capacity = COACHES[klass]
    return [f"{coach}-{number}" for number in range(1, capacity + 1)]


def availability(db, trip, klass):
    seats = inventory(klass)
    result = []
    for leg in trip["legs"]:
        taken = set(db.scalars(select(SeatReservation.seat).where(
            tuple_(SeatReservation.course, SeatReservation.origin, SeatReservation.destination).in_(sections(leg)),
            SeatReservation.seat.in_(seats),
        )))
        result.append({
            "course": leg["course"],
            "seats": [
                {"id": seat, "coach": COACHES[klass][0], "number": number, "available": seat not in taken}
                for number, seat in enumerate(seats, 1)
            ],
        })
    return result


def validate(db, trip, request, passenger_count):
    if request.seats is None:
        return
    selections = request.seats
    if len(selections) != passenger_count or any(len(row) != len(trip["legs"]) for row in selections):
        raise HTTPException(422, "Избери места за всеки пътник и влак.")
    valid = set(inventory(request.klass))
    for index, leg_seats in enumerate(availability(db, trip, request.klass)):
        picked = [row[index] for row in selections if row[index] is not None]
        if len(picked) != len(set(picked)) or not set(picked) <= valid:
            raise HTTPException(422, "Избери различни валидни места за пътниците.")
        free = {seat["id"] for seat in leg_seats["seats"] if seat["available"]}
        if not set(picked) <= free:
            raise HTTPException(409, SEAT_TAKEN)


def label(selection):
    if not selection or not any(selection):
        return "Свободно"
    return " / ".join(seat.replace("-", ":") if seat else "—" for seat in selection)


def reservations(trip, tickets, selections):
    if not selections:
        return []
    rows = [
        SeatReservation(course=course, origin=origin, destination=destination, seat=seat, ticket_code=ticket.code)
        for ticket, row in zip(tickets, selections)
        for leg, seat in zip(trip["legs"], row)
        if seat is not None
        for course, origin, destination in sections(leg)
    ]
    return sorted(rows, key=lambda row: (row.course, row.origin, row.destination, row.seat))
