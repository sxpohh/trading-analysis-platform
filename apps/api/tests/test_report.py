from services.report_builder import build_report_payload
from services.report_schema import is_valid_report, validate_report_payload


class _FakeInvest:
    bull_history = "bull"
    bear_history = "bear"
    judge_decision = "hold"
    history = "debate"


class _FakeRisk:
    aggressive_history = "agg"
    neutral_history = "neu"
    conservative_history = "con"
    judge_decision = "approved"
    history = "risk debate"


class _FakeState:
    market_report = "## market"
    sentiment_report = "## sentiment"
    news_report = "## news"
    fundamentals_report = "## fundamentals"
    situation_summary = "summary"
    trader_investment_plan = "plan"
    final_trade_decision = "HOLD"
    investment_debate_state = _FakeInvest()
    risk_debate_state = _FakeRisk()


def test_report_payload_schema_valid():
    payload = build_report_payload(
        job_id="jid",
        ticker="000021.SZ",
        date="2026-07-04",
        final_state=_FakeState(),
        recommendation=None,
        mode="mock",
        duration_sec=12.5,
        llm_info={"provider": "test", "quick_think_llm": "q", "deep_think_llm": "d"},
    )
    assert is_valid_report(payload)
    assert validate_report_payload(payload) == []
    assert "000021.SZ" in payload["exports"]["markdown"]
