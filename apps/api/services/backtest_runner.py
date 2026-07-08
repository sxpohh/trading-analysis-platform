"""Run TradingAgents backtest harness and serialize reports."""

from __future__ import annotations

import json
import logging
import time
from datetime import datetime
from typing import Any

from services.akshare_injection import install_akshare_routing
from services.llm_config import build_trading_config, has_llm_key

logger = logging.getLogger(__name__)

BACKTEST_AVAILABLE = False
Backtester = None
BacktestConfig = None

try:
    from tradingagents.backtest import BacktestConfig as _BacktestConfig
    from tradingagents.backtest import Backtester as _Backtester

    Backtester = _Backtester
    BacktestConfig = _BacktestConfig
    BACKTEST_AVAILABLE = True
except ImportError:
    pass


def backtest_supported() -> bool:
    return BACKTEST_AVAILABLE


def _validate_span_days(start_date: str, end_date: str, max_days: int) -> None:
    start = datetime.strptime(start_date, "%Y-%m-%d")
    end = datetime.strptime(end_date, "%Y-%m-%d")
    if end < start:
        raise ValueError("end_date 不能早于 start_date")
    if (end - start).days > max_days:
        raise ValueError(f"回测区间不能超过 {max_days} 天")


def run_backtest(
    *,
    backtest_id: str,
    tickers: list[str],
    start_date: str,
    end_date: str,
    frequency: str = "weekly",
    dry_run: bool = True,
) -> dict[str, Any]:
    if not BACKTEST_AVAILABLE or Backtester is None or BacktestConfig is None:
        raise RuntimeError("TradingAgents 回测模块未安装")

    max_days = 120 if dry_run else 60
    _validate_span_days(start_date, end_date, max_days)

    if not dry_run and not has_llm_key():
        raise RuntimeError("真实回测需配置 LLM API Key")

    if frequency not in ("weekly", "daily"):
        raise ValueError("frequency 须为 weekly 或 daily")

    started = time.monotonic()
    install_akshare_routing()
    cfg = BacktestConfig(
        tickers=tickers,
        start_date=start_date,
        end_date=end_date,
        frequency=frequency,  # type: ignore[arg-type]
        dry_run=dry_run,
        reflect_after_each_trade=not dry_run,
        walk_forward=not dry_run,
        trading_config=build_trading_config(backtest_id),
    )
    report = Backtester(config=cfg).run()
    duration = round(time.monotonic() - started, 1)
    payload = json.loads(report.model_dump_json())
    payload["meta"] = {
        "backtest_id": backtest_id,
        "tickers": tickers,
        "start_date": start_date,
        "end_date": end_date,
        "frequency": frequency,
        "dry_run": dry_run,
        "duration_sec": duration,
    }
    return {"report": payload, "duration_sec": duration}
