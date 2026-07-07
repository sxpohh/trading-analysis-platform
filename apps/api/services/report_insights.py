"""Extract thesis, evidence, and counter-thesis for decision UI."""

from __future__ import annotations

import re
from typing import Any


def _first_claim(text: str, max_len: int = 160) -> str | None:
    if not text or not text.strip():
        return None
    cleaned = re.sub(r"[#*`>\-\n]+", " ", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not cleaned:
        return None
    for sep in ("。", "！", "？", ". ", "；"):
        if sep in cleaned:
            part = cleaned.split(sep)[0].strip()
            if len(part) >= 8:
                cleaned = part + (sep if sep in "。！？；" else "")
                break
    if len(cleaned) > max_len:
        cleaned = cleaned[: max_len - 1].rstrip() + "…"
    return cleaned


def build_insights(sections: dict[str, Any], decision: dict[str, Any] | None) -> dict[str, Any]:
    evidence: list[dict[str, str]] = []

    support_sources = [
        ("market", "市场技术面", "support"),
        ("fundamentals", "基本面", "support"),
        ("news", "新闻面", "neutral"),
        ("sentiment", "情绪面", "neutral"),
    ]
    for key, label, polarity in support_sources:
        block = sections.get(key) or {}
        md = block.get("markdown", "") if isinstance(block, dict) else ""
        claim = _first_claim(md)
        if claim:
            evidence.append({"source": key, "label": label, "claim": claim, "polarity": polarity})

    invest = sections.get("investment_debate") or {}
    bear_text = invest.get("bear") or invest.get("history") or ""
    counter = _first_claim(bear_text)

    risk = sections.get("risk_debate") or {}
    if not counter:
        counter = _first_claim(risk.get("conservative") or risk.get("history") or "")

    thesis = None
    if decision:
        thesis = decision.get("rationale") or decision.get("thesis")
    if not thesis:
        summary = sections.get("situation_summary") or {}
        thesis = _first_claim(summary.get("markdown", "") if isinstance(summary, dict) else "")

    return {
        "thesis": thesis,
        "counter_thesis": counter,
        "evidence": evidence[:6],
    }
