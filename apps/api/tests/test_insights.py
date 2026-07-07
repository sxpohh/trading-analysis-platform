from services.report_insights import build_insights


def test_build_insights_extracts_thesis_and_evidence():
    sections = {
        "market": {"markdown": "股价突破均线。成交量放大。"},
        "fundamentals": {"markdown": "营收同比增长 12%。"},
        "investment_debate": {"bear": "估值偏高，短期有回调风险。"},
        "situation_summary": {"markdown": "整体偏多。"},
    }
    decision = {"signal": "BUY", "rationale": "基本面改善且趋势向上。"}
    insights = build_insights(sections, decision)
    assert insights["thesis"] == "基本面改善且趋势向上。"
    assert insights["counter_thesis"]
    assert len(insights["evidence"]) >= 2
    assert insights["confidence_explanation"]
    assert "证据" in insights["confidence_explanation"]
    assert "置信度" in insights["confidence_explanation"]
