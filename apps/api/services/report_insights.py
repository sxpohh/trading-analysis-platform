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
        "confidence_explanation": _build_confidence_explanation(sections, decision, evidence),
    }


def _build_confidence_explanation(
    sections: dict[str, Any],
    decision: dict[str, Any] | None,
    evidence: list[dict[str, str]],
) -> str:
    factors: list[str] = []
    count = len(evidence)
    if count >= 3:
        factors.append(f"证据覆盖 {count} 个维度")
    elif count > 0:
        factors.append(f"仅覆盖 {count} 个证据维度")
    else:
        factors.append("可用证据较少")

    invest = sections.get("investment_debate") or {}
    if invest.get("history") or invest.get("judge"):
        factors.append("已完成多空辩论")
    else:
        factors.append("辩论链不完整")

    conf = decision.get("confidence") if decision else None
    if isinstance(conf, (int, float)):
        if conf >= 0.7:
            factors.append("多空观点相对一致")
        elif conf <= 0.4:
            factors.append("多空分歧较大")
        else:
            factors.append("多空观点部分一致")

    return "；".join(factors) + "。置信度为模型综合估计，非精确概率。"
