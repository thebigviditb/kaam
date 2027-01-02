"""Who is hidden from whom. A block works both ways: neither person sees the other."""

from sqlalchemy.orm import Session

from app.models import Block


def hidden_ids(db: Session, user_id: str) -> set[str]:
    """Everyone this user blocked, plus everyone who blocked this user."""
    rows = (
        db.query(Block.blocker_id, Block.blocked_id)
        .filter((Block.blocker_id == user_id) | (Block.blocked_id == user_id))
        .all()
    )
    return {b if a == user_id else a for a, b in rows}


def is_blocked(db: Session, a: str, b: str) -> bool:
    """Either of the two has blocked the other."""
    return (
        db.query(Block.id)
        .filter(
            ((Block.blocker_id == a) & (Block.blocked_id == b))
            | ((Block.blocker_id == b) & (Block.blocked_id == a))
        )
        .first()
        is not None
    )
