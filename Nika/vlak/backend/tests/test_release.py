import hashlib
import hmac
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from threading import Barrier
from time import time
from types import SimpleNamespace
from uuid import uuid4

import pytest
import stripe
from fastapi.testclient import TestClient
from sqlalchemy import select

from data.database import SessionLocal
from data.models import Order, SeatReservation, Ticket, TicketUse
from main import app
from services import seats, stripe_payments, tickets, timetable
from services.accounts import create_user

CLOCK = datetime(2031, 1, 5, 6, 0, tzinfo=UTC)


def test_stations_expose_railway_coordinates():
    stations = {item["name"]: (item["lat"], item["lon"]) for item in TestClient(app).get("/api/stations").json()}
    assert len(stations) == 9
    assert stations["София"] == (42.712115, 23.321046)
    assert stations["Горна Оряховица"] == (43.13982, 25.68194)
    assert all(41.2 < lat < 44.3 and 22.1 < lon < 28.8 for lat, lon in stations.values())


@pytest.fixture
def clients(monkeypatch):
    monkeypatch.setenv("DEMO_PAYMENTS", "true")
    monkeypatch.setenv("SECURE_COOKIES", "false")
    monkeypatch.setattr(timetable, "now", lambda: CLOCK)
    monkeypatch.setattr(tickets, "now", lambda: CLOCK)
    passenger, conductor, admin, stranger = (TestClient(app) for _ in range(4))
    password = str(uuid4())
    for role, client in (("passenger", passenger), ("conductor", conductor), ("admin", admin)):
        email = f"{uuid4()}@example.com"
        form = {"email": email, "password": password, "name": role}
        if role == "passenger":
            assert client.post("/api/auth/register", json=form).status_code == 201
            assert client.post("/api/auth/register", json=form).status_code == 409
        else:
            with SessionLocal() as db:
                create_user(db, role, email, password, role)
        assert client.post("/api/auth/login", json={**form, "password": "wrong"}).status_code == 401
        response = client.post("/api/auth/login", json=form)
        assert response.status_code == 200 and "HttpOnly" in response.headers["set-cookie"]
        assert client.get("/api/auth/me").json()["role"] == role
    return passenger, conductor, admin, stranger


def purchase(client, count=1):
    day = CLOCK.date().isoformat()
    params = {"a": "София", "b": "Пловдив", "date": day}
    trips = client.get("/api/trips", params=params).json()
    chosen = next(trip for trip in trips if trip["id"] == "L1f-08:10")
    assert (chosen["currency"], chosen["price2"], chosen["price1"]) == ("EUR", 4.29, 6.01)
    form = {**params, "trip_id": chosen["id"], "klass": 2, "passengers": ["Пътник"] * count,
            "request_id": str(uuid4())}
    quoted = client.post("/api/tickets/quote", json=form).json()
    assert (quoted["currency"], quoted["unit_price"]) == ("EUR", chosen["price2"])
    assert quoted["total"] == round(quoted["unit_price"] * count, 2)
    response = client.post("/api/tickets", json=form)
    assert response.status_code == 200, response.text
    result = response.json()["tickets"]
    assert len(result) == count
    assert all((ticket["currency"], ticket["price"]) == ("EUR", chosen["price2"]) for ticket in result)
    with SessionLocal() as db:
        order = db.get(Order, result[0]["order_id"])
        assert (order.currency, order.amount) == ("EUR", 429 * count)
        assert db.get(Ticket, result[0]["code"]).price == 429
    assert client.post("/api/tickets", json=form).json()["tickets"] == result
    assert client.post("/api/tickets", json={**form, "klass": 1}).status_code == 409
    return result[0], {"code": result[0]["code"], "course": chosen["course"]}


def test_purchase_sessions_ownership_and_ticket_states(clients, monkeypatch):
    passenger, conductor, _, stranger = clients
    ticket, form = purchase(passenger, 2)
    assert len(ticket["code"]) >= 24 and ticket["status"] == "valid"
    assert len(passenger.get("/api/tickets").json()) == 2
    assert stranger.get("/api/tickets").status_code == 401
    assert stranger.delete(f'/api/tickets/{form["code"]}').status_code == 404
    assert passenger.post("/api/inspection/check", json=form).status_code == 403
    def check(data):
        return conductor.post("/api/inspection/check", json=data).json()

    assert check(form)["valid"]
    assert check({**form, "code": "missing"})["reason"] == "Билетът не съществува."
    assert check({**form, "course": "wrong"})["reason"] == "За друг влак."
    monkeypatch.setattr(tickets, "now", lambda: CLOCK + timedelta(hours=6))
    assert check(form)["reason"] == "Изтекъл."
    monkeypatch.setattr(tickets, "now", lambda: CLOCK)
    confirmed = conductor.post("/api/inspection/use", json=form).json()
    assert confirmed["confirmed"]
    used = check(form)
    assert not used["valid"] and used["already_used"] and used["reason"] == "Вече използван."
    assert used["used_at"] == confirmed["used_at"]
    assert passenger.post("/api/auth/logout").status_code == 204
    assert passenger.get("/api/auth/me").status_code == 401


def test_legacy_lev_ticket_displays_euros_without_changing_the_purchase(clients):
    passenger, conductor, _, _ = clients
    ticket, form = purchase(passenger)
    with SessionLocal() as db:
        order = db.get(Order, ticket["order_id"])
        saved = db.get(Ticket, ticket["code"])
        old_journey = {key: value for key, value in saved.journey.items() if key != "currency"}
        old_journey.update(price1=11.76, price2=8.40)
        order.currency = "BGN"
        order.amount = saved.price = 840
        saved.journey = old_journey
        db.commit()

    displayed = passenger.get("/api/tickets").json()[0]
    assert (displayed["currency"], displayed["price"], displayed["price1"], displayed["price2"]) == (
        "EUR", 4.29, 6.01, 4.29,
    )
    assert conductor.post("/api/inspection/check", json=form).json()["valid"]
    with SessionLocal() as db:
        order = db.get(Order, ticket["order_id"])
        saved = db.get(Ticket, ticket["code"])
        assert (order.currency, order.amount, saved.price, saved.journey) == ("BGN", 840, 840, old_journey)


def test_concurrent_confirmation(clients):
    passenger, conductor, admin, _ = clients
    _, form = purchase(passenger)
    ready = Barrier(2)

    def confirm(client):
        ready.wait(timeout=10)
        return client.post("/api/inspection/use", json=form).json()

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(confirm, (conductor, admin)))
    assert sum(item["valid"] for item in results) == 1
    assert "Вече използван." in [item["reason"] for item in results]
    with SessionLocal() as db:
        rows = db.scalars(select(TicketUse).where(TicketUse.ticket_code == form["code"])).all()
        assert len(rows) == 1 and rows[0].inspector_id and rows[0].used_at


def test_timetable_with_transfer_and_legacy_contract(clients):
    passenger, _, _, _ = clients
    params = {"a": "Пловдив", "b": "Варна", "date": "2031-01-06"}
    response = passenger.get("/api/trips", params=params)
    assert response.status_code == 200
    assert response.json() and all(trip["transfers"] == 1 for trip in response.json())
    legacy = passenger.get("/api/trips", params={"a": "София", "b": "Бургас"}).json()
    assert legacy[0]["id"] == "L1f-05:10"
    assistant = passenger.post("/api/assistant", json={"text": "Кога има влак от София до Бургас?"})
    assert "Бургас" in assistant.json()["answer"]
    assert "€" in assistant.json()["answer"]


def test_reports_and_admin_edits(clients):
    passenger, _, admin, _ = clients
    created = passenger.post("/api/reports", json={
        "category": "Гара", "description": "Описание на проблема с таблото", "station": "София",
    }).json()
    reference = created["reference"]
    path = f"/api/admin/reports/{reference}"
    assert passenger.patch(path, json={"status": "resolved"}).status_code == 403
    assert admin.patch(path, json={"status": "resolved"}).status_code == 200
    assert passenger.get("/api/reports").json()[0]["status"] == "resolved"
    article = {
        "title": "Ново съобщение", "category": "Тест", "summary": "Кратко съобщение",
        "body": "Съдържание", "published": "2026-01-05",
    }
    slug = str(uuid4())
    assert admin.put(f"/api/admin/news/{slug}", json=article).status_code == 200
    assert passenger.get(f"/api/news/{slug}").json()["title"] == article["title"]
    line = admin.get("/api/admin/schedules").json()[0]
    assert admin.put("/api/admin/schedules/" + line["id"], json=line).status_code == 200


def test_payment_must_be_enabled(clients, monkeypatch):
    passenger, _, _, _ = clients
    monkeypatch.setenv("DEMO_PAYMENTS", "false")
    response = passenger.post("/api/tickets", json={
        "a": "София", "b": "Пловдив", "date": "2031-01-05", "trip_id": "L1f-08:10",
        "passengers": ["Пътник"],
    })
    assert response.status_code == 503


SEAT_ROUTE = {"a": "София", "b": "Пловдив", "date": CLOCK.date().isoformat(), "trip_id": "L1f-08:10", "klass": 2}


def seat_view(client, route, seat_id="2-18"):
    response = client.get("/api/tickets/seats", params=route)
    assert response.status_code == 200
    return next(seat for seat in response.json()[0]["seats"] if seat["id"] == seat_id)


def change_seat(client, checkout, seat="2-18", passenger=0):
    return client.put("/api/tickets/seats/hold", json={**checkout, "passenger": passenger, "leg": 0, "seat": seat})


def test_concurrent_holds_same_account_are_isolated_and_purchase_is_atomic(clients):
    _, _, _, laptop = clients
    phone = TestClient(app)
    credentials = {"email": f"{uuid4()}@example.com", "password": str(uuid4()), "name": "Пътник"}
    assert laptop.post("/api/auth/register", json=credentials).status_code == 201
    for device in (laptop, phone):
        assert device.post("/api/auth/login", json=credentials).status_code == 200
    devices = [laptop, phone]
    checkouts = [{**SEAT_ROUTE, "checkout_id": str(uuid4())} for _ in devices]
    concurrent = Barrier(2)

    def try_hold(index):
        concurrent.wait(timeout=10)
        return change_seat(devices[index], checkouts[index])

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(try_hold, range(2)))
    assert sorted(result.status_code for result in results) == [200, 409]
    winner = next(index for index, result in enumerate(results) if result.status_code == 200)
    owner, other = devices[winner], devices[1 - winner]
    checkout, stranger_checkout = checkouts[winner], checkouts[1 - winner]
    assert results[1 - winner].json()["detail"] == seats.SEAT_TAKEN
    owned = seat_view(owner, checkout)
    assert owned["passenger"] == 0
    assert change_seat(owner, checkout).status_code == 200
    assert seat_view(owner, checkout)["expires_at"] == owned["expires_at"]

    for device, foreign in ((other, checkout), (owner, stranger_checkout)):
        held = seat_view(device, foreign)
        assert not held["available"] and held["state"] == "held" and "passenger" not in held
        assert device.post("/api/tickets", json={**foreign, "passengers": ["Пътник"], "seats": [["2-18"]]}).status_code == 409
    assert other.post("/api/tickets/seats/release", json={"checkout_id": checkout["checkout_id"]}).status_code == 204
    assert seat_view(owner, checkout)["passenger"] == 0

    onward = {**stranger_checkout, "a": "Пловдив", "b": "Стара Загора"}
    assert change_seat(other, onward).status_code == 200
    future = {**stranger_checkout, "date": "2031-01-06", "checkout_id": str(uuid4())}
    assert change_seat(other, future).status_code == 200
    assert seat_view(other, future)["passenger"] == 0

    def buy(device, route):
        form = {**route, "passengers": ["Пътник"], "seats": [["2-18"]], "request_id": str(uuid4())}
        assert device.post("/api/tickets/quote", json=form).status_code == 200
        response = device.post("/api/tickets", json=form)
        assert response.status_code == 200
        ticket = response.json()["tickets"][0]
        assert device.post("/api/tickets", json=form).json()["tickets"][0]["code"] == ticket["code"]
        assert ticket["seat"] == "2:18"
        return ticket

    ticket, onward_ticket = buy(owner, checkout), buy(other, onward)
    with SessionLocal() as db:
        records = db.scalars(select(SeatReservation).where(
            SeatReservation.course == "2031-01-05/L1f-08:10",
            SeatReservation.origin == "София", SeatReservation.destination == "Пловдив",
            SeatReservation.seat == "2-18",
        )).all()
        assert len(records) == 1 and records[0].ticket_code == ticket["code"] and records[0].checkout_key is None
    assert seat_view(other, stranger_checkout)["state"] == "taken"
    for device, purchased in ((owner, ticket), (other, onward_ticket)):
        assert device.delete(f'/api/tickets/{purchased["code"]}').status_code == 200
    assert seat_view(other, stranger_checkout)["available"]
    assert other.post("/api/tickets/seats/release", json={"checkout_id": future["checkout_id"]}).status_code == 204


def test_hold_replacement_cancellation_and_expiry(clients, monkeypatch):
    passenger, _, other, _ = clients
    timestamp = CLOCK
    monkeypatch.setattr(seats, "now", lambda: timestamp)
    checkout, other_checkout = ({**SEAT_ROUTE, "checkout_id": str(uuid4())} for _ in range(2))
    assert change_seat(passenger, checkout, "2-20").status_code == 200
    assert change_seat(passenger, checkout, "2-21", passenger=1).status_code == 200
    assert change_seat(other, other_checkout, "2-22").status_code == 200
    assert change_seat(passenger, checkout, "2-22").status_code == 409
    assert seat_view(passenger, checkout, "2-20")["passenger"] == 0
    assert change_seat(passenger, checkout, "2-23").status_code == 200
    assert seat_view(other, other_checkout, "2-20")["available"]
    assert passenger.post("/api/tickets/seats/release", json={
        "checkout_id": checkout["checkout_id"], "keep_passengers": 1,
    }).status_code == 204
    assert seat_view(other, other_checkout, "2-21")["available"]
    assert change_seat(other, other_checkout, None).status_code == 200
    assert seat_view(passenger, checkout, "2-22")["available"]

    form = {**checkout, "passengers": ["Пътник"], "seats": [["2-23"]]}
    assert passenger.post("/api/tickets/quote", json=form).status_code == 200
    timestamp += timedelta(minutes=5)
    assert seat_view(other, other_checkout, "2-23")["available"]
    response = passenger.post("/api/tickets", json=form)
    assert response.status_code == 409 and response.json()["detail"] == seats.HOLD_EXPIRED
    assert change_seat(other, other_checkout, "2-23").status_code == 200
    assert change_seat(other, other_checkout, None).status_code == 200


def test_first_class_seats_for_two_passengers_on_a_transfer(clients):
    passenger, _, other, _ = clients
    route = {"a": "Пловдив", "b": "Варна", "date": "2031-01-06"}
    trip = passenger.get("/api/trips", params=route).json()[0]
    checkout = {**route, "trip_id": trip["id"], "klass": 1, "checkout_id": str(uuid4())}
    selections = [["1-1", "1-2"], ["1-2", "1-1"]]
    for index, row in enumerate(selections):
        for leg, seat in enumerate(row):
            hold = {**checkout, "passenger": index, "leg": leg, "seat": seat}
            assert passenger.put("/api/tickets/seats/hold", json=hold).status_code == 200
    assert seat_view(other, checkout, "1-1")["state"] == "held"
    response = passenger.post("/api/tickets", json={**checkout, "passengers": ["A", "B"], "seats": selections})
    assert response.status_code == 200
    purchased = response.json()["tickets"]
    assert {item["name"]: item["seat"] for item in purchased} == {"A": "1:1 / 1:2", "B": "1:2 / 1:1"}
    for item in purchased:
        assert passenger.delete(f'/api/tickets/{item["code"]}').status_code == 200


def test_round_trip_validates_both_holds_before_issuing_either_ticket(clients):
    passenger, conductor, _, _ = clients
    reverse = {"a": "Пловдив", "b": "София", "klass": 2, "trip_id": "L1r-08:10"}
    outbound = {**SEAT_ROUTE, "checkout_id": str(uuid4())}
    returning = {**reverse, "date": "2031-01-06", "checkout_id": str(uuid4())}
    form = {**outbound, "passengers": ["Пътник"], "seats": [["2-38"]], "request_id": str(uuid4()),
            "return_journey": {**returning, "seats": [["2-39"]]}}
    assert change_seat(passenger, outbound, "2-38").status_code == 200
    assert passenger.post("/api/tickets", json=form).status_code == 409
    assert passenger.get("/api/tickets").json() == []
    assert seat_view(passenger, outbound, "2-38")["passenger"] == 0

    assert change_seat(passenger, returning, "2-39").status_code == 200
    quoted = passenger.post("/api/tickets/quote", json=form)
    assert quoted.status_code == 200
    assert quoted.json()["total"] == 8.58
    assert quoted.json()["return_trip"]["from"] == "Пловдив"
    response = passenger.post("/api/tickets", json=form)
    assert response.status_code == 200
    there, back = sorted(response.json()["tickets"], key=lambda item: item["date"])
    assert there["order_id"] == back["order_id"]
    assert (there["from"], there["to"], there["seat"]) == ("София", "Пловдив", "2:38")
    assert (back["from"], back["to"], back["seat"]) == ("Пловдив", "София", "2:39")
    assert back["code"] != there["code"]
    assert passenger.post("/api/tickets", json=form).json() == response.json()
    inspection = conductor.post("/api/inspection/check", json={"code": there["code"], "course": back["course"]})
    assert inspection.json()["reason"] == "За друг влак."
    assert passenger.delete(f'/api/tickets/{there["code"]}').status_code == 200
    assert seat_view(passenger, returning, "2-39")["state"] == "taken"
    assert passenger.delete(f'/api/tickets/{back["code"]}').status_code == 200


def test_round_trip_rejects_return_before_arrival(clients):
    passenger, _, _, _ = clients
    form = {**SEAT_ROUTE, "date": "2031-01-06", "passengers": ["Пътник"],
            "return_journey": {"date": "2031-01-05", "trip_id": "L1r-08:10"}}
    assert passenger.post("/api/tickets/quote", json=form).status_code == 422
    assert passenger.post("/api/tickets", json=form).status_code == 422
    assert passenger.get("/api/tickets").json() == []


@pytest.fixture
def stripe_sessions(monkeypatch, clients):
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_nika_fixture")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_nika_fixture")
    monkeypatch.setenv("PUBLIC_APP_URL", "http://localhost:3000")
    created = {}

    def create(params, *, options):
        order_id = params["client_reference_id"]
        session_id = "cs_test_" + order_id
        assert options["idempotency_key"] == "nika-order-" + order_id
        assert params["success_url"].endswith(order_id)
        assert params["payment_method_types"] == ["card"]
        price = params["line_items"][0]["price_data"]
        created[order_id] = {
            "id": session_id, "object": "checkout.session", "mode": "payment",
            "currency": price["currency"], "amount_total": price["unit_amount"],
            "client_reference_id": order_id, "payment_status": "unpaid", "status": "open",
        }
        return SimpleNamespace(id=session_id, url=f"https://checkout.stripe.com/c/pay/{session_id}")

    def retrieve(session_id):
        return stripe.checkout.Session.construct_from(
            next(value for value in created.values() if value["id"] == session_id), None
        )

    def expire(session_id):
        entry = next(value for value in created.values() if value["id"] == session_id)
        entry["status"] = "expired"
        return retrieve(session_id)

    monkeypatch.setattr(stripe_payments, "sessions", lambda key: SimpleNamespace(
        create=create, retrieve=retrieve, expire=expire
    ))
    yield created
    with SessionLocal() as db:
        for order_id in created:
            order = db.get(Order, order_id)
            if order is not None:
                for ticket in db.scalars(select(Ticket).where(Ticket.order_id == order_id)):
                    db.delete(ticket)
                db.flush()
                db.delete(order)
        db.commit()


def stripe_event(client, checkout, *, event_type="checkout.session.completed", signing_secret=b"whsec_nika_fixture"):
    payload = json.dumps({
        "id": "evt_test_" + str(uuid4()), "object": "event", "type": event_type, "data": {"object": checkout},
    }).encode()
    timestamp = str(int(time()))
    signature = hmac.new(signing_secret, timestamp.encode() + b"." + payload, hashlib.sha256).hexdigest()
    return client.post("/api/payments/stripe/webhook", content=payload, headers={
        "content-type": "application/json", "stripe-signature": f"t={timestamp},v1={signature}",
    })


def test_stripe_issues_round_trip_only_after_verified_payment(clients, stripe_sessions):
    passenger, _, outsider, webhook = clients
    route = {**SEAT_ROUTE, "date": "2031-02-06", "checkout_id": str(uuid4())}
    form = {**route, "passengers": ["Пътник"], "request_id": str(uuid4()), "seats": [["2-42"]],
            "return_journey": {"date": "2031-02-07", "trip_id": "L1r-08:10"}}
    assert change_seat(passenger, route, "2-42").status_code == 200
    assert passenger.get("/api/payment-mode").json() == {"demo": False, "stripe": True}
    assert passenger.post("/api/tickets", json=form).status_code == 503
    response = passenger.post("/api/payments/stripe", json=form)
    assert response.status_code == 200, response.text
    result = response.json()
    path = "/api/payments/stripe/" + result["order_id"]
    assert result["status"] == "pending"
    assert passenger.post("/api/payments/stripe", json=form).json() == result
    assert len(stripe_sessions) == 1
    assert outsider.get(path).status_code == 404
    assert passenger.get("/api/tickets").json() == []
    assert not seat_view(outsider, route, "2-42")["available"]

    checkout = stripe_sessions[result["order_id"]]
    assert checkout["amount_total"] == 858
    assert stripe_event(webhook, checkout).status_code == 200
    assert passenger.get(path).json()["status"] == "pending"
    checkout.update(payment_status="paid", status="complete")
    assert stripe_event(webhook, checkout, signing_secret=b"whsec_wrong").status_code == 400
    assert stripe_event(webhook, {**checkout, "amount_total": 1}).status_code == 400
    assert passenger.get("/api/tickets").json() == []
    assert stripe_event(webhook, checkout).status_code == 200
    assert stripe_event(webhook, checkout).status_code == 200
    assert passenger.get(path).json()["status"] == "paid"
    issued = passenger.get("/api/tickets").json()
    assert len(issued) == 2 and {ticket["order_id"] for ticket in issued} == {result["order_id"]}
    assert all(ticket["status"] == "valid" for ticket in issued)
    assert passenger.delete("/api/tickets/" + issued[0]["code"]).status_code == 409


def test_stripe_expiry_and_owner_cancel_release_seats(clients, stripe_sessions):
    passenger, _, other, webhook = clients
    for seat, action in (("2-43", "expire"), ("2-44", "cancel")):
        route = {**SEAT_ROUTE, "date": "2031-02-07", "checkout_id": str(uuid4())}
        form = {**route, "passengers": ["Пътник"], "request_id": str(uuid4()), "seats": [[seat]]}
        assert change_seat(passenger, route, seat).status_code == 200
        response = passenger.post("/api/payments/stripe", json=form)
        assert response.status_code == 200, response.text
        order_id = response.json()["order_id"]
        path = "/api/payments/stripe/" + order_id
        assert not seat_view(other, route, seat)["available"]
        if action == "expire":
            checkout = {**stripe_sessions[order_id], "status": "expired"}
            assert stripe_event(webhook, checkout, event_type="checkout.session.expired").status_code == 200
        else:
            assert other.post(path + "/cancel").status_code == 404
            assert passenger.post(path + "/cancel").status_code == 200
        assert passenger.get(path).json()["status"] == "expired"
        assert seat_view(other, route, seat)["available"]
    assert passenger.get("/api/tickets").json() == []
