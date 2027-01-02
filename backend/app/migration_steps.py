"""Schema steps shared by migrations that two migration paths both need.

Production and staging reached the Home Screen column, push tokens and blocks in a
different order (see 0016_join_paths), so each step checks first and skips what a
database already has.
"""

import sqlalchemy as sa

from alembic import op


def _inspector():
    return sa.inspect(op.get_bind())


def has_table(name: str) -> bool:
    return _inspector().has_table(name)


def has_column(table: str, column: str) -> bool:
    return any(c["name"] == column for c in _inspector().get_columns(table))


def add_home_screen_at() -> None:
    if has_column("users", "home_screen_at"):
        return
    with op.batch_alter_table("users") as b:
        b.add_column(sa.Column("home_screen_at", sa.DateTime(timezone=True), nullable=True))


def drop_home_screen_at() -> None:
    if not has_column("users", "home_screen_at"):
        return
    with op.batch_alter_table("users") as b:
        b.drop_column("home_screen_at")


def create_native_push_tokens() -> None:
    if has_table("native_push_tokens"):
        return
    op.create_table(
        "native_push_tokens",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("token", sa.String(255), nullable=False, unique=True),
        sa.Column("platform", sa.String(16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_native_push_tokens_user_id", "native_push_tokens", ["user_id"])


def drop_native_push_tokens() -> None:
    if has_table("native_push_tokens"):
        op.drop_table("native_push_tokens")


def create_blocks() -> None:
    if has_table("blocks"):
        return
    op.create_table(
        "blocks",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("blocker_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("blocked_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("blocker_id", "blocked_id", name="uq_block_pair"),
    )
    op.create_index("ix_blocks_blocker_id", "blocks", ["blocker_id"])
    op.create_index("ix_blocks_blocked_id", "blocks", ["blocked_id"])


def drop_blocks() -> None:
    if has_table("blocks"):
        op.drop_table("blocks")
