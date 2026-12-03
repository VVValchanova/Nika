from typing import Annotated

from fastapi import APIRouter, Path

from presentation.dependencies import DB, Current
from presentation.schemas import ArticleForm, ReportForm, ReportStatus
from services import accounts, passenger_info

router = APIRouter(prefix="/api")
Slug = Annotated[str, Path(pattern=r"^[a-z0-9-]{1,100}$")]


@router.get("/news")
def news(db: DB, category: str | None = None):
    return passenger_info.articles(db, category)


@router.get("/news/{slug}")
def article(slug: Slug, db: DB):
    return passenger_info.article(db, slug)


@router.put("/admin/news/{slug}")
def save_article(slug: Slug, form: ArticleForm, db: DB, user: Current):
    accounts.require(user, "admin")
    return passenger_info.save_article(db, slug, form.model_dump())


@router.get("/reports")
def own_reports(db: DB, user: Current):
    return passenger_info.reports(db, accounts.require(user).id)


@router.post("/reports", status_code=201)
def submit_report(form: ReportForm, db: DB, user: Current):
    return passenger_info.submit(db, accounts.require(user).id, form.model_dump())


@router.get("/admin/reports")
def all_reports(db: DB, user: Current):
    accounts.require(user, "admin")
    return passenger_info.reports(db)


@router.patch("/admin/reports/{reference}")
def set_status(reference: str, form: ReportStatus, db: DB, user: Current):
    accounts.require(user, "admin")
    return passenger_info.set_status(db, reference, form.status)
