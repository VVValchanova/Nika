from sqlalchemy import and_, delete, func, or_, select, tuple_
from sqlalchemy.dialects.postgresql import insert

from data.models import SeatReservation as Allocation


def lock_checkout(db, key):
    if key:
        db.execute(select(func.pg_advisory_xact_lock(func.hashtextextended("checkout:" + key, 0))))


def lock_courses(db, *scopes, extra=()):
    # Checkout lock precedes course locks. Sorting also orders concurrent changed routes.
    courses = set(extra)
    for scope in scopes:
        courses.update(db.scalars(owned(db, scope).with_only_columns(Allocation.course).distinct()))
    for course in sorted(courses):
        db.execute(select(func.pg_advisory_xact_lock(func.hashtextextended("course:" + course, 0))))


def active(db, sections, timestamp):
    return db.scalars(select(Allocation).where(
        tuple_(Allocation.course, Allocation.origin, Allocation.destination).in_(sections),
        or_(Allocation.ticket_code.is_not(None), Allocation.expires_at > timestamp),
    ))


def owned(db, scope):
    key, user_id = scope
    return select(Allocation).where(Allocation.checkout_key == key, Allocation.holder_id == user_id)


def release(db, scope, *conditions):
    key, user_id = scope
    db.execute(delete(Allocation).where(Allocation.checkout_key == key, Allocation.holder_id == user_id, *conditions))


def claim(db, sections, seat, scope, passenger, leg, timestamp, expires_at):
    key, user_id = scope
    fields = dict(checkout_key=key, holder_id=user_id, passenger=passenger, leg=leg, expires_at=expires_at)
    statement = insert(Allocation).values([
        dict(course=course, origin=origin, destination=destination, seat=seat, **fields)
        for course, origin, destination in sorted(sections)
    ])
    claimed = db.execute(statement.on_conflict_do_update(
        index_elements=[Allocation.course, Allocation.origin, Allocation.destination, Allocation.seat],
        set_=fields,
        where=or_(Allocation.expires_at <= timestamp, and_(
            Allocation.checkout_key == key, Allocation.holder_id == user_id,
            Allocation.passenger == passenger, Allocation.leg == leg,
        )),
    ).returning(Allocation.seat)).all()
    return len(claimed) == len(sections)
