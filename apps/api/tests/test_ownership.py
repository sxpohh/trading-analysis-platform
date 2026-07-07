"""Resource ownership / IDOR tests."""

from services import db as job_db
from services.analyzer import analyzer_service


def _headers(key: str) -> dict[str, str]:
    return {"X-API-Key": key}


def _complete_owned_job(job_id: str, owner_key: str) -> None:
    job_db.insert_job(job_id, "AAPL", "2026-07-04", "mock", owner_key=owner_key)
    job_db.update_job(
        job_id,
        status="completed",
        report={
            "status": "completed",
            "meta": {"ticker": "AAPL", "date": "2026-07-04"},
            "decision": {"signal": "HOLD"},
            "exports": {"markdown": "# report"},
        },
    )
    analyzer_service.get_job(job_id)


def test_cross_owner_job_access_denied(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "owner-a-key")
    from services.api_security import derive_owner_key

    owner_a = derive_owner_key("owner-a-key")
    job_id = "idor-job-1"
    _complete_owned_job(job_id, owner_a)

    monkeypatch.setenv("API_KEY", "owner-b-key")
    r = api_client.get(f"/jobs/{job_id}", headers=_headers("owner-b-key"))
    assert r.status_code == 403


def test_owner_can_access_own_job(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "owner-a-key")
    from services.api_security import derive_owner_key

    owner_a = derive_owner_key("owner-a-key")
    job_id = "idor-job-2"
    _complete_owned_job(job_id, owner_a)

    r = api_client.get(f"/jobs/{job_id}", headers=_headers("owner-a-key"))
    assert r.status_code == 200
    assert r.json()["id"] == job_id


def test_cross_owner_report_and_share_denied(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "owner-a-key")
    from services.api_security import derive_owner_key

    owner_a = derive_owner_key("owner-a-key")
    job_id = "idor-job-3"
    _complete_owned_job(job_id, owner_a)

    monkeypatch.setenv("API_KEY", "owner-b-key")
    assert api_client.get(f"/reports/{job_id}", headers=_headers("owner-b-key")).status_code == 403
    assert (
        api_client.post(f"/reports/{job_id}/share", headers=_headers("owner-b-key")).status_code
        == 403
    )


def test_dev_mode_allows_access_without_owner_key(api_client, monkeypatch):
    monkeypatch.delenv("API_KEY", raising=False)
    job_id = "idor-job-dev"
    _complete_owned_job(job_id, owner_key=None)

    r = api_client.get(f"/jobs/{job_id}")
    assert r.status_code == 200


def test_cross_owner_backtest_denied(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "owner-a-key")
    from services.api_security import derive_owner_key

    owner_a = derive_owner_key("owner-a-key")
    backtest_id = "idor-bt-1"
    job_db.insert_backtest(
        backtest_id,
        ["AAPL"],
        "2026-06-01",
        "2026-06-15",
        "weekly",
        True,
        owner_key=owner_a,
    )
    job_db.update_backtest(
        backtest_id,
        status="completed",
        report={"sharpe": 1.0, "hit_rate": 0.5, "total_return": 0.01, "trades": []},
    )

    monkeypatch.setenv("API_KEY", "owner-b-key")
    r = api_client.get(f"/backtests/{backtest_id}", headers=_headers("owner-b-key"))
    assert r.status_code == 403


def test_cross_owner_watchlist_isolated(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "owner-a-key")
    assert (
        api_client.post(
            "/watchlist",
            json={"ticker": "000021.SZ", "note": "A"},
            headers=_headers("owner-a-key"),
        ).status_code
        == 201
    )

    monkeypatch.setenv("API_KEY", "owner-b-key")
    items_b = api_client.get("/watchlist", headers=_headers("owner-b-key"))
    assert items_b.status_code == 200
    assert items_b.json()["items"] == []

    monkeypatch.setenv("API_KEY", "owner-a-key")
    items_a = api_client.get("/watchlist", headers=_headers("owner-a-key"))
    assert len(items_a.json()["items"]) == 1


def test_cross_owner_cannot_delete_watchlist(api_client, monkeypatch):
    monkeypatch.setenv("API_KEY", "owner-a-key")
    api_client.post(
        "/watchlist",
        json={"ticker": "000021.SZ", "note": "A"},
        headers=_headers("owner-a-key"),
    )

    monkeypatch.setenv("API_KEY", "owner-b-key")
    r = api_client.delete("/watchlist/000021.SZ", headers=_headers("owner-b-key"))
    assert r.status_code == 404
