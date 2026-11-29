from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

Name = Annotated[str, Field(min_length=1, max_length=100)]
Time = Annotated[str, Field(pattern=r"^(?:[01]\d|2[0-3]):[0-5]\d$")]
Course = Annotated[str, Field(min_length=1, max_length=100)]
Status = Literal["received", "reviewing", "resolved"]
Category = Literal["Закъснение", "Гара", "Билет", "Друго"]


class Register(BaseModel):
    name: Name
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class Login(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class Profile(BaseModel):
    name: str
    email: EmailStr
    role: Literal["passenger", "conductor", "admin"]


class Buy(BaseModel):
    owner: str | None = Field(default=None, max_length=36)
    name: Name | None = None
    passengers: list[Name] | None = Field(default=None, min_length=1, max_length=8)
    trip_id: str = Field(min_length=1, max_length=160)
    a: Name
    b: Name
    date: date
    klass: Literal[1, 2] = 2
    request_id: UUID | None = None


class Scan(BaseModel):
    code: str = Field(min_length=1, max_length=64)
    course: Course


class ScanResult(BaseModel):
    valid: bool
    confirmed: bool | None = None
    reason: str | None = None
    route: str | None = None
    used_at: datetime | None = None


class ReportForm(BaseModel):
    category: Category
    description: str = Field(min_length=10, max_length=4000)
    train: Course | None = None
    station: Name | None = None


class ReportStatus(BaseModel):
    status: Status


class ArticleForm(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    category: str = Field(min_length=1, max_length=60)
    summary: str = Field(min_length=1, max_length=400)
    body: str = Field(min_length=1, max_length=12000)
    published: date


class ScheduleForm(BaseModel):
    stops: list[tuple[Name, int]] = Field(min_length=2, max_length=20)
    departures: list[Time] = Field(min_length=1, max_length=32)
    delay: int = Field(default=0, ge=0, le=180)
    enabled: bool = True


class Ask(BaseModel):
    text: str = Field(min_length=1, max_length=1500)
    locale: Literal["bg", "en"] = "bg"
