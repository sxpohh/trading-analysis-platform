"""Phase 8: memory retrieval and reflection read-only context."""

from services.memory_context import (
    build_memory_context,
    build_mock_memory_context,
    _serialize_match,
)


class _FakeMemory:
    def __init__(self, documents, recommendations, metadata, matches):
        self.documents = documents
        self.recommendations = recommendations
        self.metadata = metadata
        self._matches = matches

    def get_memories(self, _query: str, n_matches: int = 2, min_similarity: float = 0.0):
        return self._matches[:n_matches]


class _FakeGraph:
    def __init__(self):
        self.invest_judge_memory = _FakeMemory(
            documents=["stored situation"],
            recommendations=["stored lesson"],
            metadata=[
                {
                    "prompt_version": "reflector-v1",
                    "component": "invest_judge",
                    "ticker": "AAPL",
                    "trade_date": "2026-06-20",
                    "signal": "BUY",
                    "realised_return": 0.08,
                }
            ],
            matches=[
                {
                    "matched_situation": "营收改善，估值修复中",
                    "recommendation": "分批建仓，关注财报兑现",
                    "similarity_score": 0.9,
                    "metadata": {},
                }
            ],
        )
        self.bull_memory = _FakeMemory([], [], [], [])
        self.bear_memory = _FakeMemory([], [], [], [])
        self.trader_memory = _FakeMemory([], [], [], [])
        self.risk_manager_memory = _FakeMemory([], [], [], [])


def test_build_memory_context_from_graph():
    ctx = build_memory_context(_FakeGraph(), "当前情境：业绩改善")
    assert len(ctx["slots"]) == 5
    judge = next(s for s in ctx["slots"] if s["key"] == "invest_judge")
    assert judge["stored_count"] == 1
    assert judge["matches"][0]["lesson"]
    assert len(ctx["reflection"]["recent_lessons"]) == 1


def test_build_mock_memory_context():
    ctx = build_mock_memory_context("000021.SZ", "2026-07-07")
    assert ctx["slots"]
    assert ctx["reflection"]["recent_lessons"]


def test_serialize_match_truncates_long_text():
    row = _serialize_match(
        {
            "matched_situation": "x" * 400,
            "recommendation": "y" * 400,
            "similarity_score": 0.66,
        }
    )
    assert len(row["situation"]) <= 280
    assert row["similarity"] == 0.66
