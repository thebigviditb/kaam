from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app import notify
from app import translate as tr
from app.blocks import hidden_ids, is_blocked
from app.db import get_db
from app.deps import get_current_user
from app.models import Connection, CustomerProfile, Message, User, WorkerProfile, now
from app.routers.profiles import connection_between, customer_out, worker_out
from app.schemas import (
    ChatMessage,
    ChatMessageIn,
    ConnectionCreate,
    ConnectionDecision,
    ConnectionOut,
)

router = APIRouter(prefix="/connections", tags=["connections"])


def _viewer_lang(viewer: User, lang: str | None) -> str:
    return lang if lang in tr.LANGS else (viewer.preferred_language or "en")


def message_out(m: Message, viewer_lang: str, hinglish: str | None = None) -> ChatMessage:
    """The message plus, when it isn't already in the viewer's language, a translation.

    Hindi readers always get full Devanagari Hindi. English readers get Hinglish as written
    unless they chose "english" (None = not chosen yet; the app asks under the message).
    """
    out = ChatMessage.model_validate(m)
    if not (m.translations and m.lang) or m.lang == viewer_lang:
        return out
    if m.lang == "hinglish" and viewer_lang == "en" and hinglish != "english":
        return out
    t = m.translations.get(viewer_lang)
    if t and t.strip() != m.body.strip():
        out.translated_body = t
    return out


def _my_last_read(c: Connection, viewer: User):
    return c.worker_last_read_at if viewer.id == c.worker_id else c.customer_last_read_at


def _out(
    c: Connection, viewer: User, db: Session | None = None, lang: str | None = None
) -> ConnectionOut:
    out = ConnectionOut(
        id=c.id,
        customer_id=c.customer_id,
        worker_id=c.worker_id,
        initiated_by=c.initiated_by,
        message=c.message,
        status=c.status,
        created_at=c.created_at,
    )
    if db is not None and c.status == "accepted":
        last = (
            db.query(Message)
            .filter(Message.connection_id == c.id)
            .order_by(Message.created_at.desc())
            .first()
        )
        out.last_message = (
            message_out(last, _viewer_lang(viewer, lang), viewer.hinglish_display) if last else None
        )
        unread = db.query(func.count(Message.id)).filter(
            Message.connection_id == c.id, Message.sender_id != viewer.id
        )
        last_read = _my_last_read(c, viewer)
        if last_read is not None:
            unread = unread.filter(Message.created_at > last_read)
        out.unread_count = unread.scalar() or 0
    if c.worker.worker_profile is not None:
        out.worker = worker_out(c.worker.worker_profile, viewer, c)
    if c.customer.customer_profile is not None:
        out.customer = customer_out(c.customer.customer_profile, viewer, c)
    return out


def _load(db: Session):
    return db.query(Connection).options(
        joinedload(Connection.worker).joinedload(User.worker_profile),
        joinedload(Connection.worker).joinedload(User.media),
        joinedload(Connection.customer).joinedload(User.customer_profile),
    )


@router.post("", response_model=ConnectionOut, status_code=status.HTTP_201_CREATED)
def create(
    body: ConnectionCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    if user.role == "worker":
        if user.worker_profile is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "finish onboarding first")
        if not body.customer_id:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "customer_id required")
        target = db.get(CustomerProfile, body.customer_id)
        if target is None or not target.is_active:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "customer not found")
        customer_id, worker_id = body.customer_id, user.id
    else:
        if user.customer_profile is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "finish onboarding first")
        if not body.worker_id:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "worker_id required")
        target = db.get(WorkerProfile, body.worker_id)
        if target is None or not target.is_visible:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "worker not found")
        customer_id, worker_id = user.id, body.worker_id

    if is_blocked(db, customer_id, worker_id):
        # Same answer as a missing profile: a blocked person can't tell they were blocked.
        raise HTTPException(status.HTTP_404_NOT_FOUND, "not found")
    if connection_between(db, customer_id, worker_id):
        raise HTTPException(status.HTTP_409_CONFLICT, "already connected")
    c = Connection(
        customer_id=customer_id,
        worker_id=worker_id,
        initiated_by=user.role,
        message=body.message,
    )
    db.add(c)
    db.commit()
    c = _load(db).filter(Connection.id == c.id).one()
    return _out(c, user)


@router.get("/me", response_model=list[ConnectionOut])
def mine(
    lang: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notify.touch_last_seen(db, user)
    col = Connection.worker_id if user.role == "worker" else Connection.customer_id
    rows = _load(db).filter(col == user.id).order_by(Connection.updated_at.desc()).all()
    hidden = hidden_ids(db, user.id)
    return [_out(c, user, db, lang) for c in rows if not hidden & {c.worker_id, c.customer_id}]


@router.patch("/{connection_id}", response_model=ConnectionOut)
def decide(
    connection_id: str,
    body: ConnectionDecision,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = _load(db).filter(Connection.id == connection_id).one_or_none()
    mine_id = c.worker_id if user.role == "worker" else c.customer_id if c else None
    if c is not None and is_blocked(db, c.worker_id, c.customer_id):
        c = None
    if c is None or mine_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "connection not found")
    if c.initiated_by == user.role:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "only the other party can decide")
    c.status = body.status
    db.commit()
    db.refresh(c)
    return _out(c, user, db)


@router.delete("/{connection_id}", status_code=status.HTTP_204_NO_CONTENT)
def withdraw(
    connection_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    c = db.get(Connection, connection_id)
    if c is None or user.id not in (c.worker_id, c.customer_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "connection not found")
    db.delete(c)
    db.commit()


# ---- chat ----


def _chat_connection(db: Session, connection_id: str, user: User) -> Connection:
    c = db.get(Connection, connection_id)
    if c is not None and is_blocked(db, c.worker_id, c.customer_id):
        c = None  # hidden while either has blocked the other; unblocking brings it back
    if c is None or user.id not in (c.worker_id, c.customer_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "connection not found")
    if c.status != "accepted":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "chat opens once the request is accepted")
    return c


@router.get("/{connection_id}/messages", response_model=list[ChatMessage])
def list_messages(
    connection_id: str,
    after: str | None = None,
    lang: str | None = None,
    limit: int = Query(default=100, le=500),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = _chat_connection(db, connection_id, user)
    notify.touch_last_seen(db, user)
    q = db.query(Message).filter(Message.connection_id == c.id)
    if after:
        anchor = db.get(Message, after)
        if anchor is not None and anchor.connection_id == c.id:
            # Overlap by a few seconds so a message committed just before the anchor
            # (a race between two senders) is never skipped; the client dedupes by id.
            q = q.filter(
                Message.created_at > anchor.created_at - timedelta(seconds=10),
                Message.id != anchor.id,
            )
    viewer_lang = _viewer_lang(user, lang)
    rows = q.order_by(Message.created_at.asc()).limit(limit)
    return [message_out(m, viewer_lang, user.hinglish_display) for m in rows]


@router.post(
    "/{connection_id}/messages", response_model=ChatMessage, status_code=status.HTTP_201_CREATED
)
def send_message(
    connection_id: str,
    body: ChatMessageIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    c = _chat_connection(db, connection_id, user)
    m = Message(connection_id=c.id, sender_id=user.id, body=body.body.strip())
    t = tr.translate(m.body)
    if t is not None:
        m.lang = t.lang
        m.translations = {"en": t.en, "hi": t.hi}
    c.updated_at = now()
    # Sending implies you've seen everything so far.
    if user.id == c.worker_id:
        c.worker_last_read_at = m.created_at or now()
    else:
        c.customer_last_read_at = m.created_at or now()
    db.add(m)
    db.commit()
    db.refresh(m)
    try:
        notify.notify_new_message(db, c, m, user)
    except Exception:  # noqa: BLE001 - never fail a send because a notification failed
        import logging

        logging.getLogger(__name__).exception("notify failed")
    return message_out(m, _viewer_lang(user, None))


@router.post("/{connection_id}/read", status_code=status.HTTP_204_NO_CONTENT)
def mark_read(
    connection_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    c = _chat_connection(db, connection_id, user)
    if user.id == c.worker_id:
        c.worker_last_read_at = now()
    else:
        c.customer_last_read_at = now()
    db.commit()
