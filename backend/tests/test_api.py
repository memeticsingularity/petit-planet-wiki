from __future__ import annotations

from fastapi.testclient import TestClient


def test_health(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["entry_count"] == 725


def test_collection_overview(client: TestClient) -> None:
    response = client.get("/api/v1/collections")
    assert response.status_code == 200
    body = response.json()
    assert body["meta"]["published_category_count"] == 3
    assert body["meta"]["entry_count"] == 725
    categories = {item["slug"]: item for item in body["categories"]}
    assert categories["plants"]["entry_count"] == 215
    assert categories["creatures"]["entry_count"] == 335
    assert categories["dishes"]["entry_count"] == 175
    assert categories["furniture"]["status"] == "planned"


def test_category_detail(client: TestClient) -> None:
    response = client.get("/api/v1/collections/plants")
    assert response.status_code == 200
    body = response.json()
    assert body["category"]["name"] == "植物"
    assert len(body["sections"]) == 4
    assert len(body["entries"]) == 215
    assert body["sections"][0]["groups"][0]["slug"] == "zuo-wu-tu-jian"


def test_entry_detail(client: TestClient) -> None:
    response = client.get("/api/v1/entries/plants/tomato")
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "番茄"
    assert body["is_stub"] is False
    facts = {fact["label"]: fact["value"] for fact in body["facts"]}
    assert facts["成熟周期"] == "2 天成熟"
    assert body["related"]
    assert body["source"]["type"] == "biligame_wiki"


def test_creature_conditions_are_filled(client: TestClient) -> None:
    response = client.get("/api/v1/entries/creatures/grass-carp")
    assert response.status_code == 200
    body = response.json()
    assert body["number"] == "2"
    assert body["facets"]["地区"] == "全地区"
    assert body["facets"]["出没地"] == "河流"
    assert body["facets"]["活跃季节"] == "全年"
    facts = {fact["label"]: fact["value"] for fact in body["facts"]}
    assert facts["记录尺寸"].startswith("36.00")
    assert facts["最高售价"].startswith("18")


def test_missing_entry_returns_404(client: TestClient) -> None:
    response = client.get("/api/v1/entries/plants/not-a-real-entry")
    assert response.status_code == 404
    assert "未找到条目" in response.json()["detail"]


def test_dish_detail_has_recipe_and_discovery(client: TestClient) -> None:
    response = client.get("/api/v1/entries/dishes/he-xia-mi-mai-nai")
    assert response.status_code == 200
    body = response.json()
    assert body["number"] == "085"
    assert body["kind_label"] == "招牌"
    assert body["is_stub"] is False
    assert body["extra"]["rarity_label"] == "蓝色"
    assert "乡曲" in body["extra"]["discovery"]
    recipe = body["extra"]["recipe"]
    assert recipe["cookware"] == "榨汁机"
    assert recipe["upgrade_slug"] == "mian-mian-mai-nai"
    assert [item["name"] for item in recipe["ingredients"]] == ["小麦", "稻米", "奶"]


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
    assert "/api/v1/state/collections/{list_name}" in schema.json()["paths"]

    meta = client.get("/api/v1/meta")
    assert meta.status_code == 200
    assert meta.json()["game"] == "星布谷地"


def test_collection_memory_persistence(client: TestClient) -> None:
    initial = client.get("/api/v1/state/collections")
    assert initial.status_code == 200
    assert initial.json()["storage_file"].endswith("memory/collections.json")

    patched = client.patch(
        "/api/v1/state/collections/dishes",
        json={"add": ["su-cui-jia-he", "he-xia-mi-mai-nai", "su-cui-jia-he"], "remove": []},
    )
    assert patched.status_code == 200
    assert patched.json()["slugs"] == ["he-xia-mi-mai-nai", "su-cui-jia-he"]

    removed = client.patch(
        "/api/v1/state/collections/dishes",
        json={"add": [], "remove": ["he-xia-mi-mai-nai"]},
    )
    assert removed.json()["slugs"] == ["su-cui-jia-he"]

    # 再次读取：模拟刷新页面 / 换浏览器后从项目目录恢复
    restored = client.get("/api/v1/state/collections/dishes")
    assert restored.status_code == 200
    assert restored.json()["slugs"] == ["su-cui-jia-he"]

    invalid = client.patch("/api/v1/state/collections/dishes", json={"add": ["  "]})
    assert invalid.status_code == 422

    cleared = client.delete("/api/v1/state/collections/dishes")
    assert cleared.status_code == 200
    assert cleared.json()["slugs"] == []
