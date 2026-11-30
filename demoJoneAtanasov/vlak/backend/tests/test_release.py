from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from threading import Barrier
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from data.database import SessionLocal
from data.models import Order, Ticket, TicketUse
from main import app
from services import seats, tickets, timetable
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
    assert conductor.post("/api/inspection/use", json=form).json()["confirmed"]
    assert check(form)["reason"] == "Вече използван."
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


def test_seat_purchase_conflicts_only_on_shared_sections_and_refund_releases(clients, monkeypatch):
    passenger, _, other_device, _ = clients

    route = {"a": "София", "b": "Пловдив", "date": CLOCK.date().isoformat(), "trip_id": "L1f-08:10"}
    form = {**route, "passengers": ["Пътник"], "seats": [["2-18"]]}
    ready = Barrier(2)
    validate = seats.validate

    def validate_then_wait(*args):
        validate(*args)
        ready.wait(timeout=10)

    def book(client):
        return client.post("/api/tickets", json={**form, "request_id": str(uuid4())})

    with monkeypatch.context() as patch:
        patch.setattr(seats, "validate", validate_then_wait)
        with ThreadPoolExecutor(max_workers=2) as executor:
            results = list(executor.map(book, (passenger, other_device)))

    assert sorted(response.status_code for response in results) == [200, 409]
    winner_index = next(index for index, result in enumerate(results) if result.status_code == 200)
    winner = (passenger, other_device)[winner_index]
    ticket = results[winner_index].json()["tickets"][0]
    assert ticket["seat"] == "2:18"

    def is_free():
        response = other_device.get("/api/tickets/seats", params=route)
        assert response.status_code == 200
        return next(seat["available"] for seat in response.json()[0]["seats"] if seat["id"] == "2-18")

    assert not is_free()
    onward = other_device.post("/api/tickets", json={**form, "a": "Пловдив", "b": "Стара Загора"})
    assert onward.status_code == 200
    assert winner.delete(f'/api/tickets/{ticket["code"]}').status_code == 200
    assert is_free()
    assert other_device.delete(f'/api/tickets/{onward.json()["tickets"][0]["code"]}').status_code == 200
