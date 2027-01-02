import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    false,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def new_id() -> str:
    return str(uuid.uuid4())


def now() -> datetime:
    return datetime.now(UTC)


def new_referral_code() -> str:
    """Short, shareable, unambiguous (no 0/O/1/I)."""
    import secrets

    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "".join(secrets.choice(alphabet) for _ in range(7))


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    cognito_sub: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    role: Mapped[str] = mapped_column(String(16))
    email: Mapped[str | None] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(32), index=True)
    preferred_language: Mapped[str] = mapped_column(String(8), default="en")
    referral_code: Mapped[str] = mapped_column(
        String(12), unique=True, index=True, default=new_referral_code
    )
    referred_by_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"))
    deletion_requested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # For English readers: show Hinglish messages "original" (as written) or "english".
    # None = not asked yet; the chat asks the first time.
    hinglish_display: Mapped[str | None] = mapped_column(String(16))
    # Onboarding ended on the "add to Home Screen" step and it is not done yet: the app shows
    # that step again (laptop: QR code; phone: instructions) until it is skipped or installed.
    install_pending: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    # First time this account was used from an installed Home Screen app (any device). iPhone
    # Safari cannot see that app, so the browser uses this to say "you already added Kaam".
    home_screen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Preview accounts (PREVIEW_PHONES) only: token `iat` of the newest sign-in seen, so a newer
    # sign-in can be told apart from more requests in the same session.
    preview_login_iat: Mapped[int | None] = mapped_column(Integer)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    worker_profile: Mapped["WorkerProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    customer_profile: Mapped["CustomerProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    media: Mapped[list["Media"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )


class WorkerProfile(Base):
    """What a worker can do, when they are available, and which cities they will work in."""

    __tablename__ = "worker_profiles"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), primary_key=True)
    display_name: Mapped[str] = mapped_column(String(120))
    bio: Mapped[str] = mapped_column(Text, default="")
    tags: Mapped[list[str]] = mapped_column(JSON, default=list)
    other_tag_text: Mapped[str | None] = mapped_column(String(255))
    years_experience: Mapped[int] = mapped_column(Integer, default=0)
    hourly_rate: Mapped[float | None] = mapped_column(Numeric(10, 2))
    city: Mapped[str] = mapped_column(String(64), default="")
    work_cities: Mapped[list[str]] = mapped_column(JSON, default=list)
    days: Mapped[list[str]] = mapped_column(JSON, default=list)
    times: Mapped[list[str]] = mapped_column(JSON, default=list)
    is_visible: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, onupdate=now)

    user: Mapped[User] = relationship(back_populates="worker_profile")


class CustomerProfile(Base):
    """A household's need: what work, where, when, and what they expect to pay."""

    __tablename__ = "customer_profiles"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), primary_key=True)
    display_name: Mapped[str] = mapped_column(String(120))
    city: Mapped[str] = mapped_column(String(64), index=True)
    tags: Mapped[list[str]] = mapped_column(JSON, default=list)
    other_tag_text: Mapped[str | None] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text, default="")
    pay_amount: Mapped[float | None] = mapped_column(Numeric(10, 2))
    pay_type: Mapped[str] = mapped_column(String(16), default="hourly")
    start_timing: Mapped[str] = mapped_column(String(32), default="flexible")
    days: Mapped[list[str]] = mapped_column(JSON, default=list)
    times: Mapped[list[str]] = mapped_column(JSON, default=list)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, onupdate=now)

    user: Mapped[User] = relationship(back_populates="customer_profile")


class Connection(Base):
    """A worker and a customer reaching out to each other. One per pair."""

    __tablename__ = "connections"
    __table_args__ = (UniqueConstraint("customer_id", "worker_id", name="uq_connection_pair"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    initiated_by: Mapped[str] = mapped_column(String(16))  # worker | customer
    message: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(16), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, onupdate=now)

    customer_last_read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    worker_last_read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Throttle for SMS nudges: last time each side was texted about this conversation.
    customer_last_sms_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    worker_last_sms_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    customer: Mapped[User] = relationship(foreign_keys=[customer_id])
    worker: Mapped[User] = relationship(foreign_keys=[worker_id])
    messages: Mapped[list["Message"]] = relationship(
        back_populates="connection", cascade="all, delete-orphan", order_by="Message.created_at"
    )


class Message(Base):
    """A chat message inside an accepted connection."""

    __tablename__ = "messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    connection_id: Mapped[str] = mapped_column(String(36), ForeignKey("connections.id"), index=True)
    sender_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"))
    body: Mapped[str] = mapped_column(Text)
    lang: Mapped[str | None] = mapped_column(String(8))
    translations: Mapped[dict | None] = mapped_column(JSON)  # {"en": ..., "hi": ...}
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)

    connection: Mapped[Connection] = relationship(back_populates="messages")


class Media(Base):
    __tablename__ = "media"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    owner_user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    kind: Mapped[str] = mapped_column(String(16))
    s3_key: Mapped[str] = mapped_column(String(512), unique=True)
    content_type: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    owner: Mapped[User] = relationship(back_populates="media")


class Report(Base):
    """A user reporting another user (from a chat or a profile page)."""

    __tablename__ = "reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    reporter_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    reported_user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    connection_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("connections.id"))
    reason: Mapped[str] = mapped_column(String(32))
    description: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(16), default="open")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Feedback(Base):
    """Free-form feedback sent from Settings."""

    __tablename__ = "feedback"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    category: Mapped[str] = mapped_column(String(16), default="other")
    message: Mapped[str] = mapped_column(Text)
    contact: Mapped[str | None] = mapped_column(String(120))
    page: Mapped[str | None] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class PushSubscription(Base):
    """A browser/device subscribed to web push for one user."""

    __tablename__ = "push_subscriptions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    endpoint: Mapped[str] = mapped_column(Text, unique=True)
    p256dh: Mapped[str] = mapped_column(Text)
    auth: Mapped[str] = mapped_column(Text)
    user_agent: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class NativePushToken(Base):
    """An installed iPhone/Android app registered for push (an Expo push token) for one user."""

    __tablename__ = "native_push_tokens"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    token: Mapped[str] = mapped_column(String(255), unique=True)
    platform: Mapped[str] = mapped_column(String(16))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Block(Base):
    """One user blocking another. Hides each from the other (matches, profiles, chats)."""

    __tablename__ = "blocks"
    __table_args__ = (UniqueConstraint("blocker_id", "blocked_id", name="uq_block_pair"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    blocker_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    blocked_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
