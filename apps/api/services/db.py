"""SQLite persistence for analysis jobs."""

from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timedelta, timezone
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
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS watchlist (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticker TEXT NOT NULL UNIQUE,
                note TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        _ensure_jobs_batch_column(conn)
        _ensure_jobs_preset_column(conn)
        _ensure_jobs_owner_key_column(conn)
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS user_verdicts (
                job_id TEXT PRIMARY KEY,
                verdict TEXT NOT NULL,
                note TEXT,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS backtests (
                id TEXT PRIMARY KEY,
                tickers_json TEXT NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT NOT NULL,
                frequency TEXT NOT NULL,
                dry_run INTEGER NOT NULL DEFAULT 1,
                status TEXT NOT NULL,
                error TEXT,
                report_json TEXT,
                created_at TEXT NOT NULL,
                completed_at TEXT,
                duration_sec REAL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS share_links (
                token TEXT PRIMARY KEY,
                resource_type TEXT NOT NULL,
                resource_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT,
                revoked INTEGER NOT NULL DEFAULT 0
            )
            """
        )
        _ensure_share_links_lifecycle(conn)
        _ensure_backtests_owner_key_column(conn)
        conn.commit()


def _ensure_jobs_batch_column(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(jobs)")}
    if "batch_id" not in cols:
        conn.execute("ALTER TABLE jobs ADD COLUMN batch_id TEXT")


def _ensure_jobs_preset_column(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(jobs)")}
    if "preset" not in cols:
        conn.execute("ALTER TABLE jobs ADD COLUMN preset TEXT NOT NULL DEFAULT 'standard'")


def _ensure_jobs_owner_key_column(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(jobs)")}
    if "owner_key" not in cols:
        conn.execute("ALTER TABLE jobs ADD COLUMN owner_key TEXT")


def _ensure_backtests_owner_key_column(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(backtests)")}
    if "owner_key" not in cols:
        conn.execute("ALTER TABLE backtests ADD COLUMN owner_key TEXT")


def _ensure_share_links_lifecycle(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(share_links)")}
    if "expires_at" not in cols:
        conn.execute("ALTER TABLE share_links ADD COLUMN expires_at TEXT")
    if "revoked" not in cols:
        conn.execute("ALTER TABLE share_links ADD COLUMN revoked INTEGER NOT NULL DEFAULT 0")

    rows = conn.execute(
        "SELECT token, created_at FROM share_links WHERE expires_at IS NULL OR expires_at = ''"
    ).fetchall()
    for token, created_at in rows:
        try:
            base = datetime.fromisoformat(created_at)
        except (TypeError, ValueError):
            base = datetime.now(timezone.utc)
        expires = (base + timedelta(days=30)).isoformat()
        conn.execute("UPDATE share_links SET expires_at = ? WHERE token = ?", (expires, token))


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def insert_job(
    job_id: str,
    ticker: str,
    trade_date: str,
    mode: str,
    preset: str = "standard",
    owner_key: str | None = None,
) -> None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO jobs (id, ticker, trade_date, status, mode, preset, owner_key, created_at)
            VALUES (?, ?, ?, 'pending', ?, ?, ?, ?)
            """,
            (job_id, ticker, trade_date, mode, preset, owner_key, _now_iso()),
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


def list_watchlist() -> list[dict[str, Any]]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT w.id, w.ticker, w.note, w.created_at,
                   (
                     SELECT MAX(j.created_at)
                     FROM jobs j
                     WHERE j.ticker = w.ticker AND j.status = 'completed'
                   ) AS last_analyzed_at,
                   (
                     SELECT j.id
                     FROM jobs j
                     WHERE j.ticker = w.ticker AND j.status = 'completed'
                     ORDER BY j.completed_at DESC, j.created_at DESC
                     LIMIT 1
                   ) AS last_job_id,
                   (
                     SELECT j.report_json
                     FROM jobs j
                     WHERE j.ticker = w.ticker AND j.status = 'completed'
                     ORDER BY j.completed_at DESC, j.created_at DESC
                     LIMIT 1
                   ) AS last_report_json
            FROM watchlist w
            ORDER BY w.created_at DESC
            """
        ).fetchall()
    result: list[dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        item["last_signal"] = _signal_from_report_json(item.pop("last_report_json", None))
        result.append(item)
    return result


def list_ticker_timeline(ticker: str, limit: int = 20) -> list[dict[str, Any]]:
    normalized = ticker.strip().upper()
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT j.id, j.ticker, j.trade_date, j.preset, j.completed_at, j.created_at,
                   j.report_json, v.verdict, v.note AS verdict_note
            FROM jobs j
            LEFT JOIN user_verdicts v ON v.job_id = j.id
            WHERE j.ticker = ? AND j.status = 'completed'
            ORDER BY COALESCE(j.completed_at, j.created_at) DESC
            LIMIT ?
            """,
            (normalized, limit),
        ).fetchall()
    result: list[dict[str, Any]] = []
    for row in rows:
        result.append(
            {
                "id": row["id"],
                "ticker": row["ticker"],
                "trade_date": row["trade_date"],
                "preset": row["preset"] or "standard",
                "completed_at": row["completed_at"],
                "created_at": row["created_at"],
                "signal": _signal_from_report_json(row["report_json"]),
                "verdict": row["verdict"],
                "verdict_note": row["verdict_note"],
            }
        )
    return result


def add_watchlist(ticker: str, note: str = "") -> dict[str, Any]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO watchlist (ticker, note, created_at)
            VALUES (?, ?, ?)
            ON CONFLICT(ticker) DO UPDATE SET note = excluded.note
            """,
            (ticker, note, _now_iso()),
        )
        conn.commit()
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT id, ticker, note, created_at FROM watchlist WHERE ticker = ?",
            (ticker,),
        ).fetchone()
    return dict(row) if row else {"ticker": ticker, "note": note}


def set_job_batch(job_id: str, batch_id: str) -> None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute("UPDATE jobs SET batch_id = ? WHERE id = ?", (batch_id, job_id))
        conn.commit()


def list_active_jobs(limit: int = 50) -> list[dict[str, Any]]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT id, ticker, trade_date, status, mode, batch_id, created_at
            FROM jobs
            WHERE status IN ('queued', 'running', 'pending')
            ORDER BY created_at ASC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def list_jobs_by_batch(batch_id: str) -> list[dict[str, Any]]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT id, ticker, trade_date, status, mode, batch_id, created_at,
                   completed_at, duration_sec, report_json
            FROM jobs
            WHERE batch_id = ?
            ORDER BY created_at ASC
            """,
            (batch_id,),
        ).fetchall()

    result: list[dict[str, Any]] = []
    for row in rows:
        result.append(
            {
                "id": row["id"],
                "ticker": row["ticker"],
                "trade_date": row["trade_date"],
                "status": row["status"],
                "mode": row["mode"],
                "batch_id": row["batch_id"],
                "created_at": row["created_at"],
                "completed_at": row["completed_at"],
                "duration_sec": row["duration_sec"],
                "signal": _signal_from_report_json(row["report_json"]),
            }
        )
    return result


def remove_watchlist(ticker: str) -> bool:
    with sqlite3.connect(_DB_PATH) as conn:
        cur = conn.execute("DELETE FROM watchlist WHERE ticker = ?", (ticker.upper(),))
        conn.commit()
        return cur.rowcount > 0


def save_verdict(job_id: str, verdict: str, note: str = "") -> dict[str, Any]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO user_verdicts (job_id, verdict, note, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(job_id) DO UPDATE SET
                verdict = excluded.verdict,
                note = excluded.note,
                updated_at = excluded.updated_at
            """,
            (job_id, verdict, note, _now_iso()),
        )
        conn.commit()
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT job_id, verdict, note, updated_at FROM user_verdicts WHERE job_id = ?",
            (job_id,),
        ).fetchone()
    return dict(row) if row else {"job_id": job_id, "verdict": verdict, "note": note}


def get_verdict(job_id: str) -> dict[str, Any] | None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT job_id, verdict, note, updated_at FROM user_verdicts WHERE job_id = ?",
            (job_id,),
        ).fetchone()
    return dict(row) if row else None


def list_recent_completed(limit: int = 5) -> list[dict[str, Any]]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT j.id, j.ticker, j.trade_date, j.status, j.created_at, j.duration_sec,
                   j.report_json, v.verdict, v.note
            FROM jobs j
            LEFT JOIN user_verdicts v ON v.job_id = j.id
            WHERE j.status = 'completed'
            ORDER BY j.created_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()

    result: list[dict[str, Any]] = []
    for row in rows:
        result.append(
            {
                "id": row["id"],
                "ticker": row["ticker"],
                "trade_date": row["trade_date"],
                "status": row["status"],
                "created_at": row["created_at"],
                "duration_sec": row["duration_sec"],
                "signal": _signal_from_report_json(row["report_json"]),
                "verdict": row["verdict"],
                "verdict_note": row["note"],
            }
        )
    return result


def insert_backtest(
    backtest_id: str,
    tickers: list[str],
    start_date: str,
    end_date: str,
    frequency: str,
    dry_run: bool,
    owner_key: str | None = None,
) -> None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO backtests (
                id, tickers_json, start_date, end_date, frequency, dry_run, status, owner_key, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)
            """,
            (
                backtest_id,
                json.dumps(tickers, ensure_ascii=False),
                start_date,
                end_date,
                frequency,
                1 if dry_run else 0,
                owner_key,
                _now_iso(),
            ),
        )
        conn.commit()


def update_backtest(
    backtest_id: str,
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
                UPDATE backtests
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
                    backtest_id,
                ),
            )
        else:
            conn.execute("UPDATE backtests SET status = ? WHERE id = ?", (status, backtest_id))
        conn.commit()


def get_backtest_row(backtest_id: str) -> dict[str, Any] | None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute("SELECT * FROM backtests WHERE id = ?", (backtest_id,)).fetchone()
    if row is None:
        return None
    data = dict(row)
    data["tickers"] = json.loads(data.pop("tickers_json"))
    data["dry_run"] = bool(data["dry_run"])
    if data.get("report_json"):
        data["report"] = json.loads(data["report_json"])
    return data


def list_backtests(limit: int = 20) -> list[dict[str, Any]]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT id, tickers_json, start_date, end_date, frequency, dry_run,
                   status, created_at, completed_at, duration_sec, report_json
            FROM backtests
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()

    result: list[dict[str, Any]] = []
    for row in rows:
        summary = None
        if row["report_json"]:
            try:
                report = json.loads(row["report_json"])
                summary = {
                    "sharpe": report.get("sharpe"),
                    "hit_rate": report.get("hit_rate"),
                    "total_return": report.get("total_return"),
                    "trade_count": len(report.get("trades") or []),
                }
            except json.JSONDecodeError:
                summary = None
        result.append(
            {
                "id": row["id"],
                "tickers": json.loads(row["tickers_json"]),
                "start_date": row["start_date"],
                "end_date": row["end_date"],
                "frequency": row["frequency"],
                "dry_run": bool(row["dry_run"]),
                "status": row["status"],
                "created_at": row["created_at"],
                "completed_at": row["completed_at"],
                "duration_sec": row["duration_sec"],
                "summary": summary,
            }
        )
    return result


def insert_share_link(
    token: str,
    resource_type: str,
    resource_id: str,
    *,
    expires_at: str | None = None,
) -> str:
    created = _now_iso()
    if expires_at is None:
        expires_at = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO share_links (token, resource_type, resource_id, created_at, expires_at, revoked)
            VALUES (?, ?, ?, ?, ?, 0)
            """,
            (token, resource_type, resource_id, created, expires_at),
        )
        conn.commit()
    return expires_at


def revoke_share_link(token: str) -> bool:
    with sqlite3.connect(_DB_PATH) as conn:
        cur = conn.execute(
            "UPDATE share_links SET revoked = 1 WHERE token = ? AND revoked = 0",
            (token,),
        )
        conn.commit()
        return cur.rowcount > 0


def get_share_link(token: str) -> dict[str, Any] | None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute("SELECT * FROM share_links WHERE token = ?", (token,)).fetchone()
    return dict(row) if row else None
