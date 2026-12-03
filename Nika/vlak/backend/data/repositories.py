from datetime import datetime

from sqlalchemy import or_, select

from data.models import Article, LoginSession, Order, Report, Ticket, TicketUse, TrainSchedule, User


class Accounts:
    def __init__(self, db):
        self.db = db

    def by_email(self, email):
        return self.db.scalar(select(User).where(User.email == email))

    def authenticated(self, digest, now: datetime):
        return self.db.scalar(
            select(User).join(LoginSession).where(
                LoginSession.digest == digest, LoginSession.expires_at > now
            )
        )


class Schedules:
    def __init__(self, db):
        self.db = db

    def all(self, enabled_only=True):
        query = select(TrainSchedule).order_by(TrainSchedule.id)
        if enabled_only:
            query = query.where(TrainSchedule.enabled.is_(True))
        return self.db.scalars(query).all()


class Sales:
    def __init__(self, db):
        self.db = db

    def order_for_request(self, owner_id, request_id):
        return self.db.scalar(select(Order).where(
            Order.owner_id == owner_id, Order.request_id == request_id,
        ))

    def order_tickets(self, order_id):
        return self.db.scalars(
            select(Ticket).where(Ticket.order_id == order_id).order_by(Ticket.code)
        ).all()

    def stripe_order(self, order_id, lock=False):
        query = select(Order).where(Order.id == order_id, Order.stripe_session_id.is_not(None))
        if lock:
            query = query.with_for_update().execution_options(populate_existing=True)
        return self.db.scalar(query)

    def get(self, code, lock=False):
        query = select(Ticket, Order).join(Order).where(Ticket.code == code)
        if lock:
            query = query.with_for_update(of=Ticket)
        return self.db.execute(query).one_or_none()

    def for_owner(self, owner_id, guest_digest):
        query = select(Ticket, Order).join(Order).where(Order.status == "paid").order_by(
            Ticket.travel_date.desc(), Order.paid_at.desc()
        )
        claims = []
        if owner_id is not None:
            claims.append(Order.owner_id == owner_id)
        if guest_digest:
            claims.append(Order.guest_digest == guest_digest)
        return self.db.execute(query.where(or_(*claims))).all() if claims else []

    def uses(self, code):
        return self.db.scalars(select(TicketUse).where(TicketUse.ticket_code == code)).all()


class PassengerInfo:
    def __init__(self, db):
        self.db = db

    def articles(self, category=None):
        query = select(Article).order_by(Article.published.desc(), Article.slug)
        if category:
            query = query.where(Article.category == category)
        return self.db.scalars(query).all()

    def reports(self, user_id=None):
        query = select(Report).order_by(Report.created_at.desc())
        if user_id is not None:
            query = query.where(Report.user_id == user_id)
        return self.db.scalars(query).all()
