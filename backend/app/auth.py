from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import get_db
from .models import AuthSessionModel, UserModel

PASSWORD_ITERATIONS = 260_000
SESSION_DURATION = timedelta(days=7)


def hash_password(password: str) -> tuple[str, str, int]:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_ITERATIONS,
    )
    return salt.hex(), digest.hex(), PASSWORD_ITERATIONS


def verify_password(user: UserModel, password: str) -> bool:
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        bytes.fromhex(user.password_salt),
        user.password_iterations,
    )
    return hmac.compare_digest(digest.hex(), user.password_hash)


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_session(db: Session, user_id: str) -> tuple[str, AuthSessionModel]:
    token = secrets.token_urlsafe(32)
    session = AuthSessionModel(
        token_hash=token_digest(token),
        user_id=user_id,
        expires_at=datetime.now(timezone.utc) + SESSION_DURATION,
    )
    db.add(session)
    db.commit()
    return token, session


def revoke_session(db: Session, token: str) -> None:
    session = db.get(AuthSessionModel, token_digest(token))
    if session:
        db.delete(session)
        db.commit()


def bearer_token(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="请先登录",
        )
    return authorization.removeprefix("Bearer ").strip()


def get_current_user(
    authorization: Annotated[str | None, Header()] = None,
    db: Session = Depends(get_db),
) -> UserModel:
    token = bearer_token(authorization)
    session = db.get(AuthSessionModel, token_digest(token))
    if not session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="登录状态已失效",
        )
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= datetime.now(timezone.utc):
        db.delete(session)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="登录状态已过期",
        )
    user = db.scalar(select(UserModel).where(UserModel.id == session.user_id))
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户不存在",
        )
    return user
