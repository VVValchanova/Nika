"""Use the existing section uniqueness for both temporary holds and paid seats."""

import sqlalchemy as sa
from alembic import op

revision = "20261201_04"
down_revision = "20261129_03"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("seat_reservations", sa.Column("checkout_key", sa.String(64)))
    op.add_column("seat_reservations", sa.Column("holder_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE")))
    op.add_column("seat_reservations", sa.Column("passenger", sa.Integer()))
    op.add_column("seat_reservations", sa.Column("leg", sa.Integer()))
    op.add_column("seat_reservations", sa.Column("expires_at", sa.DateTime(timezone=True)))
    op.alter_column("seat_reservations", "ticket_code", nullable=True)
    op.create_index("ix_seat_reservations_checkout_key", "seat_reservations", ["checkout_key"])
    op.create_check_constraint(
        "ck_seat_reservations_allocation", "seat_reservations",
        "(ticket_code IS NOT NULL AND checkout_key IS NULL AND holder_id IS NULL "
        "AND passenger IS NULL AND leg IS NULL AND expires_at IS NULL) OR "
        "(ticket_code IS NULL AND checkout_key IS NOT NULL AND holder_id IS NOT NULL "
        "AND passenger IS NOT NULL AND leg IS NOT NULL AND expires_at IS NOT NULL)",
    )


def downgrade():
    op.execute("DELETE FROM seat_reservations WHERE ticket_code IS NULL")
    op.drop_constraint("ck_seat_reservations_allocation", "seat_reservations", type_="check")
    op.drop_index("ix_seat_reservations_checkout_key", table_name="seat_reservations")
    op.alter_column("seat_reservations", "ticket_code", nullable=False)
    for column in ("expires_at", "leg", "passenger", "holder_id", "checkout_key"):
        op.drop_column("seat_reservations", column)
