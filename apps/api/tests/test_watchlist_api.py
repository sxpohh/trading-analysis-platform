def test_watchlist_crud(api_client):
    r = api_client.post("/watchlist", json={"ticker": "000021.SZ", "note": "深科技"})
    assert r.status_code == 201
    assert r.json()["item"]["ticker"] == "000021.SZ"

    r = api_client.get("/watchlist")
    assert r.status_code == 200
    assert len(r.json()["items"]) >= 1

    r = api_client.delete("/watchlist/000021.SZ")
    assert r.status_code == 200
