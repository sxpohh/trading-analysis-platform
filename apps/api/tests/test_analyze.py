import asyncio

import pytest
from fastapi.testclient import TestClient

from main import app
from services.analyzer import analyzer_service


@pytest.fixture
def api_client(monkeypatch):
    async def noop_run(_job):
        return

    monkeypatch.setattr(analyzer_service, "run_analysis", noop_run)
    with TestClient(app) as client:
        yield client


def test_analyze_returns_job_id(api_client):
    r = api_client.post("/analyze", json={"ticker": "000021.SZ", "date": "2026-07-04"})
    assert r.status_code == 200
    body = r.json()
    assert "job_id" in body
    assert body["ticker"] == "000021.SZ"
    assert body["date"] == "2026-07-04"


def test_report_pending_before_complete(api_client):
    created = api_client.post("/analyze", json={"ticker": "AAPL", "date": "2026-07-04"}).json()
    job_id = created["job_id"]
    r = api_client.get(f"/reports/{job_id}")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] in ("pending", "running", "completed")
    if body["status"] != "completed":
        assert body["report"] is None


def test_list_jobs_endpoint(api_client):
    api_client.post("/analyze", json={"ticker": "000021.SZ", "date": "2026-07-04"})
    r = api_client.get("/jobs")
    assert r.status_code == 200
    body = r.json()
    assert "jobs" in body
    assert len(body["jobs"]) >= 1
    assert "signal" in body["jobs"][0]


def test_get_job_endpoint(api_client):
    created = api_client.post("/analyze", json={"ticker": "AAPL", "date": "2026-07-04"}).json()
    job_id = created["job_id"]
    r = api_client.get(f"/jobs/{job_id}")
    assert r.status_code == 200
    body = r.json()
    assert body["id"] == job_id
    assert body["ticker"] == "AAPL"


def test_mock_analysis_completes_with_report(monkeypatch):
    monkeypatch.delenv("DEEPSEEK_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)

    job = analyzer_service.create_job("test-mock-job", "000021.SZ", "2026-07-04")
    asyncio.run(analyzer_service.run_analysis(job))

    assert job.status == "completed"
    assert job.report is not None
    assert job.report_markdown


def test_mock_run_populates_sse_events(monkeypatch):
    monkeypatch.delenv("DEEPSEEK_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)

    job = analyzer_service.create_job("test-events-job", "AAPL", "2026-07-04")
    asyncio.run(analyzer_service.run_analysis(job))

    types = {e["type"] for e in job.events}
    assert "phase" in types
    assert "complete" in types
