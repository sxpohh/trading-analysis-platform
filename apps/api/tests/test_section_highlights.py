"""Section highlights: news items and fundamentals metrics."""

from services.section_highlights import build_highlights, _parse_fundamentals_metrics, _parse_news_items


def test_parse_news_items_from_bullets():
    md = """
### 要闻
- **2026-07-05** 业绩预增公告发布
- 2026-07-03 行业政策出台
- 无关行
"""
    items = _parse_news_items(md, limit=3)
    assert len(items) == 2
    assert items[0]["date"] == "2026-07-05"
    assert "业绩预增" in items[0]["title"]
    assert items[1]["date"] == "2026-07-03"


def test_parse_fundamentals_metrics():
    md = """
- 市盈率：28.5
- 市净率：3.2
- 营收同比增长：+12.4%
- ROE：15.8%
"""
    metrics = _parse_fundamentals_metrics(md)
    by_key = {m["key"]: m for m in metrics}
    assert by_key["pe"]["available"] is True
    assert by_key["pe"]["value"] == "28.5"
    assert by_key["pb"]["value"] == "3.2"
    assert by_key["revenue_growth"]["value"] == "+12.4%"
    assert by_key["market_cap"]["available"] is False


def test_build_highlights_prefers_explicit_items():
    sections = {
        "news": {
            "items": [{"date": "2026-01-01", "title": "显式条目", "summary": ""}],
            "markdown": "- 2026-07-01 应被忽略",
        },
        "fundamentals": {"markdown": "市盈率：10"},
    }
    h = build_highlights(sections)
    assert h["news"][0]["title"] == "显式条目"
    assert h["fundamentals"][0]["value"] == "10"
