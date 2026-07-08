"""BFF proxy to Vibe-Trading sidecar (server-side auth only)."""

from __future__ import annotations

import json
import logging
import os
import re
from typing import Any
from urllib.parse import parse_qsl, urlencode

import httpx
from fastapi import HTTPException, Request
from fastapi.responses import Response, StreamingResponse

logger = logging.getLogger(__name__)

_SESSION_PATH_RE = re.compile(r"^sessions/([^/]+)")
_RUN_PATH_RE = re.compile(r"^runs/([^/]+)")
_SWARM_RUN_PATH_RE = re.compile(r"^swarm/runs/([^/]+)")


def vibe_api_url() -> str:
    return os.getenv("VIBE_API_URL", "http://127.0.0.1:8899").rstrip("/")


def vibe_sidecar_key() -> str:
    return (
        os.getenv("VIBE_API_AUTH_KEY", "").strip()
        or os.getenv("API_AUTH_KEY", "").strip()
    )


def sidecar_headers(extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = dict(extra or {})
    key = vibe_sidecar_key()
    if key:
        headers["Authorization"] = f"Bearer {key}"
    return headers


def extract_session_id(path: str) -> str | None:
    normalized = path.lstrip("/")
    match = _SESSION_PATH_RE.match(normalized)
    return match.group(1) if match else None


def extract_run_id(path: str) -> str | None:
    normalized = path.lstrip("/")
    match = _RUN_PATH_RE.match(normalized)
    return match.group(1) if match else None


def extract_swarm_run_id(path: str) -> str | None:
    normalized = path.lstrip("/")
    match = _SWARM_RUN_PATH_RE.match(normalized)
    return match.group(1) if match else None


def _user_session_id_set(user_id: str) -> set[str]:
    from services import db as job_db

    return set(job_db.list_user_vibe_session_ids(user_id))


def _user_swarm_run_id_set(user_id: str) -> set[str]:
    from services import db as job_db

    return set(job_db.list_user_swarm_run_ids(user_id))


async def _fetch_run_session_id(client: httpx.AsyncClient, run_id: str) -> str | None:
    target = f"{vibe_api_url()}/runs/{run_id}?chart_payload=summary"
    resp = await client.get(target, headers=sidecar_headers())
    if resp.status_code != 200:
        return None
    try:
        payload = resp.json()
    except (json.JSONDecodeError, TypeError):
        return None
    if not isinstance(payload, dict):
        return None
    run_context = payload.get("run_context")
    if not isinstance(run_context, dict):
        return None
    raw = run_context.get("raw_context")
    if not isinstance(raw, dict):
        return None
    session_id = raw.get("session_id")
    return session_id.strip() if isinstance(session_id, str) and session_id.strip() else None


async def _collect_allowed_run_ids(
    client: httpx.AsyncClient,
    session_ids: set[str],
) -> set[str]:
    allowed: set[str] = set()
    for session_id in session_ids:
        target = f"{vibe_api_url()}/sessions/{session_id}/messages"
        resp = await client.get(target, headers=sidecar_headers())
        if resp.status_code != 200:
            continue
        try:
            messages = resp.json()
        except (json.JSONDecodeError, TypeError):
            continue
        if not isinstance(messages, list):
            continue
        for message in messages:
            if not isinstance(message, dict):
                continue
            metadata = message.get("metadata")
            if not isinstance(metadata, dict):
                continue
            run_id = metadata.get("run_id")
            if isinstance(run_id, str) and run_id.strip():
                allowed.add(run_id.strip())
    return allowed


def _filter_sessions_payload(payload: Any, allowed: set[str]) -> Any:
    if not isinstance(payload, list):
        return payload
    return [item for item in payload if isinstance(item, dict) and item.get("session_id") in allowed]


def _filter_runs_payload(payload: Any, allowed_run_ids: set[str]) -> Any:
    if not isinstance(payload, list):
        return payload
    return [
        item
        for item in payload
        if isinstance(item, dict) and item.get("run_id") in allowed_run_ids
    ]


def _filter_swarm_runs_payload(payload: Any, allowed_ids: set[str]) -> Any:
    if not isinstance(payload, list):
        return payload
    return [item for item in payload if isinstance(item, dict) and item.get("id") in allowed_ids]


async def filter_vibe_list_response(
    user_id: str,
    path: str,
    method: str,
    content: bytes,
    content_type: str | None,
) -> bytes:
    if method != "GET" or "json" not in (content_type or "").lower():
        return content

    normalized = path.strip("/")
    if normalized not in ("sessions", "runs", "swarm/runs"):
        return content

    allowed_sessions = _user_session_id_set(user_id)
    if normalized == "sessions":
        if not allowed_sessions:
            return b"[]"
        try:
            payload = json.loads(content)
        except (json.JSONDecodeError, TypeError):
            return content
        filtered = _filter_sessions_payload(payload, allowed_sessions)
        return json.dumps(filtered, ensure_ascii=False).encode("utf-8")

    if normalized == "swarm/runs":
        allowed_swarm = _user_swarm_run_id_set(user_id)
        if not allowed_swarm:
            return b"[]"
        try:
            payload = json.loads(content)
        except (json.JSONDecodeError, TypeError):
            return content
        filtered = _filter_swarm_runs_payload(payload, allowed_swarm)
        return json.dumps(filtered, ensure_ascii=False).encode("utf-8")

    if not allowed_sessions:
        return b"[]"

    try:
        payload = json.loads(content)
    except (json.JSONDecodeError, TypeError):
        return content

    async with httpx.AsyncClient(timeout=httpx.Timeout(30.0)) as client:
        allowed_runs = await _collect_allowed_run_ids(client, allowed_sessions)
    filtered = _filter_runs_payload(payload, allowed_runs)
    return json.dumps(filtered, ensure_ascii=False).encode("utf-8")


async def verify_vibe_path_access(user_id: str, path: str, method: str) -> None:
    """Enforce research session ownership for session- and run-scoped Vibe routes."""
    from services import db as job_db

    session_id = extract_session_id(path)
    if session_id:
        row = job_db.get_research_session(user_id, session_id)
        if not row:
            raise HTTPException(status_code=403, detail="No access to this research session")
        return

    swarm_run_id = extract_swarm_run_id(path)
    if swarm_run_id:
        if not job_db.get_research_swarm_run(user_id, swarm_run_id):
            raise HTTPException(status_code=403, detail="No access to this swarm run")
        return

    run_id = extract_run_id(path)
    if run_id:
        allowed_sessions = _user_session_id_set(user_id)
        if not allowed_sessions:
            raise HTTPException(status_code=403, detail="No access to this run")
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0)) as client:
            owner_session = await _fetch_run_session_id(client, run_id)
        if not owner_session or owner_session not in allowed_sessions:
            raise HTTPException(status_code=403, detail="No access to this run")


def build_target_url(path: str, query: str) -> str:
    target = f"{vibe_api_url()}/{path.lstrip('/')}"
    if not query:
        return target
    pairs = [(k, v) for k, v in parse_qsl(query, keep_blank_values=True) if k != "api_key"]
    if pairs:
        target = f"{target}?{urlencode(pairs)}"
    return target


async def proxy_to_vibe(request: Request, path: str, user_id: str) -> Response:
    await verify_vibe_path_access(user_id, path, request.method)
    target = build_target_url(path, request.url.query)

    headers = sidecar_headers()
    accept = request.headers.get("accept")
    if accept:
        headers["Accept"] = accept
    content_type = request.headers.get("content-type")
    if content_type:
        headers["Content-Type"] = content_type

    body = await request.body()
    is_sse = "text/event-stream" in (accept or "")

    timeout = httpx.Timeout(connect=30.0, read=None, write=30.0, pool=30.0)
    client = httpx.AsyncClient(timeout=timeout)

    try:
        if is_sse:
            async def event_stream():
                try:
                    async with client.stream(
                        request.method,
                        target,
                        headers=headers,
                        content=body or None,
                    ) as resp:
                        if resp.status_code >= 400:
                            yield await resp.aread()
                            return
                        async for chunk in resp.aiter_bytes():
                            yield chunk
                finally:
                    await client.aclose()

            return StreamingResponse(event_stream(), media_type="text/event-stream")

        resp = await client.request(request.method, target, headers=headers, content=body or None)
        media = resp.headers.get("content-type")
        out_body = resp.content
        if user_id and resp.status_code == 200:
            out_body = await filter_vibe_list_response(
                user_id,
                path,
                request.method,
                out_body,
                media,
            )
        return Response(content=out_body, status_code=resp.status_code, media_type=media)
    finally:
        if not is_sse:
            await client.aclose()


def parse_created_session_id(response: Response) -> str | None:
    if response.status_code not in (200, 201):
        return None
    try:
        payload = json.loads(response.body)
    except (json.JSONDecodeError, TypeError, AttributeError):
        return None
    if isinstance(payload, dict):
        sid = payload.get("session_id") or payload.get("id")
        if isinstance(sid, str) and sid.strip():
            return sid.strip()
    return None


def auto_register_session(user_id: str, session_id: str, title: str = "") -> None:
    from services import db as job_db

    owner = job_db.get_research_session_owner(session_id)
    if owner and owner != user_id:
        return
    if job_db.get_research_session(user_id, session_id):
        return
    try:
        job_db.insert_research_session(user_id, session_id, title)
    except Exception:
        logger.exception("Failed to auto-register vibe session %s", session_id)


def parse_created_swarm_run_id(response: Response) -> str | None:
    if response.status_code not in (200, 201):
        return None
    try:
        payload = json.loads(response.body)
    except (json.JSONDecodeError, TypeError, AttributeError):
        return None
    if isinstance(payload, dict):
        run_id = payload.get("id")
        if isinstance(run_id, str) and run_id.strip():
            return run_id.strip()
    return None


def auto_register_swarm_run(user_id: str, swarm_run_id: str, preset_name: str = "") -> None:
    from services import db as job_db

    owner = job_db.get_research_swarm_run_owner(swarm_run_id)
    if owner and owner != user_id:
        return
    if job_db.get_research_swarm_run(user_id, swarm_run_id):
        return
    try:
        job_db.insert_research_swarm_run(user_id, swarm_run_id, preset_name)
    except Exception:
        logger.exception("Failed to auto-register swarm run %s", swarm_run_id)
