"""JWT auth and password hashing for user accounts."""

from __future__ import annotations

import hashlib
import os
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from starlette.requests import Request

from services import db as user_db

_bearer = HTTPBearer(auto_error=False)

_PBKDF2_ITERATIONS = 120_000


def jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET_KEY", "").strip()
    if secret:
        return secret
    env = os.getenv("ENVIRONMENT", "").strip().lower()
    if env in ("production", "prod") or os.getenv("REQUIRE_JWT_SECRET", "").strip().lower() in (
        "1",
        "true",
        "yes",
        "on",
    ):
        raise RuntimeError("JWT_SECRET_KEY must be set in production")
    return "dev-insecure-jwt-secret-change-me"


def jwt_expire_hours() -> int:
    raw = os.getenv("JWT_EXPIRE_HOURS", "168").strip()
    try:
        return max(1, int(raw))
    except ValueError:
        return 168


def hash_password(password: str) -> str:
    if len(password) < 8:
        raise ValueError("password must be at least 8 characters")
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        _PBKDF2_ITERATIONS,
    )
    return f"{salt}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, digest_hex = stored.split("$", 1)
    except ValueError:
        return False
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        _PBKDF2_ITERATIONS,
    )
    return secrets.compare_digest(digest.hex(), digest_hex)


def create_access_token(user_id: str, email: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=jwt_expire_hours())).timestamp()),
    }
    return jwt.encode(payload, jwt_secret(), algorithm="HS256")


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(token, jwt_secret(), algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from exc


def register_user(email: str, password: str, display_name: str = "") -> dict[str, Any]:
    normalized = email.strip().lower()
    if not normalized or "@" not in normalized:
        raise HTTPException(status_code=400, detail="Invalid email")
    if user_db.get_user_by_email(normalized):
        raise HTTPException(status_code=409, detail="Email already registered")
    try:
        password_hash = hash_password(password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    user_id = uuid.uuid4().hex
    name = (display_name or normalized.split("@")[0]).strip()[:64]
    user_db.insert_user(user_id, normalized, password_hash, name)
    token = create_access_token(user_id, normalized)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user_id, "email": normalized, "display_name": name},
    }


def login_user(email: str, password: str) -> dict[str, Any]:
    normalized = email.strip().lower()
    row = user_db.get_user_by_email(normalized)
    if not row or not verify_password(password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(row["id"], row["email"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": row["id"],
            "email": row["email"],
            "display_name": row["display_name"],
        },
    }


def user_from_token(token: str) -> dict[str, str]:
    payload = decode_access_token(token)
    user_id = str(payload.get("sub", "")).strip()
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    row = user_db.get_user_by_id(user_id)
    if not row:
        raise HTTPException(status_code=401, detail="User not found")
    return {
        "id": row["id"],
        "email": row["email"],
        "display_name": row["display_name"],
    }


def _token_from_request(request: Request) -> str:
    auth = request.headers.get("authorization", "").strip()
    if auth.lower().startswith("bearer "):
        return auth[7:].strip()
    return ""


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> dict[str, str]:
    token = ""
    if credentials and credentials.scheme.lower() == "bearer":
        token = credentials.credentials.strip()
    if not token:
        token = _token_from_request(request)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user_from_token(token)


def authenticate_request(request: Request) -> dict[str, str]:
    """Sync helper for route handlers that receive Request directly."""
    token = _token_from_request(request)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user_from_token(token)
