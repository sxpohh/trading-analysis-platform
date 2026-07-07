"""Create and resolve read-only share links for reports and backtests."""

from __future__ import annotations

import secrets
from typing import Any

from services import db as job_db
from services.analyzer import analyzer_service


def create_share_link(resource_type: str, resource_id: str) -> dict[str, str]:
    if resource_type == "report":
        job = analyzer_service.get_job(resource_id)
        if not job or job.status != "completed" or not job.report:
            raise ValueError("报告未完成或不存在")
    elif resource_type == "backtest":
        row = job_db.get_backtest_row(resource_id)
        if not row or row.get("status") != "completed" or not row.get("report"):
            raise ValueError("回测未完成或不存在")
    else:
        raise ValueError("不支持的分享类型")

    token = secrets.token_urlsafe(24)
    job_db.insert_share_link(token, resource_type, resource_id)
    return {"token": token, "path": f"/s/{token}"}


def resolve_share_payload(token: str) -> dict[str, Any]:
    link = job_db.get_share_link(token)
    if not link:
        raise LookupError("分享链接无效或已失效")

    resource_type = link["resource_type"]
    resource_id = link["resource_id"]

    if resource_type == "report":
        job = analyzer_service.get_job(resource_id)
        if not job or job.status != "completed" or not job.report:
            raise LookupError("报告已不可用")
        meta = job.report.get("meta") or {}
        return {
            "type": "report",
            "resource_id": resource_id,
            "shared_at": link["created_at"],
            "ticker": meta.get("ticker") or job.ticker,
            "trade_date": meta.get("date") or job.date,
            "report": job.report_markdown,
            "data": job.report,
        }

    if resource_type == "backtest":
        row = job_db.get_backtest_row(resource_id)
        if not row or row.get("status") != "completed" or not row.get("report"):
            raise LookupError("回测已不可用")
        return {
            "type": "backtest",
            "resource_id": resource_id,
            "shared_at": link["created_at"],
            "tickers": row["tickers"],
            "start_date": row["start_date"],
            "end_date": row["end_date"],
            "frequency": row["frequency"],
            "dry_run": row["dry_run"],
            "report": row["report"],
        }

    raise LookupError("分享类型无效")
