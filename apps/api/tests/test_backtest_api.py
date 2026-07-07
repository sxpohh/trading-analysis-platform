"""Backtest API endpoints."""

from services.backtest_service import reset_backtest_pool


def test_create_backtest_returns_id(api_client, monkeypatch):
    from services import db as job_db

    async def fake_execute(*_args, **_kwargs):
        return None

    monkeypatch.setattr("services.backtest_service.execute_backtest_job", fake_execute)

    r = api_client.post(
        "/backtests",
        json={
            "tickers": ["AAPL"],
            "start_date": "2026-06-01",
            "end_date": "2026-06-15",
            "frequency": "weekly",
            "dry_run": True,
        },
    )
    assert r.status_code == 200
    body = r.json()
    assert body["id"]
    assert body["status"] == "pending"
    row = job_db.get_backtest_row(body["id"])
    assert row is not None


def test_list_and_get_backtest(api_client, monkeypatch):
    from services import db as job_db

    async def fake_execute(*_args, **_kwargs):
        return None

    monkeypatch.setattr("services.backtest_service.execute_backtest_job", fake_execute)

    created = api_client.post(
        "/backtests",
        json={
            "tickers": ["AAPL"],
            "start_date": "2026-06-01",
            "end_date": "2026-06-15",
            "dry_run": True,
        },
    ).json()
    backtest_id = created["id"]
    job_db.update_backtest(
        backtest_id,
        status="completed",
        report={
            "sharpe": 1.2,
            "hit_rate": 0.5,
            "total_return": 0.03,
            "trades": [],
            "meta": {},
        },
        duration_sec=4.5,
    )

    listed = api_client.get("/backtests").json()
    assert any(x["id"] == backtest_id for x in listed["backtests"])

    detail = api_client.get(f"/backtests/{backtest_id}").json()
    assert detail["status"] == "completed"
    assert detail["report"]["sharpe"] == 1.2


def test_backtest_rejects_invalid_frequency(api_client, monkeypatch):
    async def fake_execute(*_args, **_kwargs):
        return None

    monkeypatch.setattr("services.backtest_service.execute_backtest_job", fake_execute)
    r = api_client.post(
        "/backtests",
        json={
            "tickers": ["AAPL"],
            "start_date": "2026-06-01",
            "end_date": "2026-06-15",
            "frequency": "monthly",
        },
    )
    assert r.status_code == 422


def test_backtest_pool_returns_429_when_full(api_client, monkeypatch):
    import services.backtest_service as bs

    reset_backtest_pool()
    monkeypatch.setenv("BACKTEST_MAX_CONCURRENT", "1")
    bs._active_backtests = 1

    payload = {
        "tickers": ["AAPL"],
        "start_date": "2026-06-01",
        "end_date": "2026-06-15",
        "dry_run": True,
    }
    r = api_client.post("/backtests", json=payload)
    assert r.status_code == 429

    reset_backtest_pool()
