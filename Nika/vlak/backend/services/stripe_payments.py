import os
from datetime import datetime, timedelta
from urllib.parse import urlsplit

import stripe
from fastapi import HTTPException

from data import seat_allocations
from data.repositories import Sales
from services.clock import now


def requested():
    return any(os.getenv(name, "").strip() for name in ("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"))


def configuration():
    key = os.getenv("STRIPE_SECRET_KEY", "").strip()
    secret = os.getenv("STRIPE_WEBHOOK_SECRET", "").strip()
    origin = os.getenv("PUBLIC_APP_URL", "").strip().rstrip("/")
    try:
        url = urlsplit(origin)
        if (key.startswith(("sk_test_", "sk_live_")) and secret.startswith("whsec_")
                and url.hostname and not (url.username or url.password or url.path or url.query or url.fragment)
                and (url.scheme == "https" or (url.scheme == "http" and key.startswith("sk_test_")))):
            return key, secret, origin
    except ValueError:
        pass
    return None


def require_configuration():
    settings = configuration()
    if not settings:
        raise HTTPException(503, "Stripe плащането е недостъпно.")
    return settings


def sessions(key):
    return stripe.StripeClient(key, http_client=stripe.RequestsClient(timeout=7)).v1.checkout.sessions


def start(order, tickets):
    key, _, origin = require_configuration()
    expires = now() + timedelta(minutes=31)
    if order.amount <= 0:
        raise HTTPException(422, "Поръчката няма сума за плащане.")
    for ticket in tickets:
        first = ticket.journey["legs"][0]
        departure = datetime.fromisoformat(first["departure_at"]) + timedelta(minutes=first["delay"])
        if departure <= expires:
            raise HTTPException(409, "За плащане с карта избери курс, който тръгва след поне 32 минути.")
    address = f"{origin}/payment-status?order={order.id}"
    try:
        checkout = sessions(key).create({
            "mode": "payment",
            "payment_method_types": ["card"],
            "locale": "bg",
            "client_reference_id": order.id,
            "expires_at": int(expires.timestamp()),
            "success_url": address,
            "cancel_url": address + "&cancelled=1",
            "line_items": [{
                "price_data": {"currency": order.currency.lower(), "unit_amount": order.amount,
                               "product_data": {"name": "Nika · железопътни билети"}},
                "quantity": 1,
            }],
        }, options={"idempotency_key": f"nika-order-{order.id}"})
    except stripe.StripeError as exc:
        raise HTTPException(502, "Stripe не успя да отвори плащането. Опитай отново.") from exc
    if not checkout.url or urlsplit(checkout.url).netloc != "checkout.stripe.com" or not checkout.url.startswith("https://"):
        raise HTTPException(502, "Stripe не върна адрес за плащане.")
    return checkout.id, checkout.url


def apply_checkout(db, checkout):
    sales = Sales(db)
    order_id = checkout.get("client_reference_id")
    if not order_id:
        return
    order = sales.stripe_order(order_id, lock=True)
    if not order or order.stripe_session_id != checkout.get("id") or order.status != "pending":
        return
    if checkout.get("mode") != "payment" or checkout.get("currency") != order.currency.lower():
        raise HTTPException(400, "Несъответствие в Stripe плащането.")
    if checkout.get("amount_total") != order.amount:
        raise HTTPException(400, "Несъответствие в сумата на Stripe плащането.")

    if checkout.get("status") == "complete" and checkout.get("payment_status") == "paid":
        order.status = "paid"
        order.paid_at = now()
        for ticket in sales.order_tickets(order.id):
            ticket.status = "valid"
    elif checkout.get("status") == "expired" and checkout.get("payment_status") == "unpaid":
        order.status = "expired"
        tickets = sales.order_tickets(order.id)
        seat_allocations.lock_courses(db, extra={
            leg["course"] for ticket in tickets for leg in ticket.journey["legs"]
        })
        for ticket in tickets:
            db.delete(ticket)
    else:
        return
    db.commit()


def webhook(db, payload, signature):
    _, secret, _ = require_configuration()
    try:
        event = stripe.Webhook.construct_event(payload, signature or "", secret)
    except (ValueError, stripe.SignatureVerificationError) as exc:
        raise HTTPException(400, "Невалиден Stripe webhook.") from exc
    if event.type in {"checkout.session.completed", "checkout.session.expired"}:
        apply_checkout(db, event.data.object.to_dict())


def status(db, order_id, owner_id, action=None):
    sales = Sales(db)
    order = sales.stripe_order(order_id)
    if not order or order.owner_id != owner_id:
        raise HTTPException(404, "Поръчката не е намерена.")
    if action and order.status == "pending":
        key, _, _ = require_configuration()
        checkout_sessions = sessions(key)
        try:
            checkout = checkout_sessions.retrieve(order.stripe_session_id)
            if action == "cancel" and checkout.status == "open":
                try:
                    checkout = checkout_sessions.expire(order.stripe_session_id)
                except stripe.InvalidRequestError:
                    checkout = checkout_sessions.retrieve(order.stripe_session_id)
                    if checkout.status == "open":
                        raise
        except stripe.StripeError as exc:
            raise HTTPException(502, "Статусът в Stripe временно е недостъпен.") from exc
        apply_checkout(db, checkout.to_dict())
    return {
        "status": order.status,
        "checkout_url": order.stripe_checkout_url if order.status == "pending" else None,
    }
