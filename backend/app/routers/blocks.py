from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import Block, User
from app.schemas import BlockedUserOut, BlockIn

router = APIRouter(prefix="/blocks", tags=["blocks"])


def _name(u: User | None) -> str:
    p = u and (u.worker_profile or u.customer_profile)
    return p.display_name if p else "Kaam user"


@router.get("", response_model=list[BlockedUserOut])
def list_blocked(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """People I blocked (not people who blocked me), newest first, for Settings."""
    rows = (
        db.query(Block).filter(Block.blocker_id == user.id).order_by(Block.created_at.desc()).all()
    )
    return [
        BlockedUserOut(
            user_id=b.blocked_id,
            display_name=_name(db.get(User, b.blocked_id)),
            created_at=b.created_at,
        )
        for b in rows
    ]


@router.post("", status_code=status.HTTP_201_CREATED)
def block(body: BlockIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body.user_id == user.id:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "cannot block yourself")
    if db.get(User, body.user_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "user not found")
    exists = (
        db.query(Block)
        .filter(Block.blocker_id == user.id, Block.blocked_id == body.user_id)
        .first()
    )
    if exists is None:
        db.add(Block(blocker_id=user.id, blocked_id=body.user_id))
        db.commit()
    return {"ok": True}


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def unblock(user_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Block).filter(Block.blocker_id == user.id, Block.blocked_id == user_id).delete(
        synchronize_session=False
    )
    db.commit()
