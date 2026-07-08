"""Inject AKShare routing into TradingAgents dataflows (W-13)."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Callable

from services.akshare_config import akshare_feature_enabled, akshare_master_enabled
from services.market_akshare import is_a_share

logger = logging.getLogger(__name__)

_PATCHED_ATTR = "_akshare_routing_installed"
_ACTIVE_PATCHES: list[str] = []


def akshare_routing_enabled() -> bool:
    return akshare_master_enabled()


def get_active_akshare_patches() -> list[str]:
    return list(_ACTIVE_PATCHES)


def _route_a_share(
    ticker: str,
    a_share_fn: Callable[..., str],
    original_fn: Callable[..., str],
    *args: Any,
    **kwargs: Any,
) -> str:
    if is_a_share(ticker):
        return a_share_fn(*args, **kwargs)
    return original_fn(*args, **kwargs)


def _register_patch(name: str) -> None:
    if name not in _ACTIVE_PATCHES:
        _ACTIVE_PATCHES.append(name)


def install_akshare_routing() -> bool:
    """Patch TradingAgents dataflows so A-share tickers use AKShare."""
    if not akshare_routing_enabled():
        logger.info("AKShare tool routing disabled via AKSHARE_TOOLS_ENABLED")
        return False

    try:
        import tradingagents.dataflows.yfinance as yf_flow
        import tradingagents.dataflows.news as news_flow
    except ImportError:
        logger.warning("tradingagents not installed; skip AKShare routing")
        return False

    if getattr(yf_flow, _PATCHED_ATTR, False):
        return True

    from services import akshare_dataflows as ak_flow

    originals: dict[str, Callable[..., Any]] = {
        "resolve_history": yf_flow._resolve_history_with_cache,
        "dividends": yf_flow.get_dividends_splits,
        "fundamentals": yf_flow.get_fundamentals,
        "income": yf_flow.get_income_statement,
        "balance": yf_flow.get_balance_sheet,
        "cashflow": yf_flow.get_cashflow,
        "analyst_ratings": yf_flow.get_analyst_ratings,
        "institutional_holders": yf_flow.get_institutional_holders,
        "short_interest": yf_flow.get_short_interest,
        "insider_transactions": yf_flow.get_insider_transactions,
        "fetch_news": news_flow.fetch_news,
    }

    def routed_resolve_history(symbol: str, curr_date_dt: datetime) -> tuple[str, Any, list[str]]:
        if is_a_share(symbol):
            return ak_flow.resolve_a_share_history(symbol, curr_date_dt)
        return originals["resolve_history"](symbol, curr_date_dt)

    def routed_dividends_splits(ticker: str, start_date: str, end_date: str) -> str:
        return _route_a_share(
            ticker,
            ak_flow.get_a_share_dividends_splits,
            originals["dividends"],
            ticker,
            start_date,
            end_date,
        )

    def routed_fundamentals(ticker: str, curr_date: str | None = None) -> str:
        return _route_a_share(
            ticker,
            ak_flow.get_a_share_fundamentals,
            originals["fundamentals"],
            ticker,
            curr_date,
        )

    def routed_income_statement(
        ticker: str,
        freq: str = "quarterly",
        curr_date: str | None = None,
    ) -> str:
        if is_a_share(ticker) and akshare_feature_enabled("statements"):
            return ak_flow.get_a_share_income_statement(ticker, freq, curr_date)
        return originals["income"](ticker, freq, curr_date)

    def routed_balance_sheet(
        ticker: str,
        freq: str = "quarterly",
        curr_date: str | None = None,
    ) -> str:
        if is_a_share(ticker) and akshare_feature_enabled("statements"):
            return ak_flow.get_a_share_balance_sheet(ticker, freq, curr_date)
        return originals["balance"](ticker, freq, curr_date)

    def routed_cashflow(
        ticker: str,
        freq: str = "quarterly",
        curr_date: str | None = None,
    ) -> str:
        if is_a_share(ticker) and akshare_feature_enabled("statements"):
            return ak_flow.get_a_share_cashflow(ticker, freq, curr_date)
        return originals["cashflow"](ticker, freq, curr_date)

    def routed_analyst_ratings(ticker: str, curr_date: str | None = None) -> str:
        if is_a_share(ticker) and akshare_feature_enabled("holders"):
            return ak_flow.get_a_share_analyst_ratings(ticker, curr_date)
        return originals["analyst_ratings"](ticker, curr_date)

    def routed_institutional_holders(ticker: str, curr_date: str | None = None) -> str:
        if is_a_share(ticker) and akshare_feature_enabled("holders"):
            return ak_flow.get_a_share_institutional_holders(ticker, curr_date)
        return originals["institutional_holders"](ticker, curr_date)

    def routed_short_interest(ticker: str, curr_date: str | None = None) -> str:
        if is_a_share(ticker) and akshare_feature_enabled("holders"):
            return ak_flow.get_a_share_short_interest(ticker, curr_date)
        return originals["short_interest"](ticker, curr_date)

    def routed_insider_transactions(ticker: str, curr_date: str | None = None) -> str:
        if is_a_share(ticker) and akshare_feature_enabled("holders"):
            return ak_flow.get_a_share_insider_transactions(ticker, curr_date)
        return originals["insider_transactions"](ticker, curr_date)

    def routed_fetch_news(ticker: str, start_date: str, end_date: str) -> str:
        if is_a_share(ticker) and akshare_feature_enabled("news"):
            ak_result = ak_flow.get_a_share_news(ticker, start_date, end_date)
            if ak_result.lstrip().startswith("##"):
                return ak_result
        return originals["fetch_news"](ticker, start_date, end_date)

    yf_flow._resolve_history_with_cache = routed_resolve_history
    yf_flow.get_dividends_splits = routed_dividends_splits
    yf_flow.get_fundamentals = routed_fundamentals
    yf_flow.get_income_statement = routed_income_statement
    yf_flow.get_balance_sheet = routed_balance_sheet
    yf_flow.get_cashflow = routed_cashflow
    yf_flow.get_analyst_ratings = routed_analyst_ratings
    yf_flow.get_institutional_holders = routed_institutional_holders
    yf_flow.get_short_interest = routed_short_interest
    yf_flow.get_insider_transactions = routed_insider_transactions
    news_flow.fetch_news = routed_fetch_news
    setattr(yf_flow, _PATCHED_ATTR, True)

    _ACTIVE_PATCHES.clear()
    _register_patch("market")
    _register_patch("dividends")
    _register_patch("fundamentals")
    if akshare_feature_enabled("statements"):
        _register_patch("statements")
    if akshare_feature_enabled("news"):
        _register_patch("news")
    if akshare_feature_enabled("holders"):
        _register_patch("holders")

    logger.info("AKShare routing installed for A-share tool dataflows: %s", _ACTIVE_PATCHES)
    return True
