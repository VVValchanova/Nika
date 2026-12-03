from secrets import token_hex

from fastapi import HTTPException

from data.catalog import ST
from data.models import Article, Report
from data.repositories import PassengerInfo
from services.clock import now


def as_article(article):
    return {key: getattr(article, key) for key in ("slug", "title", "category", "summary", "body", "published")}


def articles(db, category):
    return [as_article(article) for article in PassengerInfo(db).articles(category)]


def article(db, slug):
    result = db.get(Article, slug)
    if result is None:
        raise HTTPException(404, "Публикацията не е намерена.")
    return as_article(result)


def save_article(db, slug, values):
    obj = db.merge(Article(slug=slug, **values))
    db.commit()
    return as_article(obj)


def as_report(report):
    return {key: getattr(report, key) for key in (
        "reference", "category", "description", "train", "station", "status", "created_at",
    )}


def reports(db, owner_id=None):
    return [as_report(report) for report in PassengerInfo(db).reports(owner_id)]


def submit(db, owner_id, values):
    if values["station"] and values["station"] not in ST:
        raise HTTPException(422, "Изберете позната гара.")
    description = values["description"].strip()
    if len(description) < 10:
        raise HTTPException(422, "Опишете сигнала с поне 10 знака.")
    obj = Report(
        **{**values, "description": description}, user_id=owner_id,
        reference=f"VP-{token_hex(8).upper()}", status="received", created_at=now(),
    )
    db.add(obj)
    db.commit()
    return as_report(obj)


def set_status(db, reference, status):
    report = db.get(Report, reference)
    if report is None:
        raise HTTPException(404, "Сигналът не е намерен.")
    report.status = status
    db.commit()
    return as_report(report)
