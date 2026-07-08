"""Auth endpoint tests."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def _fresh_db(tmp_path, monkeypatch):
    db_file = tmp_path / "test.db"
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-for-pytest-only")
    import services.db as job_db

    monkeypatch.setattr(job_db, "_DB_PATH", db_file)
    job_db.init_db()
    yield


def test_register_and_login():
    reg = client.post(
        "/auth/register",
        json={"email": "alice@test.com", "password": "password123", "display_name": "Alice"},
    )
    assert reg.status_code == 200
    body = reg.json()
    assert body["user"]["email"] == "alice@test.com"
    assert body["access_token"]

    login = client.post(
        "/auth/login",
        json={"email": "alice@test.com", "password": "password123"},
    )
    assert login.status_code == 200
    assert login.json()["access_token"]

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {body['access_token']}"})
    assert me.status_code == 200
    assert me.json()["user"]["display_name"] == "Alice"


def test_duplicate_register():
    payload = {"email": "dup@test.com", "password": "password123"}
    assert client.post("/auth/register", json=payload).status_code == 200
    assert client.post("/auth/register", json=payload).status_code == 409


def test_research_session_requires_auth():
    assert client.get("/research/sessions").status_code == 401


def test_research_session_mapping():
    reg = client.post(
        "/auth/register",
        json={"email": "bob@test.com", "password": "password123"},
    )
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    created = client.post(
        "/research/sessions",
        json={"vibe_session_id": "abc123session", "title": "Test chat"},
        headers=headers,
    )
    assert created.status_code == 201

    dup = client.post(
        "/research/sessions",
        json={"vibe_session_id": "abc123session", "title": "Test chat"},
        headers=headers,
    )
    assert dup.status_code == 200

    listed = client.get("/research/sessions", headers=headers)
    assert listed.status_code == 200
    sessions = listed.json()["sessions"]
    assert len(sessions) == 1
    assert sessions[0]["vibe_session_id"] == "abc123session"
