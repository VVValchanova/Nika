from fastapi import APIRouter, Response

from presentation.dependencies import COOKIE, DB, Current, Token, flag
from presentation.schemas import Login, Profile, Register
from services import accounts

router = APIRouter(prefix="/api/auth")


@router.post("/register", response_model=Profile, status_code=201)
def register(form: Register, db: DB):
    return accounts.create_user(db, form.name, form.email, form.password)


@router.post("/login", response_model=Profile)
def login(form: Login, db: DB, response: Response, previous_token: Token = None):
    user, token = accounts.login(db, form.email, form.password)
    accounts.logout(db, previous_token)
    response.set_cookie(
        COOKIE, token, max_age=accounts.SESSION_SECONDS, httponly=True,
        secure=flag("SECURE_COOKIES"), samesite="strict", path="/",
    )
    return user


@router.get("/me", response_model=Profile)
def profile(user: Current):
    return accounts.require(user)


@router.post("/logout", status_code=204)
def logout(db: DB, token: Token = None):
    accounts.logout(db, token)
    response = Response(status_code=204)
    response.delete_cookie(COOKIE, path="/", secure=flag("SECURE_COOKIES"),
                           httponly=True, samesite="strict")
    return response
