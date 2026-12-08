from __future__ import annotations

from fastapi.testclient import TestClient


def test_health(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["entry_count"] == 35


def test_collection_overview(client: TestClient) -> None:
    response = client.get("/api/v1/collections")
    assert response.status_code == 200
    body = response.json()
    assert body["meta"]["published_category_count"] == 3
    assert body["meta"]["entry_count"] == 35
    categories = {item["slug"]: item for item in body["categories"]}
    assert categories["plants"]["entry_count"] == 13
    assert categories["creatures"]["entry_count"] == 18
    assert categories["dishes"]["entry_count"] == 4
    assert categories["furniture"]["status"] == "planned"


def test_category_detail(client: TestClient) -> None:
    response = client.get("/api/v1/collections/plants")
    assert response.status_code == 200
    body = response.json()
    assert body["category"]["name"] == "植物"
    assert len(body["sections"]) == 4
    assert len(body["entries"]) == 13
    assert body["sections"][0]["groups"][0]["slug"] == "tomato"


def test_entry_detail(client: TestClient) -> None:
    response = client.get("/api/v1/entries/plants/tomato")
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "番茄"
    assert body["is_stub"] is False
    facts = {fact["label"]: fact["value"] for fact in body["facts"]}
    assert facts["成熟周期"] == "2 天"
    assert body["related"]
    assert body["source"]["type"] == "game_screenshot"


def test_missing_entry_returns_404(client: TestClient) -> None:
    response = client.get("/api/v1/entries/plants/not-a-real-entry")
    assert response.status_code == 404
    assert "未找到条目" in response.json()["detail"]


def test_filter_entries(client: TestClient) -> None:
    response = client.get(
        "/api/v1/entries",
        params={"category": "creatures", "section": "aquatic", "rarity": 2},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert {item["name"] for item in body["items"]} == {"草鱼", "太阳鱼"}


def test_search(client: TestClient) -> None:
    response = client.get("/api/v1/search", params={"q": "番茄"})
    assert response.status_code == 200
    body = response.json()
    assert body["total"] >= 2
    assert any(item["slug"] == "tomato" for item in body["items"])


def test_static_image(client: TestClient) -> None:
    response = client.get("/static/images/entries/tomato.png")
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"


def test_openapi_and_meta(client: TestClient) -> None:
    schema = client.get("/api/v1/openapi.json")
    assert schema.status_code == 200
    assert "/api/v1/collections/{slug}" in schema.json()["paths"]

    meta = client.get("/api/v1/meta")
    assert meta.status_code == 200
    assert meta.json()["game"] == "星布谷地"
