"""API key auth and in-memory rate limiting."""

from __future__ import annotations

import hashlib
import logging
import os
import re
import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import HTTPException
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

logger = logging.getLogger(__name__)

PUBLIC_PATHS = frozenset({"/health", "/docs", "/openapi.json", "/redoc", "/auth/register", "/auth/login"})
MUTATING_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})

SENSITIVE_READ_PREFIXES = (
    "/reports/",
    "/jobs",
    "/backtests",
    "/dashboard",
    "/watchlist",
    "/queue",
    "/batches/",
    "/stream/",
    "/tickers/",
)

RATE_LIMITED = (
    (re.compile(r"^/analyze$"), "POST"),
    (re.compile(r"^/analyze/batch$"), "POST"),
    (re.compile(r"^/backtests$"), "POST"),
    (re.compile(r"^/reports/[^/]+/share$"), "POST"),
    (re.compile(r"^/backtests/[^/]+/share$"), "POST"),
    (re.compile(r"^/auth/register$"), "POST"),
    (re.compile(r"^/auth/login$"), "POST"),
)

_rate_lock = Lock()
_rate_buckets: dict[str, deque[float]] = defaultdict(deque)
_warned_no_api_key = False


def get_configured_api_key() -> str | None:
    key = os.getenv("API_KEY", "").strip()
    return key or None


def rate_limit_per_minute() -> int:
    raw = os.getenv("RATE_LIMIT_PER_MINUTE", "30").strip()
    try:
        return max(1, int(raw))
    except ValueError:
        return 30


def _is_share_public(path: str, method: str) -> bool:
    return method == "GET" and path.startswith("/share/") and not path.endswith("/revoke")


def _is_market_public(path: str, method: str) -> bool:
    return method == "GET" and path.startswith("/market/")


def route_requires_auth(method: str, path: str) -> bool:
    if path in PUBLIC_PATHS:
        return False
    if path.startswith("/auth/register") or path.startswith("/auth/login"):
        return False
    if path.startswith("/research/"):
        return False
    if path.startswith("/vibe/"):
        return False
    if _is_share_public(path, method) or _is_market_public(path, method):
        return False
    if method in MUTATING_METHODS:
        return True
    if method != "GET":
        return False
    return any(path == prefix.rstrip("/") or path.startswith(prefix) for prefix in SENSITIVE_READ_PREFIXES)


def _provided_api_key(request: Request) -> str:
    provided = request.headers.get("x-api-key", "").strip()
    if not provided:
        provided = request.query_params.get("api_key", "").strip()
    return provided


def _jwt_user_from_request(request: Request) -> dict[str, str] | None:
    from services.auth import user_from_token

    auth = request.headers.get("authorization", "").strip()
    if not auth.lower().startswith("bearer "):
        return None
    token = auth[7:].strip()
    if not token:
        return None
    try:
        return user_from_token(token)
    except HTTPException:
        return None


def route_is_rate_limited(method: str, path: str) -> bool:
    return any(pattern.match(path) and method == allowed for pattern, allowed in RATE_LIMITED)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


def _is_local_client(request: Request) -> bool:
    host = request.client.host if request.client else ""
    return host in ("127.0.0.1", "::1", "localhost", "testclient", "testserver")


def _check_rate_limit(request: Request) -> JSONResponse | None:
    method = request.method
    path = request.url.path
    if not route_is_rate_limited(method, path):
        return None

    limit = rate_limit_per_minute()
    window = 60.0
    now = time.monotonic()
    key = f"{_client_ip(request)}:{method}:{path}"

    with _rate_lock:
        bucket = _rate_buckets[key]
        while bucket and now - bucket[0] > window:
            bucket.popleft()
        if len(bucket) >= limit:
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded"})
        bucket.append(now)
    return None


def _check_api_key(request: Request) -> JSONResponse | None:
    global _warned_no_api_key

    method = request.method
    path = request.url.path
    if not route_requires_auth(method, path):
        return None

    configured = get_configured_api_key()
    if configured is None:
        if not _is_local_client(request):
            if not _warned_no_api_key:
                logger.warning("API_KEY is not set; allowing requests (set API_KEY in production)")
                _warned_no_api_key = True
        return None

    if _jwt_user_from_request(request) is not None:
        return None

    provided = _provided_api_key(request)
    if provided != configured:
        return JSONResponse(status_code=401, content={"detail": "Invalid or missing API key"})
    return None


class SecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        limited = _check_rate_limit(request)
        if limited is not None:
            return limited

        denied = _check_api_key(request)
        if denied is not None:
            return denied

        return await call_next(request)


def reset_rate_limit_state() -> None:
    """Test helper."""
    with _rate_lock:
        _rate_buckets.clear()


def derive_owner_key(api_key: str) -> str:
    """Stable owner id from API key (stored on resources, never the raw key)."""
    digest = hashlib.sha256(api_key.encode("utf-8")).hexdigest()
    return f"key:{digest[:32]}"


def user_owner_key(user_id: str) -> str:
    return f"user:{user_id}"


def owner_key_from_request(request: Request) -> str | None:
    """Owner key for the authenticated caller, or None when auth is disabled."""
    user = _jwt_user_from_request(request)
    if user:
        return user_owner_key(user["id"])

    configured = get_configured_api_key()
    if configured is None:
        return None
    provided = _provided_api_key(request)
    if provided != configured:
        return None
    return derive_owner_key(provided)


def creation_owner_key(request: Request) -> str | None:
    """Owner key to persist on new resources (only when API_KEY is configured)."""
    return owner_key_from_request(request)


def check_resource_access(request: Request, resource_owner_key: str | None) -> None:
    """Deny cross-owner access when a resource has an owner_key."""
    if not resource_owner_key:
        return
    caller = owner_key_from_request(request)
    if caller is None:
        if get_configured_api_key() is None:
            return
        raise HTTPException(status_code=401, detail="Authentication required")
    if caller != resource_owner_key:
        raise HTTPException(status_code=403, detail="Access denied")
