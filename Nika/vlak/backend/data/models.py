from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import mapped_column

from data.database import Base


class User(Base):
    __tablename__ = "users"
    id = mapped_column(Integer, primary_key=True)
    email = mapped_column(String(254), nullable=False, unique=True)
    name = mapped_column(String(100), nullable=False)
    password = mapped_column(String(255), nullable=False)
    role = mapped_column(String(20), nullable=False)


class LoginSession(Base):
    __tablename__ = "login_sessions"
    digest = mapped_column(String(64), primary_key=True)
    user_id = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    expires_at = mapped_column(DateTime(timezone=True), nullable=False)


class TrainSchedule(Base):
    __tablename__ = "train_schedules"
    id = mapped_column(String(32), primary_key=True)
    stops = mapped_column(JSON, nullable=False)
    departures = mapped_column(JSON, nullable=False)
    delay = mapped_column(Integer, nullable=False)
    enabled = mapped_column(Boolean, nullable=False)


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (UniqueConstraint("owner_id", "request_id"),)
    id = mapped_column(String(36), primary_key=True)
    owner_id = mapped_column(ForeignKey("users.id"), nullable=True)
    guest_digest = mapped_column(String(64), nullable=True)
    request_id = mapped_column(String(36), nullable=True)
    request_hash = mapped_column(String(64), nullable=False)
    amount = mapped_column(Integer, nullable=False)
    currency = mapped_column(String(3), nullable=False)
    status = mapped_column(String(16), nullable=False)
    paid_at = mapped_column(DateTime(timezone=True), nullable=False)
    stripe_session_id = mapped_column(String(255), unique=True)
    stripe_checkout_url = mapped_column(Text)


class Ticket(Base):
    __tablename__ = "tickets"
    code = mapped_column(String(64), primary_key=True)
    order_id = mapped_column(ForeignKey("orders.id"), nullable=False, index=True)
    name = mapped_column(String(100), nullable=False)
    journey = mapped_column(JSON, nullable=False)
    travel_date = mapped_column(Date, nullable=False)
    klass = mapped_column(Integer, nullable=False)
    seat = mapped_column(String(32), nullable=False)
    price = mapped_column(Integer, nullable=False)
    status = mapped_column(String(16), nullable=False)
    valid_from = mapped_column(DateTime(timezone=True), nullable=False)
    valid_until = mapped_column(DateTime(timezone=True), nullable=False)


class SeatReservation(Base):
    __tablename__ = "seat_reservations"
    __table_args__ = (CheckConstraint(
        "(ticket_code IS NOT NULL AND checkout_key IS NULL AND holder_id IS NULL "
        "AND passenger IS NULL AND leg IS NULL AND expires_at IS NULL) OR "
        "(ticket_code IS NULL AND checkout_key IS NOT NULL AND holder_id IS NOT NULL "
        "AND passenger IS NOT NULL AND leg IS NOT NULL AND expires_at IS NOT NULL)",
        name="ck_seat_reservations_allocation",
    ),)
    course = mapped_column(String(100), primary_key=True)
    origin = mapped_column(String(100), primary_key=True)
    destination = mapped_column(String(100), primary_key=True)
    seat = mapped_column(String(8), primary_key=True)
    ticket_code = mapped_column(ForeignKey("tickets.code", ondelete="CASCADE"), index=True)
    checkout_key = mapped_column(String(64), index=True)
    holder_id = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    passenger = mapped_column(Integer)
    leg = mapped_column(Integer)
    expires_at = mapped_column(DateTime(timezone=True))


class TicketUse(Base):
    __tablename__ = "ticket_uses"
    ticket_code = mapped_column(ForeignKey("tickets.code"), primary_key=True)
    course = mapped_column(String(100), primary_key=True)
    inspector_id = mapped_column(ForeignKey("users.id"), nullable=False)
    used_at = mapped_column(DateTime(timezone=True), nullable=False)


class Article(Base):
    __tablename__ = "articles"
    slug = mapped_column(String(100), primary_key=True)
    title = mapped_column(String(180), nullable=False)
    category = mapped_column(String(60), nullable=False)
    summary = mapped_column(String(400), nullable=False)
    body = mapped_column(Text, nullable=False)
    published = mapped_column(Date, nullable=False)


class Report(Base):
    __tablename__ = "reports"
    reference = mapped_column(String(24), primary_key=True)
    user_id = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    category = mapped_column(String(40), nullable=False)
    description = mapped_column(Text, nullable=False)
    train = mapped_column(String(100), nullable=True)
    station = mapped_column(String(100), nullable=True)
    status = mapped_column(String(20), nullable=False)
    created_at = mapped_column(DateTime(timezone=True), nullable=False)
