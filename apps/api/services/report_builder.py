"""Build structured report JSON and Markdown export from AgentState."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from services.report_insights import build_insights
from services.section_highlights import build_highlights


def build_report_payload(
    *,
    job_id: str,
    ticker: str,
    date: str,
    final_state: Any,
    recommendation: TradeRecommendation | None,
    mode: str,
    duration_sec: float | None = None,
    llm_info: dict[str, str] | None = None,
    memory_context: dict[str, Any] | None = None,
    data_sources: list[str] | None = None,
) -> dict:
    invest = final_state.investment_debate_state
    risk = final_state.risk_debate_state

    decision = None
    if recommendation is not None:
        decision = recommendation.model_dump()

    sections = {
        "market": {"title": "市场分析", "markdown": final_state.market_report or ""},
        "sentiment": {"title": "情绪分析", "markdown": final_state.sentiment_report or ""},
        "news": {"title": "新闻分析", "markdown": final_state.news_report or ""},
        "fundamentals": {"title": "基本面分析", "markdown": final_state.fundamentals_report or ""},
        "situation_summary": {"title": "情境摘要", "markdown": final_state.situation_summary or ""},
        "investment_debate": {
            "bull": invest.bull_history,
            "bear": invest.bear_history,
            "judge": invest.judge_decision,
            "history": invest.history,
        },
        "trader_plan": {"markdown": final_state.trader_investment_plan or ""},
        "risk_debate": {
            "aggressive": risk.aggressive_history,
            "neutral": risk.neutral_history,
            "conservative": risk.conservative_history,
            "judge": risk.judge_decision,
            "history": risk.history,
        },
        "final_decision": {"markdown": final_state.final_trade_decision or ""},
    }

    markdown = build_markdown(ticker, date, sections, decision, mode, duration_sec, llm_info)

    meta: dict[str, Any] = {
        "ticker": ticker,
        "date": date,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "duration_sec": duration_sec,
        "mode": mode,
        "engine": "TradingAgents (LangGraph)",
    }
    if llm_info:
        meta.update(llm_info)
    if data_sources:
        meta["data_sources"] = data_sources

    if duration_sec is not None and mode == "live":
        est_tokens = int(duration_sec * 800)
        meta["usage"] = {
            "estimated_tokens": est_tokens,
            "estimated_cost_cny": round(est_tokens / 1_000_000 * 2.0, 4),
            "cost_note": "基于耗时粗估，非精确账单",
        }

    insights = build_insights(sections, decision)
    highlights = build_highlights(sections)

    payload: dict[str, Any] = {
        "job_id": job_id,
        "status": "completed",
        "meta": meta,
        "decision": decision,
        "sections": sections,
        "insights": insights,
        "highlights": highlights,
        "exports": {"markdown": markdown},
    }
    if memory_context is not None:
        payload["memory_context"] = memory_context
    return payload


def _format_duration(seconds: float | None) -> str:
    if seconds is None:
        return "—"
    total = int(round(seconds))
    if total < 60:
        return f"{total} 秒"
    return f"{total // 60} 分 {total % 60} 秒"


def build_markdown(
    ticker: str,
    date: str,
    sections: dict,
    decision: dict | None,
    mode: str,
    duration_sec: float | None = None,
    llm_info: dict[str, str] | None = None,
) -> str:
    duration_label = _format_duration(duration_sec)
    lines = [
        f"# {ticker} 智能分析报告",
        "",
        f"> 分析日期：{date} | 模式：{mode} | 耗时：{duration_label}",
    ]
    if llm_info and mode == "live":
        lines.append(
            f"> 模型：快速 `{llm_info.get('quick_think_llm', '—')}` · "
            f"深度 `{llm_info.get('deep_think_llm', '—')}` · "
            f"{llm_info.get('provider', '')}"
        )
    lines.append("")

    if decision:
        signal = decision.get("signal", "HOLD")
        conf = decision.get("confidence")
        conf_pct = f"{conf * 100:.0f}%" if isinstance(conf, (int, float)) else "—"
        lines.extend(
            [
                "## 综合决策",
                "",
                f"- **信号**: {signal}",
                f"- **置信度**: {conf_pct}",
                f"- **建议仓位**: {decision.get('size_fraction', '—')}",
                f"- **目标价**: {decision.get('target_price', '—')}",
                f"- **止损**: {decision.get('stop_loss', '—')}",
                "",
            ]
        )
        rationale = decision.get("rationale")
        if rationale:
            lines.extend([rationale, ""])

    for key in ("market", "sentiment", "news", "fundamentals", "situation_summary"):
        block = sections.get(key, {})
        md = block.get("markdown", "") if isinstance(block, dict) else ""
        if md:
            title = block.get("title", key)
            lines.extend([f"## {title}", "", md, ""])

    trader = sections.get("trader_plan", {}).get("markdown", "")
    if trader:
        lines.extend(["## 交易员方案", "", trader, ""])

    invest = sections.get("investment_debate", {})
    if invest.get("history"):
        lines.extend(["## 多空辩论", "", invest["history"], ""])

    risk = sections.get("risk_debate", {})
    if risk.get("history"):
        lines.extend(["## 风控辩论", "", risk["history"], ""])

    final = sections.get("final_decision", {}).get("markdown", "")
    if final:
        lines.extend(["## 风险经理终审", "", final, ""])

    lines.extend(
        [
            "---",
            "*Powered by TradingAgents · 仅供研究，不构成投资建议*",
        ]
    )
    return "\n".join(lines)
