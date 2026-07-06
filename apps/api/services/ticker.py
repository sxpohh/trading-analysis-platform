"""Ticker and trade-date normalization for A-share / HK / US symbols."""

from __future__ import annotations

import datetime
import re

_A_SHARE_6 = re.compile(r"^\d{6}$")


def normalize_ticker(raw: str) -> str:
    """Normalize user input to a Yahoo-compatible ticker."""
    value = raw.strip().upper()
    if not value:
        raise ValueError("ticker 不能为空")

    if _A_SHARE_6.fullmatch(value):
        if value.startswith(("5", "6", "9")):
            return f"{value}.SS"
        return f"{value}.SZ"

    if value.endswith((".SS", ".SZ", ".HK")):
        return value

    # Bare HK codes like 0700 -> 0700.HK
    if value.isdigit() and len(value) <= 5:
        return f"{value.zfill(4)}.HK" if len(value) < 4 else f"{value}.HK"

    return value


def normalize_trade_date(date_value: str) -> str:
    """Validate trade date; reject future dates."""
    parsed = datetime.date.fromisoformat(date_value)
    today = datetime.date.today()
    if parsed > today:
        raise ValueError(f"分析日期不能晚于今天: {date_value}")
    return parsed.strftime("%Y-%m-%d")


DEFAULT_TICKER = "000021.SZ"
