"""users.home_screen_at: first time the account was used from an installed Home Screen app.

Staging path. Skips the column if the production path already added it.

Revision ID: 0014_home_screen
Revises: 0013_install_pending
"""

from app import migration_steps as steps

revision = "0014_home_screen"
down_revision = "0013_install_pending"
branch_labels = None
depends_on = None


def upgrade() -> None:
    steps.add_home_screen_at()


def downgrade() -> None:
    steps.drop_home_screen_at()
