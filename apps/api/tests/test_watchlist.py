"""Watchlist persistence tests."""

from services import db


def test_watchlist_add_list_remove(monkeypatch):
    db.add_watchlist("000021.SZ", "深科技")
    items = db.list_watchlist()
    assert len(items) == 1
    assert items[0]["ticker"] == "000021.SZ"
    assert items[0]["note"] == "深科技"

    db.add_watchlist("000021.SZ", "更新备注")
    items = db.list_watchlist()
    assert items[0]["note"] == "更新备注"

    assert db.remove_watchlist("000021.SZ") is True
    assert db.list_watchlist() == []
