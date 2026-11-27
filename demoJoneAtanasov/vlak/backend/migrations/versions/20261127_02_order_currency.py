"""Record which currency was used for each purchase."""

import sqlalchemy as sa
from alembic import op

revision = "20261127_02"
down_revision = "20261123_01"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("orders", sa.Column("currency", sa.String(3), nullable=False, server_default="BGN"))
    op.alter_column("orders", "currency", server_default=None)


def downgrade():
    op.execute("""
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM orders WHERE currency <> 'BGN') THEN
                RAISE EXCEPTION 'Cannot remove order currency while non-BGN orders exist.';
            END IF;
        END
        $$;
    """)
    op.drop_column("orders", "currency")
