"""Push tokens for the installed iPhone/Android app (staging path, after the Home Screen column).

Skips the table if the production path (0014_native_push) already created it.

Revision ID: 0015_native_push
Revises: 0014_home_screen
"""

from app import migration_steps as steps

revision = "0015_native_push"
down_revision = "0014_home_screen"
branch_labels = None
depends_on = None


def upgrade() -> None:
    steps.create_native_push_tokens()


def downgrade() -> None:
    steps.drop_native_push_tokens()
