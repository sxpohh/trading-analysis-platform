"""API key auth and rate limiting tests."""

import pytest

from services.api_security import reset_rate_limit_state


@pytest.fixture(autouse=True)
def clear_rate_limits():
    reset_rate_limit_state()
    yield
    reset_rate_limit_state()


def _complete_job(job_id: str) -> None:
    from services import db as job_db
    from services.analyzer import analyzer_service

    job = analyzer_service.create_job(job_id, "AAPL", "2026-07-04")
    job_db.update_job(
        job.job_id,
        status="completed",
        report={
            "status": "completed",
            "meta": {"ticker": "AAPL", "date": "2026-07-04"},
            "decision": {"signal": "HOLD"},
            "exports": {"markdown": "# report"},
        },
    )


def test_auth_rejects_missing_key_when_configured(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "secret-test-key")
    r = api_client.post("/analyze", json={"ticker": "AAPL", "date": "2026-07-04"})
    assert r.status_code == 401


def test_auth_accepts_valid_key_when_configured(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "secret-test-key")
    headers = {"X-API-Key": "secret-test-key"}
    r = api_client.post(
        "/analyze",
        json={"ticker": "AAPL", "date": "2026-07-04"},
        headers=headers,
    )
    assert r.status_code == 200


def test_auth_not_required_for_health_when_configured(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "secret-test-key")
    r = api_client.get("/health")
    assert r.status_code == 200


def test_auth_not_required_for_public_share_read(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "secret-test-key")
    _complete_job("auth-share-job")
    headers = {"X-API-Key": "secret-test-key"}
    created = api_client.post("/reports/auth-share-job/share", headers=headers)
    assert created.status_code == 200
    token = created.json()["token"]

    shared = api_client.get(f"/share/{token}")
    assert shared.status_code == 200


def test_rate_limit_returns_429(api_client, monkeypatch):
    monkeypatch.setenv("RATE_LIMIT_PER_MINUTE", "2")
    for _ in range(2):
        r = api_client.post("/analyze", json={"ticker": "AAPL", "date": "2026-07-04"})
        assert r.status_code == 200

    r = api_client.post("/analyze", json={"ticker": "AAPL", "date": "2026-07-04"})
    assert r.status_code == 429
