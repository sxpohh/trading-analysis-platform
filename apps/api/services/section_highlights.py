"""Extract scannable news items and fundamentals metrics from report sections."""

from __future__ import annotations

import re
from typing import Any

_DATE_RE = re.compile(r"(\d{4}[-/年]\d{1,2}[-/月]\d{1,2}日?)")

_METRIC_SPECS: list[tuple[str, str, list[str]]] = [
    ("pe", "市盈率 (PE)", [r"市盈率[：:\s]*([0-9.]+%?)", r"PE[：:\s]*([0-9.]+%?)", r"P/E[：:\s]*([0-9.]+%?)"]),
    ("pb", "市净率 (PB)", [r"市净率[：:\s]*([0-9.]+%?)", r"PB[：:\s]*([0-9.]+%?)"]),
    ("revenue_growth", "营收增速", [r"营收(?:同比)?(?:增长|增速)[：:\s]*([+\-]?[0-9.]+%?)", r"收入增速[：:\s]*([+\-]?[0-9.]+%?)"]),
    ("roe", "ROE", [r"ROE[：:\s]*([0-9.]+%?)", r"净资产收益率[：:\s]*([0-9.]+%?)"]),
    ("market_cap", "总市值", [r"总市值[：:\s]*([0-9.]+\s*[亿万]?(?:元|美元)?)", r"市值[：:\s]*([0-9.]+\s*[亿万]?(?:元|美元)?)"]),
]


def _normalize_date(raw: str) -> str:
    s = raw.replace("年", "-").replace("月", "-").replace("日", "").replace("/", "-")
    parts = s.split("-")
    if len(parts) == 3:
        y, m, d = parts
        return f"{y}-{int(m):02d}-{int(d):02d}"
    return raw


def _parse_news_items(markdown: str, limit: int = 3) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    for line in markdown.splitlines():
        line = line.strip()
        if not line.startswith(("-", "*")):
            continue
        body = re.sub(r"^[-*]\s+", "", line).strip()
        if len(body) < 4:
            continue
        date_match = _DATE_RE.search(body)
        date = _normalize_date(date_match.group(1)) if date_match else ""
        title = re.sub(r"\*\*", "", body)
        if date_match:
            title = title.replace(date_match.group(0), "").strip(" ：:—-|")
        title = title.strip()
        if not title:
            continue
        summary = ""
        if "：" in title:
            parts = title.split("：", 1)
            title, summary = parts[0].strip(), parts[1].strip()
        elif ": " in title:
            parts = title.split(": ", 1)
            title, summary = parts[0].strip(), parts[1].strip()
        items.append({"date": date, "title": title, "summary": summary})
        if len(items) >= limit:
            break
    return items


def _round_metric_value(value: str) -> str:
    cleaned = value.strip().replace(",", "")
    if cleaned.endswith("%"):
        num_part = cleaned[:-1]
        if "." not in num_part or len(num_part.split(".")[-1]) < 5:
            return value
        try:
            return f"{float(num_part):.2f}%"
        except ValueError:
            return value
    if "." not in cleaned or len(cleaned.split(".")[-1]) < 5:
        return value
    try:
        n = float(cleaned)
        if abs(n) >= 1000:
            return f"{n:,.2f}"
        return f"{n:.2f}" if abs(n) >= 1 else f"{n:.4f}"
    except ValueError:
        return value


def _parse_fundamentals_metrics(markdown: str) -> list[dict[str, Any]]:
    metrics: list[dict[str, Any]] = []
    for key, label, patterns in _METRIC_SPECS:
        value: str | None = None
        for pattern in patterns:
            match = re.search(pattern, markdown, re.IGNORECASE)
            if match:
                value = _round_metric_value(match.group(1).strip())
                break
        metrics.append(
            {
                "key": key,
                "label": label,
                "value": value,
                "available": value is not None,
            }
        )
    return metrics


def build_highlights(sections: dict[str, Any]) -> dict[str, Any]:
    news_block = sections.get("news") or {}
    fund_block = sections.get("fundamentals") or {}

    news_items = news_block.get("items") if isinstance(news_block, dict) else None
    if not news_items:
        news_md = news_block.get("markdown", "") if isinstance(news_block, dict) else ""
        news_items = _parse_news_items(news_md)

    fund_metrics = fund_block.get("metrics") if isinstance(fund_block, dict) else None
    if not fund_metrics:
        fund_md = fund_block.get("markdown", "") if isinstance(fund_block, dict) else ""
        fund_metrics = _parse_fundamentals_metrics(fund_md)

    return {
        "news": news_items[:3],
        "fundamentals": fund_metrics,
    }
