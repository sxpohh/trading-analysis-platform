"""Build structured report JSON and Markdown export from AgentState."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from tradingagents.graph.signal_processing import TradeRecommendation


def build_report_payload(
    *,
    job_id: str,
    ticker: str,
    date: str,
    final_state: Any,
    recommendation: TradeRecommendation | None,
    mode: str,
    duration_sec: float | None = None,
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

    markdown = build_markdown(ticker, date, sections, decision, mode)

    return {
        "job_id": job_id,
        "status": "completed",
        "meta": {
            "ticker": ticker,
            "date": date,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "duration_sec": duration_sec,
            "mode": mode,
        },
        "decision": decision,
        "sections": sections,
        "exports": {"markdown": markdown},
    }


def build_markdown(
    ticker: str,
    date: str,
    sections: dict,
    decision: dict | None,
    mode: str,
) -> str:
    lines = [
        f"# {ticker} 智能分析报告",
        "",
        f"> 分析日期：{date} | 模式：{mode}",
        "",
    ]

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
