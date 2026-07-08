"""Security regression tests from adversarial review."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from main import app
from services import db as job_db
from services.analyzer import analyzer_service
from services.api_security import derive_owner_key, user_owner_key


@pytest.fixture(autouse=True)
def _fresh_db(tmp_path, monkeypatch):
    db_file = tmp_path / "sec.db"
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-pytest-only")
    monkeypatch.setattr(job_db, "_DB_PATH", db_file)
    job_db.init_db()
    yield


def _jwt_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _register(email: str) -> str:
    client = TestClient(app)
    res = client.post(
        "/auth/register",
        json={"email": email, "password": "password123"},
    )
    assert res.status_code == 200
    return res.json()["access_token"]


def test_query_api_key_respects_owner_on_list_jobs(monkeypatch):
    monkeypatch.setenv("API_KEY", "shared-key")
    owner = derive_owner_key("shared-key")
    job_db.insert_job("job-a", "AAPL", "2026-07-04", "mock", owner_key=owner)
    analyzer_service.get_job("job-a")

    client = TestClient(app)
    r = client.get("/jobs?api_key=shared-key")
    assert r.status_code == 200
    assert len(r.json()["jobs"]) == 1


def test_jwt_owner_isolates_jobs(monkeypatch):
    monkeypatch.setenv("API_KEY", "legacy-key")
    token_a = _register("alice@test.com")
    token_b = _register("bob@test.com")
    owner_a = user_owner_key(job_db.get_user_by_email("alice@test.com")["id"])
    job_db.insert_job("jwt-job", "AAPL", "2026-07-04", "mock", owner_key=owner_a)
    analyzer_service.get_job("jwt-job")

    client = TestClient(app)
    ok = client.get("/jobs/jwt-job", headers=_jwt_headers(token_a))
    assert ok.status_code == 200
    denied = client.get("/jobs/jwt-job", headers=_jwt_headers(token_b))
    assert denied.status_code == 403


def test_research_session_squatting_blocked():
    token_a = _register("owner@test.com")
    token_b = _register("other@test.com")
    client = TestClient(app)

    created = client.post(
        "/research/sessions",
        json={"vibe_session_id": "sess-squat-1", "title": "Mine"},
        headers=_jwt_headers(token_a),
    )
    assert created.status_code == 201

    hijack = client.post(
        "/research/sessions",
        json={"vibe_session_id": "sess-squat-1", "title": "Theirs"},
        headers=_jwt_headers(token_b),
    )
    assert hijack.status_code == 403


def test_vibe_bff_requires_auth():
    client = TestClient(app)
    assert client.get("/vibe/sessions").status_code == 401


def test_vibe_health_public_without_auth(monkeypatch):
    calls: list[str] = []

    async def fake_proxy(request, path, user_id):
        calls.append(path)
        from fastapi.responses import JSONResponse

        return JSONResponse({"status": "ok"})

    monkeypatch.setattr("services.vibe_proxy.proxy_to_vibe", fake_proxy)
    client = TestClient(app)
    res = client.get("/vibe/health")
    assert res.status_code == 200
    assert calls == ["health"]


def test_vibe_sessions_list_filtered_by_research_mapping(monkeypatch):
    import json as json_mod

    token_a = _register("alice-sess@test.com")
    token_b = _register("bob-sess@test.com")
    client = TestClient(app)

    client.post(
        "/research/sessions",
        json={"vibe_session_id": "sess-alice-1", "title": "Alice"},
        headers=_jwt_headers(token_a),
    )
    client.post(
        "/research/sessions",
        json={"vibe_session_id": "sess-bob-1", "title": "Bob"},
        headers=_jwt_headers(token_b),
    )

    sidecar_sessions = [
        {"session_id": "sess-alice-1", "title": "Alice", "status": "active"},
        {"session_id": "sess-bob-1", "title": "Bob", "status": "active"},
        {"session_id": "sess-orphan", "title": "Orphan", "status": "active"},
    ]

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def request(self, method, url, headers=None, content=None):
            class R:
                status_code = 200
                content = json_mod.dumps(sidecar_sessions).encode()
                headers = {"content-type": "application/json"}

            return R()

        async def aclose(self):
            pass

    monkeypatch.setattr("services.vibe_proxy.httpx.AsyncClient", FakeClient)

    res_a = client.get("/vibe/sessions", headers=_jwt_headers(token_a))
    assert res_a.status_code == 200
    ids_a = {row["session_id"] for row in res_a.json()}
    assert ids_a == {"sess-alice-1"}

    res_b = client.get("/vibe/sessions", headers=_jwt_headers(token_b))
    assert res_b.status_code == 200
    ids_b = {row["session_id"] for row in res_b.json()}
    assert ids_b == {"sess-bob-1"}


def test_vibe_run_detail_denied_for_other_user(monkeypatch):
    import json as json_mod

    token_a = _register("alice-run@test.com")
    token_b = _register("bob-run@test.com")
    client = TestClient(app)

    client.post(
        "/research/sessions",
        json={"vibe_session_id": "sess-run-a", "title": "Alice run"},
        headers=_jwt_headers(token_a),
    )

    run_payload = {
        "run_id": "run-1",
        "status": "success",
        "run_context": {"raw_context": {"session_id": "sess-run-a"}},
    }

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def get(self, url, headers=None):
            class R:
                status_code = 200

                def json(self):
                    return run_payload

            return R()

        async def request(self, method, url, headers=None, content=None):
            class R:
                status_code = 200
                content = json_mod.dumps(run_payload).encode()
                headers = {"content-type": "application/json"}

            return R()

        async def aclose(self):
            pass

    monkeypatch.setattr("services.vibe_proxy.httpx.AsyncClient", FakeClient)

    ok = client.get("/vibe/runs/run-1", headers=_jwt_headers(token_a))
    assert ok.status_code == 200

    denied = client.get("/vibe/runs/run-1", headers=_jwt_headers(token_b))
    assert denied.status_code == 403


def test_vibe_swarm_runs_list_filtered(monkeypatch):
    import json as json_mod

    token_a = _register("alice-swarm@test.com")
    client = TestClient(app)

    user_id = job_db.get_user_by_email("alice-swarm@test.com")["id"]
    job_db.insert_research_swarm_run(user_id, "swarm-a", "desk")

    sidecar = [
        {"id": "swarm-a", "preset_name": "desk", "status": "completed"},
        {"id": "swarm-b", "preset_name": "desk", "status": "completed"},
    ]

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

        async def request(self, method, url, headers=None, content=None):
            class R:
                status_code = 200
                content = json_mod.dumps(sidecar).encode()
                headers = {"content-type": "application/json"}

            return R()

        async def aclose(self):
            pass

    monkeypatch.setattr("services.vibe_proxy.httpx.AsyncClient", FakeClient)

    res = client.get("/vibe/swarm/runs", headers=_jwt_headers(token_a))
    assert res.status_code == 200
    ids = {row["id"] for row in res.json()}
    assert ids == {"swarm-a"}
