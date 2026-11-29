from datetime import date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path

from data.catalog import ST
from presentation.dependencies import DB, Current
from presentation.schemas import Ask, ScheduleForm
from services import accounts, bdz_radar, timetable
from services.assistant import answer

router = APIRouter(prefix="/api")
ScheduleId = Annotated[str, Path(pattern=r"^[A-Z][A-Z0-9]{0,15}$")]


@router.get("/stations")
def stations():
    return [{"name": name, "lat": lat, "lon": lon} for name, (lat, lon) in ST.items()]


@router.get("/lines")
def lines(db: DB):
    return timetable.lines(db)


@router.get("/trips")
def trips(a: str, b: str, db: DB, date: date | None = None):
    results = timetable.search(db, a, b, date or timetable.local_day(), date is not None, date is None)
    if not results and date is None:
        raise HTTPException(404, "Няма директен влак по този маршрут.")
    return results


@router.get("/live")
def live(db: DB):
    return timetable.radar(db)


@router.get("/live/bdz")
def bdz_live():
    config = bdz_radar.feed_config()
    if config is None:
        return {"enabled": False, "trains": []}
    url, terms = config
    trains = bdz_radar.positions(url)
    if trains is None:
        raise HTTPException(503, "Официалните позиции временно не са достъпни. Отвори радара на БДЖ.")
    return {"enabled": True, "trains": trains, "terms_url": terms}


@router.get("/admin/schedules")
def schedules(db: DB, user: Current):
    accounts.require(user, "admin")
    return timetable.lines(db, admin=True)


@router.put("/admin/schedules/{schedule_id}")
def save_schedule(schedule_id: ScheduleId, form: ScheduleForm, db: DB, user: Current):
    accounts.require(user, "admin")
    timetable.save(db, schedule_id, form.model_dump(mode="json"))
    return {"ok": True}


@router.post("/assistant")
async def assistant(form: Ask, db: DB):
    return await answer(form.text, db, form.locale)
