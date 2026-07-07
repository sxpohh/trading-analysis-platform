"""Batch analyze and queue endpoint tests."""


def test_batch_analyze_creates_jobs(api_client):
    r = api_client.post(
        "/analyze/batch",
        json={"tickers": ["000021.SZ", "AAPL"], "date": "2026-07-04"},
    )
    assert r.status_code == 200
    body = r.json()
    assert "batch_id" in body
    assert len(body["jobs"]) == 2
    assert body["jobs"][0]["ticker"] == "000021.SZ"


def test_queue_endpoint(api_client):
    api_client.post("/analyze", json={"ticker": "000021.SZ", "date": "2026-07-04"})
    r = api_client.get("/queue")
    assert r.status_code == 200
    body = r.json()
    assert "jobs" in body
    assert "stats" in body


def test_get_batch(api_client):
    created = api_client.post(
        "/analyze/batch",
        json={"tickers": ["AAPL"], "date": "2026-07-04"},
    ).json()
    batch_id = created["batch_id"]
    r = api_client.get(f"/batches/{batch_id}")
    assert r.status_code == 200
    assert r.json()["batch_id"] == batch_id
