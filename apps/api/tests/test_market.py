"""Market data endpoint tests."""

from services import market


def test_fetch_market_returns_candles(monkeypatch):
    class FakeHist:
        def iterrows(self):
            import pandas as pd

            idx = pd.Timestamp("2026-06-01")
            yield idx, {"Open": 10.0, "High": 11.0, "Low": 9.5, "Close": 10.5}

        @property
        def empty(self):
            return False

    class FakeTicker:
        def history(self, **kwargs):
            return FakeHist()

        @property
        def info(self):
            return {"shortName": "Test Co", "currency": "CNY"}

    monkeypatch.setattr(market.yf, "Ticker", lambda _s: FakeTicker())
    data = market.fetch_market("000021.SZ", "2026-06-01")

    assert data["ticker"] == "000021.SZ"
    assert data["name"] == "Test Co"
    assert len(data["candles"]) == 1
    assert data["marker_date"] == "2026-06-01"


def test_market_endpoint(api_client, monkeypatch):
    monkeypatch.setattr(
        "main.fetch_market",
        lambda ticker, date=None: {
            "ticker": ticker,
            "name": "Mock",
            "currency": "USD",
            "last_price": 100,
            "marker_date": date,
            "candles": [{"time": "2026-06-01", "open": 1, "high": 2, "low": 0.5, "close": 1.5}],
        },
    )
    r = api_client.get("/market/AAPL", params={"date": "2026-06-01"})
    assert r.status_code == 200
    body = r.json()
    assert body["ticker"] == "AAPL"
    assert body["candles"]
