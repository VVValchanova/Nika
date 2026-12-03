from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Header, Query, Request
from starlette.concurrency import run_in_threadpool

from presentation.dependencies import DB, Current, Token, flag
from presentation.schemas import Buy, ReleaseSeatHolds, Scan, ScanResult, SeatAvailability, SeatHold
from services import accounts, seats, stripe_payments, tickets

router = APIRouter(prefix="/api")


@router.get("/payment-mode")
def payment_mode():
    stripe_enabled = stripe_payments.configuration() is not None
    return {"demo": not stripe_payments.requested() and flag("DEMO_PAYMENTS"), "stripe": stripe_enabled}


@router.post("/payments/stripe")
def stripe_checkout(form: Buy, db: DB, user: Current, token: Token = None):
    owner = accounts.require(user)
    stripe_payments.require_configuration()
    returning = form.return_journey
    return tickets.buy(db, form, owner.id, False,
                       seats.scope_for(owner.id, token, form.checkout_id),
                       seats.scope_for(owner.id, token, returning.checkout_id) if returning else None,
                       start_payment=stripe_payments.start)


@router.get("/payments/stripe/{order_id}")
def stripe_status(order_id: UUID, db: DB, user: Current):
    return stripe_payments.status(db, str(order_id), accounts.require(user).id)


@router.post("/payments/stripe/{order_id}/{action}")
def stripe_update(order_id: UUID, action: Literal["refresh", "cancel"], db: DB, user: Current):
    return stripe_payments.status(db, str(order_id), accounts.require(user).id, action)


@router.post("/payments/stripe/webhook")
async def stripe_webhook(request: Request, db: DB, signature: Annotated[str | None, Header(alias="Stripe-Signature")] = None):
    await run_in_threadpool(stripe_payments.webhook, db, await request.body(), signature)
    return {"received": True}


@router.get("/tickets/seats")
def available_seats(form: Annotated[SeatAvailability, Query()], db: DB, user: Current, token: Token = None):
    owner = accounts.require(user)
    trip = tickets.resolve_trip(db, form)
    return seats.availability(db, trip, form.klass, seats.scope_for(owner.id, token, form.checkout_id))


@router.put("/tickets/seats/hold")
def hold(form: SeatHold, db: DB, user: Current, token: Token = None):
    owner = accounts.require(user)
    trip = tickets.resolve_trip(db, form)
    return seats.choose(db, trip, form, seats.scope_for(owner.id, token, form.checkout_id))


@router.post("/tickets/seats/release", status_code=204)
def release(form: ReleaseSeatHolds, db: DB, user: Current, token: Token = None):
    owner = accounts.require(user)
    seats.release(db, seats.scope_for(owner.id, token, form.checkout_id), form.keep_passengers)


@router.post("/tickets/quote")
def quote(form: Buy, db: DB, user: Current, token: Token = None):
    owner = accounts.require(user)
    return tickets.quote(db, form, seats.scope_for(owner.id, token, form.checkout_id),
                         seats.scope_for(owner.id, token, form.return_journey.checkout_id) if form.return_journey else None)


@router.post("/tickets")
def buy(form: Buy, db: DB, user: Current, token: Token = None):
    owner_id = user.id if user else None
    returning = form.return_journey
    result = tickets.buy(db, form, owner_id, payment_mode()["demo"],
                         seats.scope_for(owner_id, token, form.checkout_id),
                         seats.scope_for(owner_id, token, returning.checkout_id) if returning else None)
    return {"tickets": result, "demo": True} if form.passengers is not None else result[0]


@router.get("/tickets")
def own_tickets(db: DB, user: Current, owner: str | None = None):
    return tickets.personal(db, user.id if user else None, owner)


@router.delete("/tickets/{code}")
def refund(code: str, db: DB, user: Current, owner: str | None = None):
    tickets.refund(db, code, user.id if user else None, owner)
    return {"ok": True}


@router.post("/inspection/check", response_model=ScanResult)
def check(form: Scan, db: DB, user: Current):
    inspector = accounts.require(user, "conductor", "admin")
    return tickets.check(db, form.code.strip(), form.course.strip(), inspector.id)


@router.post("/inspection/use", response_model=ScanResult)
def use(form: Scan, db: DB, user: Current):
    inspector = accounts.require(user, "conductor", "admin")
    return tickets.check(db, form.code.strip(), form.course.strip(), inspector.id, confirm=True)
