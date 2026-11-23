import argparse
from datetime import date
from getpass import getpass

from pydantic import EmailStr, TypeAdapter
from sqlalchemy.dialects.postgresql import insert

from data.catalog import LINES
from data.database import SessionLocal
from data.models import Article, TrainSchedule
from services.accounts import ROLES, create_user


def seed(db):
    schedules = [
        {"id": name, "stops": line["stops"], "departures": line["deps"],
         "delay": 7 if name == "L2" else 0, "enabled": True}
        for name, line in LINES.items()
    ]
    articles = [
        {"slug": "demo-rail", "title": "Демонстрационни разписания",
         "category": "Съобщения", "published": date(2026, 1, 12),
         "summary": "Курсовете и позициите на влаковете в приложението са демонстрационни.",
         "body": "Влак+ показва примерни разписания за пътувания между големи градове. "
                 "За реално пътуване проверете актуалната информация при железопътния оператор."},
        {"slug": "digital-ticket", "title": "Билетът е в телефона ви", "category": "Пътуване",
         "published": date(2026, 1, 11), "summary": "Намерете електронния билет в „Моите билети“.",
         "body": "Отворете билета преди проверката, увеличете яркостта на екрана и покажете QR кода "
                 "на кондуктора. Билетите тук се издават с тестово плащане."},
    ]
    for model, rows in ((TrainSchedule, schedules), (Article, articles)):
        db.execute(insert(model).values(rows).on_conflict_do_nothing())
    db.commit()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--create-user", choices=ROLES)
    parser.add_argument("--email")
    parser.add_argument("--name")
    args = parser.parse_args()
    with SessionLocal() as db:
        if args.create_user:
            if not args.email or not args.name:
                parser.error("--email and --name are required")
            password = getpass("Парола (поне 12 знака): ")
            if not 12 <= len(password) <= 128:
                parser.error("Password must have 12–128 characters")
            email = TypeAdapter(EmailStr).validate_python(args.email)
            create_user(db, args.name, email, password, args.create_user)
        else:
            seed(db)


if __name__ == "__main__":
    main()
