from fastapi import APIRouter

from presentation.dependencies import DB, Current, flag
from presentation.schemas import Buy, Scan, ScanResult
from services import accounts, tickets

router = APIRouter(prefix="/api")


@router.get("/payment-mode")
def payment_mode():
    return {"demo": flag("DEMO_PAYMENTS")}


@router.post("/tickets/quote")
def quote(form: Buy, db: DB, user: Current):
    accounts.require(user)
    trip, price = tickets.quote(db, form)
    return {
        "trip": trip, "currency": trip["currency"], "unit_price": price / 100,
        "total": price * len(form.passengers or [""]) / 100,
    }


@router.post("/tickets")
def buy(form: Buy, db: DB, user: Current):
    result = tickets.buy(db, form, user.id if user else None, flag("DEMO_PAYMENTS"))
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
