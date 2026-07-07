"""Background execution for backtest jobs."""

from __future__ import annotations

import asyncio
import logging
import os

from services import db as job_db
from services.backtest_runner import run_backtest

logger = logging.getLogger(__name__)

_MAX_CONCURRENT_DEFAULT = 2
_active_backtests = 0
_pool_lock = asyncio.Lock()


def _max_concurrent() -> int:
    return max(1, int(os.getenv("BACKTEST_MAX_CONCURRENT", str(_MAX_CONCURRENT_DEFAULT))))


def backtest_max_concurrent() -> int:
    return _max_concurrent()


def backtest_pool_has_capacity() -> bool:
    return _active_backtests < _max_concurrent()


def reset_backtest_pool() -> None:
    """Test helper."""
    global _active_backtests
    _active_backtests = 0


async def _acquire_slot() -> None:
    global _active_backtests
    while True:
        async with _pool_lock:
            if _active_backtests < _max_concurrent():
                _active_backtests += 1
                return
        await asyncio.sleep(0.05)


async def _release_slot() -> None:
    global _active_backtests
    async with _pool_lock:
        _active_backtests = max(0, _active_backtests - 1)


async def execute_backtest_job(
    backtest_id: str,
    tickers: list[str],
    start_date: str,
    end_date: str,
    frequency: str,
    dry_run: bool,
) -> None:
    await _acquire_slot()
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
    finally:
        await _release_slot()
