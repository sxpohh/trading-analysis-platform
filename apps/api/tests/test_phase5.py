"""Phase 5: preset, watchlist snapshot, ticker timeline."""


def test_analyze_accepts_preset(api_client):
    r = api_client.post(
        "/analyze",
        json={"ticker": "AAPL", "date": "2026-07-04", "preset": "quick"},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["preset"] == "quick"


def test_analyze_rejects_invalid_preset(api_client):
    r = api_client.post(
        "/analyze",
        json={"ticker": "AAPL", "date": "2026-07-04", "preset": "turbo"},
    )
    assert r.status_code == 422


def test_dashboard_watchlist_snapshot(api_client):
    from services import db as job_db
    from services.analyzer import analyzer_service

    job_db.add_watchlist("000021.SZ", "深科技")
    job = analyzer_service.create_job("snap-job", "000021.SZ", "2026-07-04", "standard")
    mock_report = {
        "status": "completed",
        "decision": {"signal": "BUY"},
        "meta": {"ticker": "000021.SZ"},
    }
    job_db.update_job(job.job_id, status="completed", report=mock_report)

    r = api_client.get("/dashboard")
    assert r.status_code == 200
    wl = r.json()["watchlist"]
    assert len(wl) >= 1
    item = next(x for x in wl if x["ticker"] == "000021.SZ")
    assert item["last_signal"] == "BUY"
    assert item["last_job_id"] == "snap-job"


def test_dashboard_watchlist_failed_job_links_to_run(api_client):
    from services import db as job_db

    job_db.add_watchlist("FAIL.SZ", "失败样例")
    job_db.insert_job("fail-job", "FAIL.SZ", "2026-07-04", "live", "standard")
    job_db.update_job("fail-job", status="failed", error="mock failure")

    r = api_client.get("/dashboard")
    assert r.status_code == 200
    item = next(x for x in r.json()["watchlist"] if x["ticker"] == "FAIL.SZ")
    assert item["last_job_id"] == "fail-job"
    assert item["last_job_status"] == "failed"
    assert item.get("last_signal") is None


def test_ticker_timeline(api_client):
    from services import db as job_db
    from services.analyzer import analyzer_service

    job = analyzer_service.create_job("tl-1", "AAPL", "2026-07-01", "deep")
    job_db.update_job(
        job.job_id,
        status="completed",
        report={"decision": {"signal": "BUY"}, "meta": {}},
    )
    job_db.save_verdict("tl-1", "adopt", "逻辑清晰")

    r = api_client.get("/tickers/AAPL/timeline")
    assert r.status_code == 200
    body = r.json()
    assert body["ticker"] == "AAPL"
    assert len(body["items"]) >= 1
    first = body["items"][0]
    assert first["signal"] == "BUY"
    assert first["verdict"] == "adopt"
    assert first["preset"] == "deep"


def test_mock_report_has_section_highlights(monkeypatch):
    import asyncio

    from services.analyzer import analyzer_service

    monkeypatch.delenv("DEEPSEEK_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)

    job = analyzer_service.create_job("hl-job", "AAPL", "2026-07-04", "standard")
    asyncio.run(analyzer_service.run_analysis(job))

    highlights = job.report.get("highlights", {})
    assert len(highlights.get("news", [])) == 3
    assert highlights["news"][0]["date"] == "2026-07-05"
    pe = next(m for m in highlights["fundamentals"] if m["key"] == "pe")
    assert pe["available"] is True
    assert pe["value"] == "28.5"

    memory = job.report.get("memory_context", {})
    assert memory.get("slots")
    assert memory["reflection"]["recent_lessons"]
