"""Blocking: one user hides another from matches, profiles and chats.

Production path. Skips the table if it already exists.

Revision ID: 0015_blocks
Revises: 0014_native_push
"""

from app import migration_steps as steps

revision = "0015_blocks"
down_revision = "0014_native_push"
branch_labels = None
depends_on = None


def upgrade() -> None:
    steps.create_blocks()


def downgrade() -> None:
    steps.drop_blocks()
