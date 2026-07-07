"""SQLite persistence for analysis jobs."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

_DB_PATH = Path(__file__).resolve().parents[1] / "data" / "app.db"


def db_path() -> Path:
    return _DB_PATH


def init_db() -> None:
    _DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS jobs (
                id TEXT PRIMARY KEY,
                ticker TEXT NOT NULL,
                trade_date TEXT NOT NULL,
                status TEXT NOT NULL,
                mode TEXT NOT NULL,
                error TEXT,
                report_json TEXT,
                created_at TEXT NOT NULL,
                completed_at TEXT,
                duration_sec REAL
            )
            """
        )
        conn.commit()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def insert_job(job_id: str, ticker: str, trade_date: str, mode: str) -> None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO jobs (id, ticker, trade_date, status, mode, created_at)
            VALUES (?, ?, ?, 'pending', ?, ?)
            """,
            (job_id, ticker, trade_date, mode, _now_iso()),
        )
        conn.commit()


def update_job(
    job_id: str,
    *,
    status: str,
    error: str | None = None,
    report: dict[str, Any] | None = None,
    duration_sec: float | None = None,
) -> None:
    with sqlite3.connect(_DB_PATH) as conn:
        if status in ("completed", "failed"):
            conn.execute(
                """
                UPDATE jobs
                SET status = ?,
                    error = COALESCE(?, error),
                    report_json = COALESCE(?, report_json),
                    completed_at = ?,
                    duration_sec = COALESCE(?, duration_sec)
                WHERE id = ?
                """,
                (
                    status,
                    error,
                    json.dumps(report, ensure_ascii=False) if report else None,
                    _now_iso(),
                    duration_sec,
                    job_id,
                ),
            )
        else:
            conn.execute(
                "UPDATE jobs SET status = ? WHERE id = ?",
                (status, job_id),
            )
        conn.commit()


def get_job_row(job_id: str) -> dict[str, Any] | None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    if row is None:
        return None
    data = dict(row)
    if data.get("report_json"):
        data["report"] = json.loads(data["report_json"])
    return data


def list_jobs(limit: int = 20, ticker: str | None = None) -> list[dict[str, Any]]:
    query = """
            SELECT id, ticker, trade_date, status, mode, created_at, completed_at,
                   duration_sec, report_json
            FROM jobs
            """
    params: list[Any] = []
    if ticker:
        query += " WHERE ticker = ?"
        params.append(ticker.upper())
    query += " ORDER BY created_at DESC LIMIT ?"
    params.append(limit)

    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(query, params).fetchall()

    result: list[dict[str, Any]] = []
    for row in rows:
        item = {
            "id": row["id"],
            "ticker": row["ticker"],
            "trade_date": row["trade_date"],
            "status": row["status"],
            "mode": row["mode"],
            "created_at": row["created_at"],
            "completed_at": row["completed_at"],
            "duration_sec": row["duration_sec"],
            "signal": _signal_from_report_json(row["report_json"]),
        }
        result.append(item)
    return result


def _signal_from_report_json(report_json: str | None) -> str | None:
    if not report_json:
        return None
    try:
        report = json.loads(report_json)
    except json.JSONDecodeError:
        return None
    decision = report.get("decision") or {}
    return decision.get("signal")
