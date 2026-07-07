"""Market OHLCV — AKShare for A-share, yfinance fallback."""

from __future__ import annotations

import datetime
from typing import Any

import yfinance as yf

from services.market_akshare import fetch_market_akshare, is_a_share
from services.ticker import normalize_ticker


def fetch_market_yfinance(ticker: str, date: str | None = None) -> dict[str, Any]:
    symbol = normalize_ticker(ticker)
    end = datetime.date.today() + datetime.timedelta(days=1)
    start = end - datetime.timedelta(days=365)

    stock = yf.Ticker(symbol)
    hist = stock.history(start=start.isoformat(), end=end.isoformat(), auto_adjust=True)

    if hist.empty:
        raise ValueError(f"无法获取 {symbol} 行情数据，请检查代码是否正确")

    candles: list[dict[str, Any]] = []
    for idx, row in hist.iterrows():
        day = idx.to_pydatetime().date().isoformat()
        candles.append(
            {
                "time": day,
                "open": round(float(row["Open"]), 4),
                "high": round(float(row["High"]), 4),
                "low": round(float(row["Low"]), 4),
                "close": round(float(row["Close"]), 4),
            }
        )

    name = symbol
    currency = "USD"
    try:
        info = stock.info or {}
        name = info.get("shortName") or info.get("longName") or symbol
        currency = info.get("currency") or currency
    except Exception:
        pass

    last_price = candles[-1]["close"] if candles else None
    as_of = candles[-1]["time"] if candles else None

    return {
        "ticker": symbol,
        "name": name,
        "currency": currency,
        "last_price": last_price,
        "as_of": as_of,
        "marker_date": date,
        "candles": candles[-126:],
        "source": "yfinance",
    }


def fetch_market(ticker: str, date: str | None = None) -> dict[str, Any]:
    symbol = normalize_ticker(ticker)
    if is_a_share(symbol):
        try:
            return fetch_market_akshare(symbol, date)
        except Exception:
            pass
    return fetch_market_yfinance(symbol, date)
