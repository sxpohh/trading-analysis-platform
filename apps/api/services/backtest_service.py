"""Background execution for backtest jobs."""

from __future__ import annotations

import asyncio
import logging

from services import db as job_db
from services.backtest_runner import run_backtest

logger = logging.getLogger(__name__)


async def execute_backtest_job(
    backtest_id: str,
    tickers: list[str],
    start_date: str,
    end_date: str,
    frequency: str,
    dry_run: bool,
) -> None:
    job_db.update_backtest(backtest_id, status="running")
    try:
        result = await asyncio.to_thread(
            run_backtest,
            backtest_id=backtest_id,
            tickers=tickers,
            start_date=start_date,
            end_date=end_date,
            frequency=frequency,
            dry_run=dry_run,
        )
        job_db.update_backtest(
            backtest_id,
            status="completed",
            report=result["report"],
            duration_sec=result["duration_sec"],
        )
    except Exception as exc:
        logger.exception("Backtest %s failed", backtest_id)
        job_db.update_backtest(backtest_id, status="failed", error=str(exc))
