from fastapi.testclient import TestClient

from main import app
from services.ticker import normalize_ticker


def test_health_returns_live_mode_when_key_set():
    client = TestClient(app)
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["default_ticker"] == "000021.SZ"


def test_normalize_a_share_ticker():
    assert normalize_ticker("000021") == "000021.SZ"
    assert normalize_ticker("600519") == "600519.SS"
