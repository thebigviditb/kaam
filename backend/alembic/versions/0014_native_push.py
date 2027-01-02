"""Push tokens for the installed iPhone/Android app (Expo push tokens).

Revision ID: 0014_native_push
Revises: 0013_install_pending
"""

import sqlalchemy as sa

from alembic import op

revision = "0014_native_push"
down_revision = "0013_install_pending"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "native_push_tokens",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("token", sa.String(255), nullable=False, unique=True),
        sa.Column("platform", sa.String(16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_native_push_tokens_user_id", "native_push_tokens", ["user_id"])


def downgrade() -> None:
    op.drop_table("native_push_tokens")
