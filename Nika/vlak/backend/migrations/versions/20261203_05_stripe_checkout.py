"""Store Stripe Checkout session references on orders."""

import sqlalchemy as sa
from alembic import op

revision = "20261203_05"
down_revision = "20261201_04"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("orders", sa.Column("stripe_session_id", sa.String(255)))
    op.add_column("orders", sa.Column("stripe_checkout_url", sa.Text()))
    op.create_unique_constraint("uq_orders_stripe_session_id", "orders", ["stripe_session_id"])


def downgrade():
    op.drop_constraint("uq_orders_stripe_session_id", "orders", type_="unique")
    op.drop_column("orders", "stripe_checkout_url")
    op.drop_column("orders", "stripe_session_id")
