import os
from typing import Annotated

from fastapi import Cookie, Depends
from sqlalchemy.orm import Session

from data.database import session
from services import accounts

COOKIE = "vlak_session"
DB = Annotated[Session, Depends(session)]
Token = Annotated[str | None, Cookie(alias=COOKIE)]


def current(db: DB, token: Token = None):
    return accounts.current_user(db, token)


Current = Annotated[object, Depends(current)]


def flag(name):
    return os.getenv(name, "false").lower() == "true"
