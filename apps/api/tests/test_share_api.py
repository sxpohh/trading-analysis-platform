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


def test_share_strips_memory_context(api_client):
    from services import db as job_db
    from services.analyzer import analyzer_service

    job = analyzer_service.create_job("mem-share-job", "AAPL", "2026-07-04")
    job_db.update_job(
        job.job_id,
        status="completed",
        report={
            "status": "completed",
            "meta": {"ticker": "AAPL", "date": "2026-07-04"},
            "decision": {"signal": "HOLD"},
            "exports": {"markdown": "# mem"},
            "memory_context": {"matches": [{"text": "secret internal"}]},
        },
    )

    token = api_client.post(f"/reports/{job.job_id}/share").json()["token"]
    body = api_client.get(f"/share/{token}").json()
    assert "memory_context" not in (body.get("data") or {})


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
    assert created.json().get("expires_at")

    shared = api_client.get(f"/share/{token}")
    assert shared.status_code == 200
    assert shared.json()["type"] == "backtest"


def test_share_rejects_expired_token(api_client):
    from datetime import datetime, timedelta, timezone

    from services import db as job_db
    from services.analyzer import analyzer_service

    job = analyzer_service.create_job("expired-job", "AAPL", "2026-07-04")
    job_db.update_job(
        job.job_id,
        status="completed",
        report={
            "status": "completed",
            "meta": {"ticker": "AAPL", "date": "2026-07-04"},
            "decision": {"signal": "HOLD"},
            "exports": {"markdown": "# expired"},
        },
    )

    expired_at = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    job_db.insert_share_link("expired-token", "report", job.job_id, expires_at=expired_at)

    r = api_client.get("/share/expired-token")
    assert r.status_code == 404


def test_share_revoke_blocks_access(api_client):
    from services import db as job_db
    from services.analyzer import analyzer_service

    job = analyzer_service.create_job("revoke-job", "AAPL", "2026-07-04")
    job_db.update_job(
        job.job_id,
        status="completed",
        report={
            "status": "completed",
            "meta": {"ticker": "AAPL", "date": "2026-07-04"},
            "decision": {"signal": "HOLD"},
            "exports": {"markdown": "# revoke"},
        },
    )

    created = api_client.post(f"/reports/{job.job_id}/share")
    token = created.json()["token"]

    revoke = api_client.post(f"/share/{token}/revoke")
    assert revoke.status_code == 200

    shared = api_client.get(f"/share/{token}")
    assert shared.status_code == 404
