"""Share link API."""


def test_create_and_resolve_report_share(api_client):
    from services import db as job_db
    from services.analyzer import analyzer_service

    job = analyzer_service.create_job("share-job", "AAPL", "2026-07-04")
    mock_report = {
        "status": "completed",
        "meta": {"ticker": "AAPL", "date": "2026-07-04", "mode": "mock"},
        "decision": {"signal": "HOLD"},
        "exports": {"markdown": "# AAPL report"},
    }
    job_db.update_job(job.job_id, status="completed", report=mock_report)

    created = api_client.post("/reports/share-job/share")
    assert created.status_code == 200
    token = created.json()["token"]

    shared = api_client.get(f"/share/{token}")
    assert shared.status_code == 200
    body = shared.json()
    assert body["type"] == "report"
    assert body["ticker"] == "AAPL"
    assert body["report"]


def test_share_rejects_incomplete_report(api_client):
    from services.analyzer import analyzer_service

    job = analyzer_service.create_job("pending-job", "AAPL", "2026-07-04")
    r = api_client.post(f"/reports/{job.job_id}/share")
    assert r.status_code == 400


def test_create_and_resolve_backtest_share(api_client):
    from services import db as job_db

    job_db.insert_backtest("bt-share", ["AAPL"], "2026-06-01", "2026-06-15", "weekly", True)
    job_db.update_backtest(
        "bt-share",
        status="completed",
        report={"sharpe": 1.1, "trades": [], "total_return": 0.02},
    )

    created = api_client.post("/backtests/bt-share/share")
    assert created.status_code == 200
    token = created.json()["token"]

    shared = api_client.get(f"/share/{token}")
    assert shared.status_code == 200
    assert shared.json()["type"] == "backtest"
