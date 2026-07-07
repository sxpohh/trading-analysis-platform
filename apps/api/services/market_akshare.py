"""AKShare adapter for A-share OHLCV (W-13)."""

from __future__ import annotations

import datetime
from typing import Any

from services.ticker import normalize_ticker


def is_a_share(symbol: str) -> bool:
    return symbol.upper().endswith((".SZ", ".SS"))


def _to_ak_code(symbol: str) -> str:
    return normalize_ticker(symbol).split(".")[0]


def fetch_market_akshare(ticker: str, date: str | None = None) -> dict[str, Any]:
    import akshare as ak

    symbol = normalize_ticker(ticker)
    code = _to_ak_code(symbol)

    end = datetime.date.today()
    start = end - datetime.timedelta(days=365)

    df = ak.stock_zh_a_hist(
        symbol=code,
        period="daily",
        start_date=start.strftime("%Y%m%d"),
        end_date=end.strftime("%Y%m%d"),
        adjust="qfq",
    )

    if df is None or df.empty:
        raise ValueError(f"AKShare 无 {symbol} 行情数据")

    candles: list[dict[str, Any]] = []
    for _, row in df.iterrows():
        day_raw = row.get("日期")
        if hasattr(day_raw, "strftime"):
            day = day_raw.strftime("%Y-%m-%d")
        else:
            day = str(day_raw)[:10]
        candles.append(
            {
                "time": day,
                "open": round(float(row["开盘"]), 4),
                "high": round(float(row["最高"]), 4),
                "low": round(float(row["最低"]), 4),
                "close": round(float(row["收盘"]), 4),
            }
        )

    name = symbol
    try:
        info = ak.stock_individual_info_em(symbol=code)
        if info is not None and not info.empty:
            name_row = info.loc[info["item"] == "股票简称"]
            if not name_row.empty:
                name = str(name_row.iloc[0]["value"])
    except Exception:
        pass

    last_price = candles[-1]["close"] if candles else None

    return {
        "ticker": symbol,
        "name": name,
        "currency": "CNY",
        "last_price": last_price,
        "as_of": candles[-1]["time"] if candles else None,
        "marker_date": date,
        "candles": candles[-126:],
        "source": "akshare",
    }
