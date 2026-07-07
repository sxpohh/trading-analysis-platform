def test_verdict_crud(api_client):
    from services.analyzer import analyzer_service
    from services import db as job_db

    job = analyzer_service.create_job("verdict-test-job", "AAPL", "2026-07-04")
    mock_report = {"status": "completed", "meta": {"ticker": "AAPL", "date": "2026-07-04"}}
    job.status = "completed"
    job.report = mock_report
    job_db.update_job(job.job_id, status="completed", report=mock_report)

    r = api_client.post(
        f"/reports/{job.job_id}/verdict",
        json={"verdict": "adopt", "note": "逻辑清晰"},
    )
    assert r.status_code == 200
    assert r.json()["verdict"]["verdict"] == "adopt"

    r = api_client.get(f"/reports/{job.job_id}")
    assert r.json()["verdict"]["note"] == "逻辑清晰"


def test_dashboard_endpoint(api_client):
    r = api_client.get("/dashboard")
    assert r.status_code == 200
    body = r.json()
    assert "active_jobs" in body
    assert "recent_jobs" in body
    assert "watchlist" in body
