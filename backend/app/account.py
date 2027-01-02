"""Account deletion with a grace period.

Request → profile hidden + timestamp. A later sign-in (or POST /me/restore) cancels it.
A daily cron purges accounts whose grace period has passed: Cognito user, S3 media,
and every row that references them.
"""

import logging
from datetime import UTC, datetime, timedelta

import boto3
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app import storage
from app.config import get_settings
from app.models import (
    Block,
    Connection,
    Feedback,
    Message,
    NativePushToken,
    PushSubscription,
    Report,
    User,
    now,
)

log = logging.getLogger(__name__)


def as_utc(dt: datetime) -> datetime:
    """SQLite hands back naive datetimes; they were stored as UTC."""
    return dt if dt.tzinfo else dt.replace(tzinfo=UTC)


def request_deletion(db: Session, user: User) -> None:
    user.deletion_requested_at = now()
    if user.worker_profile:
        user.worker_profile.is_visible = False
    if user.customer_profile:
        user.customer_profile.is_active = False
    db.commit()


def restore_account(db: Session, user: User) -> None:
    user.deletion_requested_at = None
    if user.worker_profile:
        user.worker_profile.is_visible = True
    if user.customer_profile:
        user.customer_profile.is_active = True
    db.commit()


def scheduled_for(user: User):
    if not user.deletion_requested_at:
        return None
    return as_utc(user.deletion_requested_at) + timedelta(days=get_settings().deletion_grace_days)


def _delete_cognito_user(sub: str) -> None:
    st = get_settings()
    if not st.cognito_user_pool_id:
        return
    client = boto3.client(
        "cognito-idp",
        region_name=st.cognito_region,
        aws_access_key_id=st.media_aws_access_key_id or None,
        aws_secret_access_key=st.media_aws_secret_access_key or None,
    )
    try:
        client.admin_delete_user(UserPoolId=st.cognito_user_pool_id, Username=sub)
    except client.exceptions.UserNotFoundException:
        pass


def delete_app_data(db: Session, user: User) -> None:
    """Hard-delete one account's Kaam data, keeping its Cognito login. Order matters (FKs)."""
    conn_ids = [
        c.id
        for c in db.query(Connection)
        .filter((Connection.worker_id == user.id) | (Connection.customer_id == user.id))
        .all()
    ]
    if conn_ids:
        db.query(Message).filter(Message.connection_id.in_(conn_ids)).delete(
            synchronize_session=False
        )
        db.query(Report).filter(Report.connection_id.in_(conn_ids)).delete(
            synchronize_session=False
        )
        db.query(Connection).filter(Connection.id.in_(conn_ids)).delete(synchronize_session=False)
    db.query(Message).filter(Message.sender_id == user.id).delete(synchronize_session=False)
    db.query(Report).filter(
        (Report.reporter_id == user.id) | (Report.reported_user_id == user.id)
    ).delete(synchronize_session=False)
    db.query(Feedback).filter(Feedback.user_id == user.id).delete(synchronize_session=False)
    db.query(PushSubscription).filter(PushSubscription.user_id == user.id).delete(
        synchronize_session=False
    )
    db.query(NativePushToken).filter(NativePushToken.user_id == user.id).delete(
        synchronize_session=False
    )
    db.query(Block).filter((Block.blocker_id == user.id) | (Block.blocked_id == user.id)).delete(
        synchronize_session=False
    )
    db.query(User).filter(User.referred_by_id == user.id).update(
        {User.referred_by_id: None}, synchronize_session=False
    )
    for m in list(user.media):
        try:
            storage.delete_object(m.s3_key)
        except Exception:  # noqa: BLE001 - keep purging
            log.exception("could not delete media %s", m.s3_key)
    db.delete(user)  # cascades profiles + media rows
    db.commit()


def purge_user(db: Session, user: User) -> None:
    """Hard-delete one account everywhere."""
    sub = user.cognito_sub
    delete_app_data(db, user)
    _delete_cognito_user(sub)


def is_preview_phone(phone: str | None) -> bool:
    return bool(phone) and phone in get_settings().preview_phone_list


def start_preview_over_on_new_login(db: Session, user: User, issued_at: int) -> None:
    """Preview accounts start over on every new sign-in: wipe the account and answer as for a
    brand-new user (404). A sign-in while the install step is pending is the laptop-to-phone
    handoff, so the account is kept. The first sign-in seen (the one that created the account)
    and further requests in a known session change nothing.
    """
    seen = user.preview_login_iat
    if seen is not None and issued_at <= seen:
        return
    if seen is not None and not user.install_pending:
        delete_app_data(db, user)
        raise HTTPException(status.HTTP_404_NOT_FOUND, "user not registered; call POST /me")
    user.preview_login_iat = issued_at
    db.commit()


def purge_due(db: Session) -> list[str]:
    cutoff = now() - timedelta(days=get_settings().deletion_grace_days)
    due = db.query(User).filter(User.deletion_requested_at <= cutoff).all()
    purged = []
    for u in due:
        purge_user(db, u)
        purged.append(u.id)
    return purged
