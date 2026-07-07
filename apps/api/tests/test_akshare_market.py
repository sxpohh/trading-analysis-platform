"""AKShare market adapter tests."""

from services.market import fetch_market
from services.market_akshare import fetch_market_akshare, is_a_share


def test_is_a_share():
    assert is_a_share("000021.SZ") is True
    assert is_a_share("600519.SS") is True
    assert is_a_share("AAPL") is False


def test_fetch_market_uses_akshare_for_a_share(monkeypatch):
    def fake_akshare(ticker, date=None):
        return {
            "ticker": ticker,
            "name": "深科技",
            "currency": "CNY",
            "last_price": 10.5,
            "marker_date": date,
            "candles": [{"time": "2026-06-01", "open": 10, "high": 11, "low": 9, "close": 10.5}],
            "source": "akshare",
        }

    monkeypatch.setattr("services.market.fetch_market_akshare", fake_akshare)
    data = fetch_market("000021.SZ", "2026-06-01")
    assert data["source"] == "akshare"
    assert data["currency"] == "CNY"
