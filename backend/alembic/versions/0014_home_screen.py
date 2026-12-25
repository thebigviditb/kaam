"""users.home_screen_at: first time the account was used from an installed Home Screen app.

Revision ID: 0014_home_screen
Revises: 0013_install_pending
"""

import sqlalchemy as sa

from alembic import op

revision = "0014_home_screen"
down_revision = "0013_install_pending"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("users") as b:
        b.add_column(sa.Column("home_screen_at", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("users") as b:
        b.drop_column("home_screen_at")
