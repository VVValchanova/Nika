from datetime import timedelta
from hashlib import sha256
from secrets import token_urlsafe

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError

from data.models import LoginSession, User
from data.repositories import Accounts
from services.clock import now

PASSWORDS = PasswordHasher()
DUMMY = PASSWORDS.hash(token_urlsafe(32))
SESSION_SECONDS = 7 * 24 * 60 * 60
ROLES = ("passenger", "conductor", "admin")


def digest(text):
    return sha256(text.encode()).hexdigest()


def create_user(db, name, email, password, role="passenger"):
    name = name.strip()
    if not name:
        raise HTTPException(422, "Въведете име.")
    user = User(name=name, email=email.lower(), password=PASSWORDS.hash(password), role=role)
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Вече има акаунт с този имейл.") from exc
    return user


def login(db, email, password):
    user = Accounts(db).by_email(email.lower())
    try:
        PASSWORDS.verify(user.password if user else DUMMY, password)
    except VerificationError:
        user = None
    if not user:
        raise HTTPException(401, "Грешен имейл или парола.")
    if PASSWORDS.check_needs_rehash(user.password):
        user.password = PASSWORDS.hash(password)
    token = token_urlsafe(32)
    db.add(LoginSession(
        digest=digest(token), user_id=user.id, expires_at=now() + timedelta(seconds=SESSION_SECONDS),
    ))
    db.commit()
    return user, token


def current_user(db, token):
    return Accounts(db).authenticated(digest(token), now()) if token else None


def logout(db, token):
    login_session = db.get(LoginSession, digest(token)) if token else None
    if login_session:
        db.delete(login_session)
        db.commit()


def require(user, *roles):
    if user is None:
        raise HTTPException(401, "Влезте в акаунта си.")
    if roles and user.role not in roles:
        raise HTTPException(403, "Нямате права за това действие.")
    return user
