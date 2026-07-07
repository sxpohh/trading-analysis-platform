import services.db as db


def test_save_and_load_job():
    db.insert_job("j1", "000021.SZ", "2026-07-04", "mock")
    db.update_job(
        "j1",
        status="completed",
        report={"job_id": "j1", "status": "completed"},
        duration_sec=10.0,
    )
    row = db.get_job_row("j1")
    assert row is not None
    assert row["status"] == "completed"
    assert row["ticker"] == "000021.SZ"
    assert row["duration_sec"] == 10.0

    listed = db.list_jobs()
    assert len(listed) == 1
    assert listed[0]["id"] == "j1"
