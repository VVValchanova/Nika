"""Reserve a seat separately for each consecutive section of a train course."""

import sqlalchemy as sa
from alembic import op

revision = "20261129_03"
down_revision = "20261127_02"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "seat_reservations",
        sa.Column("course", sa.String(100), primary_key=True),
        sa.Column("origin", sa.String(100), primary_key=True),
        sa.Column("destination", sa.String(100), primary_key=True),
        sa.Column("seat", sa.String(8), primary_key=True),
        sa.Column("ticket_code", sa.String(64), sa.ForeignKey("tickets.code", ondelete="CASCADE"), nullable=False),
    )
    op.create_index("ix_seat_reservations_ticket_code", "seat_reservations", ["ticket_code"])


def downgrade():
    op.drop_table("seat_reservations")
