"""Join the two migration paths into one head.

Production ran 0013 -> 0014_native_push -> 0015_blocks; staging ran
0013 -> 0014_home_screen -> 0015_native_push. Upgrading to this head applies whatever a
database is missing from the other path (each step skips what already exists), so both,
and fresh databases, end with the Home Screen column, push tokens and blocks.

Revision ID: 0016_join_paths
Revises: 0015_native_push, 0015_blocks
"""

revision = "0016_join_paths"
down_revision = ("0015_native_push", "0015_blocks")
branch_labels = None
depends_on = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
