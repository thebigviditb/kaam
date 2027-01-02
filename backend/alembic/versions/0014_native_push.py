"""Push tokens for the installed iPhone/Android app (production path, straight after 0013).

Skips the table if the staging path (0015_native_push) already created it.

Revision ID: 0014_native_push
Revises: 0013_install_pending
"""

from app import migration_steps as steps

revision = "0014_native_push"
down_revision = "0013_install_pending"
branch_labels = None
depends_on = None


def upgrade() -> None:
    steps.create_native_push_tokens()


def downgrade() -> None:
    steps.drop_native_push_tokens()
