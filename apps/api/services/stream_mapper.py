"""Map AgentState / messages to SSE events and build report payloads."""

from __future__ import annotations

from typing import Any

from langchain_core.messages import AnyMessage, ToolMessage

PHASES: list[tuple[str, str, str]] = [
    ("market", "market_report", "市场分析"),
    ("social", "sentiment_report", "情绪分析"),
    ("news", "news_report", "新闻分析"),
    ("fundamentals", "fundamentals_report", "基本面分析"),
    ("summary", "situation_summary", "情境摘要"),
    ("research_manager", "investment_plan", "研究经理"),
    ("trader", "trader_investment_plan", "交易员"),
    ("decision", "final_trade_decision", "最终决策"),
]


class PhaseTracker:
    def __init__(self) -> None:
        self._done: set[str] = set()
        self._debate_len = 0
        self._risk_len = 0

    def phases_from_state(self, state: Any) -> list[dict]:
        events: list[dict] = []
        completed = 0

        for phase_id, field, label in PHASES:
            value = getattr(state, field, "") or ""
            if value and phase_id not in self._done:
                self._done.add(phase_id)
                completed += 1
                events.append(_phase_event(phase_id, "completed", label, completed))

        invest = state.investment_debate_state
        if invest and invest.history and len(invest.history) != self._debate_len:
            self._debate_len = len(invest.history)
            events.append(_phase_event("debate", "running", "多空辩论", completed, partial=True))

        risk = state.risk_debate_state
        if risk and risk.history and len(risk.history) != self._risk_len:
            self._risk_len = len(risk.history)
            events.append(_phase_event("risk_debate", "running", "风控辩论", completed, partial=True))

        if state.final_trade_recommendation is not None and "decision_struct" not in self._done:
            self._done.add("decision_struct")
            events.append(_phase_event("decision", "completed", "最终决策", len(PHASES)))

        return events


def _phase_event(
    phase_id: str,
    status: str,
    label: str,
    completed: int,
    *,
    partial: bool = False,
) -> dict:
    total = len(PHASES) + 2
    pct = min(95, int((completed / total) * 100)) if not partial else min(90, int((completed / total) * 100))
    return {
        "type": "phase",
        "phase_id": phase_id,
        "status": status,
        "label": label,
        "progress_pct": pct,
        "agent": label,
        "message": f"{label}{'进行中' if partial else '完成'}",
    }


def message_to_event(msg: AnyMessage) -> dict | None:
    if isinstance(msg, ToolMessage):
        content = _content_str(msg.content)
        return {
            "type": "message",
            "agent": "Tool",
            "message": content[:800] if content else "工具返回",
            "role": "tool",
        }

    content = _content_str(getattr(msg, "content", ""))
    if not content and not getattr(msg, "tool_calls", None):
        return None

    agent = getattr(msg, "name", None) or _role_label(msg)
    event: dict = {
        "type": "message",
        "agent": agent,
        "message": (content[:800] if content else "调用工具中…"),
        "role": getattr(msg, "type", "assistant"),
    }

    tool_calls = getattr(msg, "tool_calls", None) or []
    if tool_calls:
        event["tool_calls"] = [
            {"name": tc.get("name", ""), "args": tc.get("args", {})}
            for tc in tool_calls
            if isinstance(tc, dict)
        ]
        if not content:
            names = ", ".join(tc.get("name", "") for tc in tool_calls if isinstance(tc, dict))
            event["message"] = f"调用工具: {names}"

    return event


def _content_str(content: object) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and item.get("text"):
                parts.append(str(item["text"]))
        return "\n".join(parts)
    return str(content) if content else ""


def _role_label(msg: AnyMessage) -> str:
    role = getattr(msg, "type", "assistant")
    mapping = {"ai": "Assistant", "human": "User", "system": "System"}
    return mapping.get(role, "Agent")
