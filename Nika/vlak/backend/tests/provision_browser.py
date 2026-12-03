import os

from data.database import SessionLocal
from data.repositories import Accounts
from services.accounts import create_user


def main():
    with SessionLocal() as db:
        for role in ("admin", "conductor"):
            email = os.environ[f"NIKA_TEST_{role.upper()}_EMAIL"]
            password = os.environ[f"NIKA_TEST_{role.upper()}_PASSWORD"]
            existing = Accounts(db).by_email(email)
            if existing is None:
                create_user(db, f"Browser test {role}", email, password, role)


if __name__ == "__main__":
    main()
