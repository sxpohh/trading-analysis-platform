"""Build read-only memory retrieval and reflection lesson context for reports."""

from __future__ import annotations

from typing import Any

_REFLECTOR_VERSION = "reflector-v1"

MEMORY_SLOTS: list[tuple[str, str, str]] = [
    ("bull", "bull_memory", "多头研究员"),
    ("bear", "bear_memory", "空头研究员"),
    ("invest_judge", "invest_judge_memory", "研究经理"),
    ("trader", "trader_memory", "交易员"),
    ("risk_manager", "risk_manager_memory", "风控经理"),
]


def _truncate(text: str, limit: int = 280) -> str:
    cleaned = (text or "").strip()
    if len(cleaned) <= limit:
        return cleaned
    return cleaned[: limit - 1].rstrip() + "…"


def _serialize_match(match: dict[str, Any]) -> dict[str, Any]:
    return {
        "situation": _truncate(match.get("matched_situation", "")),
        "lesson": _truncate(match.get("recommendation", ""), 360),
        "similarity": round(float(match.get("similarity_score", 0)), 3),
        "metadata": match.get("metadata") or {},
    }


def _collect_recent_reflections(graph: Any, limit: int = 4) -> list[dict[str, Any]]:
    lessons: list[dict[str, Any]] = []
    for key, attr, label in MEMORY_SLOTS:
        memory = getattr(graph, attr, None)
        if memory is None:
            continue
        metadata_list = getattr(memory, "metadata", []) or []
        recommendations = getattr(memory, "recommendations", []) or []
        for idx, meta in enumerate(metadata_list):
            if not isinstance(meta, dict):
                continue
            if meta.get("prompt_version") != _REFLECTOR_VERSION:
                continue
            lesson_text = recommendations[idx] if idx < len(recommendations) else ""
            lessons.append(
                {
                    "component": str(meta.get("component") or key),
                    "label": label,
                    "ticker": meta.get("ticker"),
                    "trade_date": meta.get("trade_date"),
                    "signal": meta.get("signal"),
                    "realised_return": meta.get("realised_return"),
                    "lesson": _truncate(str(lesson_text), 360),
                }
            )

    lessons.sort(key=lambda row: str(row.get("trade_date") or ""), reverse=True)
    return lessons[:limit]


def build_memory_context(graph: Any | None, situation_query: str, *, n_matches: int = 2) -> dict[str, Any]:
    query = (situation_query or "").strip()
    slots: list[dict[str, Any]] = []
    recent_lessons: list[dict[str, Any]] = []

    if graph is not None:
        for key, attr, label in MEMORY_SLOTS:
            memory = getattr(graph, attr, None)
            if memory is None:
                continue
            matches = memory.get_memories(query, n_matches=n_matches) if query else []
            slots.append(
                {
                    "key": key,
                    "label": label,
                    "stored_count": len(getattr(memory, "documents", []) or []),
                    "matches": [_serialize_match(m) for m in matches],
                }
            )
        recent_lessons = _collect_recent_reflections(graph)

    return {
        "query_preview": _truncate(query, 200),
        "slots": slots,
        "reflection": {
            "ran_for_this_run": False,
            "note": (
                "本次分析未执行事后反思；历史教训来自 BM25 记忆库。"
                "回测或 reflect CLI 可写入新的 Reflection 记录。"
            ),
            "recent_lessons": recent_lessons,
        },
    }


def build_mock_memory_context(ticker: str, date: str) -> dict[str, Any]:
    return {
        "query_preview": f"{ticker} 在 {date} 的价量结构与基本面快照（演示）",
        "slots": [
            {
                "key": "invest_judge",
                "label": "研究经理",
                "stored_count": 2,
                "matches": [
                    {
                        "situation": "业绩超预期 + 板块轮动至科技，量能温和放大。",
                        "lesson": "同类情境下追高需等待回踩确认，避免情绪顶追涨。",
                        "similarity": 0.82,
                        "metadata": {},
                    }
                ],
            },
            {
                "key": "risk_manager",
                "label": "风控经理",
                "stored_count": 1,
                "matches": [
                    {
                        "situation": "宏观流动性收紧预期升温，估值分位偏高。",
                        "lesson": "提高止损纪律，仓位不超过计划的 60%。",
                        "similarity": 0.74,
                        "metadata": {},
                    }
                ],
            },
        ],
        "reflection": {
            "ran_for_this_run": False,
            "note": "演示模式：Reflection 需在回测或 reflect CLI 后写入记忆库。",
            "recent_lessons": [
                {
                    "component": "trader",
                    "label": "交易员",
                    "ticker": ticker,
                    "trade_date": "2026-06-15",
                    "signal": "HOLD",
                    "realised_return": -0.03,
                    "lesson": "演示：突破失败时应更快减仓，避免回撤扩大。",
                }
            ],
        },
    }
