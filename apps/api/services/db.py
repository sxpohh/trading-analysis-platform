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
        _ensure_jobs_events_column(conn)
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
        _ensure_watchlist_owner_key_column(conn)
        _ensure_user_verdicts_owner_key_column(conn)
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
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                display_name TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS research_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                vibe_session_id TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_research_sessions_user ON research_sessions(user_id)"
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS research_swarm_runs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                swarm_run_id TEXT NOT NULL UNIQUE,
                preset_name TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_research_swarm_runs_user ON research_swarm_runs(user_id)"
        )
        conn.commit()


def _ensure_jobs_events_column(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(jobs)")}
    if "events_json" not in cols:
        conn.execute("ALTER TABLE jobs ADD COLUMN events_json TEXT")


def save_job_events(job_id: str, events: list[dict[str, Any]]) -> None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            "UPDATE jobs SET events_json = ? WHERE id = ?",
            (json.dumps(events, ensure_ascii=False), job_id),
        )
        conn.commit()


def get_job_events(job_id: str) -> list[dict[str, Any]]:
    with sqlite3.connect(_DB_PATH) as conn:
        row = conn.execute("SELECT events_json FROM jobs WHERE id = ?", (job_id,)).fetchone()
    if not row or not row[0]:
        return []
    try:
        data = json.loads(row[0])
        return data if isinstance(data, list) else []
    except json.JSONDecodeError:
        return []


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


def _ensure_watchlist_owner_key_column(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(watchlist)")}
    if "owner_key" in cols:
        return
    conn.execute(
        """
        CREATE TABLE watchlist_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticker TEXT NOT NULL,
            note TEXT,
            owner_key TEXT,
            created_at TEXT NOT NULL,
            UNIQUE(owner_key, ticker)
        )
        """
    )
    conn.execute(
        """
        INSERT INTO watchlist_new (id, ticker, note, owner_key, created_at)
        SELECT id, ticker, note, NULL, created_at FROM watchlist
        """
    )
    conn.execute("DROP TABLE watchlist")
    conn.execute("ALTER TABLE watchlist_new RENAME TO watchlist")


def _ensure_user_verdicts_owner_key_column(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(user_verdicts)")}
    if "owner_key" not in cols:
        conn.execute("ALTER TABLE user_verdicts ADD COLUMN owner_key TEXT")


def _owner_filter(owner_key: str | None, column: str = "owner_key") -> tuple[str, list[Any]]:
    if owner_key is None:
        return "", []
    return f" AND {column} = ?", [owner_key]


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


def list_jobs(
    limit: int = 20,
    ticker: str | None = None,
    owner_key: str | None = None,
) -> list[dict[str, Any]]:
    query = """
            SELECT id, ticker, trade_date, status, mode, created_at, completed_at,
                   duration_sec, report_json
            FROM jobs
            WHERE 1=1
            """
    params: list[Any] = []
    if ticker:
        query += " AND ticker = ?"
        params.append(ticker.upper())
    owner_clause, owner_params = _owner_filter(owner_key, "owner_key")
    query += owner_clause
    params.extend(owner_params)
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


def list_watchlist(owner_key: str | None = None) -> list[dict[str, Any]]:
    owner_clause, owner_params = _owner_filter(owner_key, "w.owner_key")
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            f"""
            SELECT w.id, w.ticker, w.note, w.created_at, w.owner_key,
                   (
                     SELECT MAX(j.created_at)
                     FROM jobs j
                     WHERE j.ticker = w.ticker AND j.status = 'completed'
                   ) AS last_analyzed_at,
                   (
                     SELECT j.id
                     FROM jobs j
                     WHERE j.ticker = w.ticker
                     ORDER BY j.created_at DESC
                     LIMIT 1
                   ) AS last_job_id,
                   (
                     SELECT j.status
                     FROM jobs j
                     WHERE j.ticker = w.ticker
                     ORDER BY j.created_at DESC
                     LIMIT 1
                   ) AS last_job_status,
                   (
                     SELECT j.report_json
                     FROM jobs j
                     WHERE j.ticker = w.ticker AND j.status = 'completed'
                     ORDER BY j.completed_at DESC, j.created_at DESC
                     LIMIT 1
                   ) AS last_report_json
            FROM watchlist w
            WHERE 1=1{owner_clause}
            ORDER BY w.created_at DESC
            """,
            owner_params,
        ).fetchall()
    result: list[dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        item["last_signal"] = _signal_from_report_json(item.pop("last_report_json", None))
        result.append(item)
    return result


def list_ticker_timeline(
    ticker: str,
    limit: int = 20,
    owner_key: str | None = None,
) -> list[dict[str, Any]]:
    normalized = ticker.strip().upper()
    owner_clause, owner_params = _owner_filter(owner_key, "j.owner_key")
    verdict_owner = ""
    verdict_params: list[Any] = []
    if owner_key is not None:
        verdict_owner = " AND v.owner_key = ?"
        verdict_params = [owner_key]
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            f"""
            SELECT j.id, j.ticker, j.trade_date, j.preset, j.completed_at, j.created_at,
                   j.report_json, v.verdict, v.note AS verdict_note
            FROM jobs j
            LEFT JOIN user_verdicts v ON v.job_id = j.id{verdict_owner}
            WHERE j.ticker = ? AND j.status = 'completed'{owner_clause}
            ORDER BY COALESCE(j.completed_at, j.created_at) DESC
            LIMIT ?
            """,
            [normalized, *verdict_params, *owner_params, limit],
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


def get_watchlist_item(ticker: str, owner_key: str | None = None) -> dict[str, Any] | None:
    owner_clause, owner_params = _owner_filter(owner_key, "owner_key")
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            f"SELECT id, ticker, note, owner_key, created_at FROM watchlist WHERE ticker = ?{owner_clause}",
            [ticker.upper(), *owner_params],
        ).fetchone()
    return dict(row) if row else None


def add_watchlist(
    ticker: str,
    note: str = "",
    owner_key: str | None = None,
) -> dict[str, Any]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO watchlist (ticker, note, owner_key, created_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(owner_key, ticker) DO UPDATE SET note = excluded.note
            """,
            (ticker, note, owner_key, _now_iso()),
        )
        conn.commit()
        conn.row_factory = sqlite3.Row
        if owner_key is None:
            row = conn.execute(
                "SELECT id, ticker, note, created_at FROM watchlist WHERE ticker = ? AND owner_key IS NULL",
                (ticker,),
            ).fetchone()
        else:
            row = conn.execute(
                "SELECT id, ticker, note, created_at FROM watchlist WHERE ticker = ? AND owner_key = ?",
                (ticker, owner_key),
            ).fetchone()
    return dict(row) if row else {"ticker": ticker, "note": note}


def set_job_batch(job_id: str, batch_id: str) -> None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute("UPDATE jobs SET batch_id = ? WHERE id = ?", (batch_id, job_id))
        conn.commit()


def list_active_jobs(limit: int = 50, owner_key: str | None = None) -> list[dict[str, Any]]:
    owner_clause, owner_params = _owner_filter(owner_key, "owner_key")
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            f"""
            SELECT id, ticker, trade_date, status, mode, batch_id, created_at
            FROM jobs
            WHERE status IN ('queued', 'running', 'pending'){owner_clause}
            ORDER BY created_at ASC
            LIMIT ?
            """,
            [*owner_params, limit],
        ).fetchall()
    return [dict(r) for r in rows]


def fail_stale_running_jobs(error: str) -> int:
    """Mark orphaned running/pending jobs as failed (e.g. after API restart)."""
    with sqlite3.connect(_DB_PATH) as conn:
        cur = conn.execute(
            """
            UPDATE jobs
            SET status = 'failed',
                error = ?,
                completed_at = datetime('now')
            WHERE status IN ('running', 'pending')
            """,
            (error,),
        )
        conn.commit()
        return cur.rowcount


def list_queued_job_ids(limit: int = 500) -> list[str]:
    with sqlite3.connect(_DB_PATH) as conn:
        rows = conn.execute(
            """
            SELECT id FROM jobs
            WHERE status = 'queued'
            ORDER BY created_at ASC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [str(row[0]) for row in rows]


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


def remove_watchlist(ticker: str, owner_key: str | None = None) -> bool:
    owner_clause, owner_params = _owner_filter(owner_key, "owner_key")
    with sqlite3.connect(_DB_PATH) as conn:
        cur = conn.execute(
            f"DELETE FROM watchlist WHERE ticker = ?{owner_clause}",
            [ticker.upper(), *owner_params],
        )
        conn.commit()
        return cur.rowcount > 0


def save_verdict(
    job_id: str,
    verdict: str,
    note: str = "",
    owner_key: str | None = None,
) -> dict[str, Any]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO user_verdicts (job_id, verdict, note, owner_key, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(job_id) DO UPDATE SET
                verdict = excluded.verdict,
                note = excluded.note,
                owner_key = excluded.owner_key,
                updated_at = excluded.updated_at
            """,
            (job_id, verdict, note, owner_key, _now_iso()),
        )
        conn.commit()
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT job_id, verdict, note, updated_at FROM user_verdicts WHERE job_id = ?",
            (job_id,),
        ).fetchone()
    return dict(row) if row else {"job_id": job_id, "verdict": verdict, "note": note}


def get_verdict(job_id: str, owner_key: str | None = None) -> dict[str, Any] | None:
    owner_clause, owner_params = _owner_filter(owner_key, "owner_key")
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            f"SELECT job_id, verdict, note, updated_at FROM user_verdicts WHERE job_id = ?{owner_clause}",
            [job_id, *owner_params],
        ).fetchone()
    return dict(row) if row else None


def list_recent_completed(limit: int = 5, owner_key: str | None = None) -> list[dict[str, Any]]:
    owner_clause, owner_params = _owner_filter(owner_key, "j.owner_key")
    verdict_owner = ""
    verdict_params: list[Any] = []
    if owner_key is not None:
        verdict_owner = " AND v.owner_key = ?"
        verdict_params = [owner_key]
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            f"""
            SELECT j.id, j.ticker, j.trade_date, j.status, j.created_at, j.duration_sec,
                   j.report_json, v.verdict, v.note
            FROM jobs j
            LEFT JOIN user_verdicts v ON v.job_id = j.id{verdict_owner}
            WHERE j.status = 'completed'{owner_clause}
            ORDER BY j.created_at DESC
            LIMIT ?
            """,
            [*verdict_params, *owner_params, limit],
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


def list_backtests(limit: int = 20, owner_key: str | None = None) -> list[dict[str, Any]]:
    owner_clause, owner_params = _owner_filter(owner_key, "owner_key")
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            f"""
            SELECT id, tickers_json, start_date, end_date, frequency, dry_run,
                   status, created_at, completed_at, duration_sec, report_json
            FROM backtests
            WHERE 1=1{owner_clause}
            ORDER BY created_at DESC
            LIMIT ?
            """,
            [*owner_params, limit],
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


def insert_user(user_id: str, email: str, password_hash: str, display_name: str) -> None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO users (id, email, password_hash, display_name, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, email, password_hash, display_name, _now_iso()),
        )
        conn.commit()


def get_user_by_email(email: str) -> dict[str, Any] | None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    return dict(row) if row else None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return dict(row) if row else None


def insert_research_session(user_id: str, vibe_session_id: str, title: str = "") -> int:
    with sqlite3.connect(_DB_PATH) as conn:
        cur = conn.execute(
            """
            INSERT INTO research_sessions (user_id, vibe_session_id, title, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (user_id, vibe_session_id, title, _now_iso()),
        )
        conn.commit()
        return int(cur.lastrowid)


def get_research_session_owner(vibe_session_id: str) -> str | None:
    with sqlite3.connect(_DB_PATH) as conn:
        row = conn.execute(
            "SELECT user_id FROM research_sessions WHERE vibe_session_id = ?",
            (vibe_session_id,),
        ).fetchone()
    return str(row[0]) if row else None


def list_research_sessions(user_id: str, limit: int = 50) -> list[dict[str, Any]]:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            """
            SELECT * FROM research_sessions
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()
    return [dict(row) for row in rows]


def get_research_session(user_id: str, vibe_session_id: str) -> dict[str, Any] | None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            """
            SELECT * FROM research_sessions
            WHERE user_id = ? AND vibe_session_id = ?
            """,
            (user_id, vibe_session_id),
        ).fetchone()
    return dict(row) if row else None


def list_user_vibe_session_ids(user_id: str, limit: int = 200) -> list[str]:
    rows = list_research_sessions(user_id, limit=limit)
    return [str(row["vibe_session_id"]) for row in rows if row.get("vibe_session_id")]


def insert_research_swarm_run(user_id: str, swarm_run_id: str, preset_name: str = "") -> int:
    with sqlite3.connect(_DB_PATH) as conn:
        cur = conn.execute(
            """
            INSERT INTO research_swarm_runs (user_id, swarm_run_id, preset_name, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (user_id, swarm_run_id, preset_name, _now_iso()),
        )
        conn.commit()
        return int(cur.lastrowid)


def get_research_swarm_run_owner(swarm_run_id: str) -> str | None:
    with sqlite3.connect(_DB_PATH) as conn:
        row = conn.execute(
            "SELECT user_id FROM research_swarm_runs WHERE swarm_run_id = ?",
            (swarm_run_id,),
        ).fetchone()
    return str(row[0]) if row else None


def list_user_swarm_run_ids(user_id: str, limit: int = 200) -> list[str]:
    with sqlite3.connect(_DB_PATH) as conn:
        rows = conn.execute(
            """
            SELECT swarm_run_id FROM research_swarm_runs
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()
    return [str(row[0]) for row in rows if row[0]]


def get_research_swarm_run(user_id: str, swarm_run_id: str) -> dict[str, Any] | None:
    with sqlite3.connect(_DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            """
            SELECT * FROM research_swarm_runs
            WHERE user_id = ? AND swarm_run_id = ?
            """,
            (user_id, swarm_run_id),
        ).fetchone()
    return dict(row) if row else None
