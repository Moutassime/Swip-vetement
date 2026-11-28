import uuid

from fastapi.testclient import TestClient

from app.main import app
from app.stylist import keyword_plan


def headers() -> dict[str, str]:
    return {"X-User-Id": f"test-{uuid.uuid4()}"}


def test_preferences_filter_the_feed() -> None:
    h = headers()
    with TestClient(app) as c:
        assert c.get("/api/v1/users/me", headers=h).json()["onboarded"] is False
        prefs = {"gender": "Women", "budget_max": 60, "categories": ["Topwear", "Shoes"]}
        assert c.put("/api/v1/users/me", json=prefs, headers=h).json()["onboarded"] is True
        products = c.get("/api/v1/feed?limit=20", headers=h).json()["products"]
        assert products
        for p in products:
            assert p["gender"] in ("Women", "Unisex")
            assert p["price"] <= 60
            assert p["category"] in ("Topwear", "Shoes")


def test_superlike_undo_and_price_drop() -> None:
    h = headers()
    with TestClient(app) as c:
        first, second = c.get("/api/v1/feed?limit=2", headers=h).json()["products"]
        c.post("/api/v1/swipes", json={"product_id": first["id"], "action": "like"}, headers=h)
        c.post("/api/v1/swipes", json={"product_id": second["id"], "action": "superlike",
                                       "dwell_ms": 1200}, headers=h)  # fmt: skip
        likes = c.get("/api/v1/likes", headers=h).json()
        assert [p["id"] for p in likes] == [second["id"], first["id"]]  # superlike first
        assert likes[0]["superliked"] is True

        undone = c.delete("/api/v1/swipes/last", headers=h).json()
        assert undone["product"]["id"] == second["id"]
        assert [p["id"] for p in c.get("/api/v1/likes", headers=h).json()] == [first["id"]]

        assert c.get("/api/v1/likes/price-drops", headers=h).json() == []
        drops = c.post("/api/v1/likes/price-drops/simulate", headers=h).json()
        assert drops[0]["id"] == first["id"]
        assert drops[0]["price"] < drops[0]["price_at_like"]


def test_feed_compatibility_reasons_and_style_profile() -> None:
    h = headers()
    with TestClient(app) as c:
        product = c.get("/api/v1/feed?limit=1", headers=h).json()["products"][0]
        assert 0 <= product["compatibility"] <= 100
        assert len(product["reasons"]) <= 2
        c.post("/api/v1/swipes", json={"product_id": product["id"], "action": "like"}, headers=h)
        profile = c.get("/api/v1/profile/style", headers=h).json()
        assert profile["swipe_count"] == 1
        assert profile["likes_count"] == 1
        assert profile["tags"]
        assert all(0 <= item["percentage"] <= 100 for item in profile["tags"])


def test_like_filters_and_remove_like() -> None:
    h = headers()
    with TestClient(app) as c:
        products = c.get("/api/v1/feed?limit=2", headers=h).json()["products"]
        for product in products:
            c.post(
                "/api/v1/swipes", json={"product_id": product["id"], "action": "like"}, headers=h
            )
        category = products[0]["category"]
        filtered = c.get(
            f"/api/v1/likes?category={category}&max_price={products[0]['price']}", headers=h
        )
        assert filtered.status_code == 200
        assert all(item["category"] == category for item in filtered.json())
        deleted = c.delete(f"/api/v1/likes/{products[0]['id']}", headers=h)
        assert deleted.status_code == 204
        assert products[0]["id"] not in [
            item["id"] for item in c.get("/api/v1/likes", headers=h).json()
        ]


def test_business_dashboard_exposes_simulation_assumptions() -> None:
    h = headers()
    with TestClient(app) as c:
        product = c.get("/api/v1/feed?limit=1", headers=h).json()["products"][0]
        c.get(f"/api/v1/out/{product['id']}?user_id={h['X-User-Id']}", follow_redirects=False)
        response = c.get("/api/v1/stats/business?conversion_rate=0.1&commission_rate=0.08")
        assert response.status_code == 200
        stats = response.json()
        assert stats["clicks"] > 0
        assert stats["conversion_rate"] == 0.1
        assert stats["commission_rate"] == 0.08
        assert stats["estimated_revenue"] == round(
            stats["clicks"] * 0.1 * stats["average_product_price"] * 0.08, 2
        )


def test_complete_look_pairs_other_categories() -> None:
    h = headers()
    with TestClient(app) as c:
        top = next(
            p
            for p in c.get("/api/v1/feed?limit=50", headers=h).json()["products"]
            if p["category"] == "Topwear"
        )
        look = c.get(f"/api/v1/products/{top['id']}/complete-look", headers=h).json()
        assert look
        assert all(p["category"] != "Topwear" for p in look)
        assert all(p["gender"] in (top["gender"], "Unisex") for p in look)


def test_keyword_stylist_understands_french() -> None:
    plan = keyword_plan("Une tenue noire pour un mariage, pour homme, moins de 150 euros")
    assert plan.styles == ["Formal"]
    assert plan.colors == ["Black"]
    assert plan.gender == "Men"
    assert plan.max_price == 150
    assert "Shoes" in plan.categories


def test_stylist_endpoint() -> None:
    with TestClient(app) as c:
        r = c.post("/api/v1/stylist", json={"message": "des baskets pour le sport"},
                   headers=headers())  # fmt: skip
        body = r.json()
        assert body["products"]
        assert {p["category"] for p in body["products"]} <= {"Shoes"}


def test_share_and_friend_votes() -> None:
    h = headers()
    with TestClient(app) as c:
        assert c.post("/api/v1/shares", json={}, headers=h).status_code == 422  # nothing liked
        pid = c.get("/api/v1/feed?limit=1", headers=h).json()["products"][0]["id"]
        c.post("/api/v1/swipes", json={"product_id": pid, "action": "like"}, headers=h)
        share = c.post("/api/v1/shares", json={}, headers=h).json()
        assert share["url"].endswith(f"/s/{share['code']}")

        page = c.get(f"/s/{share['code']}")
        assert page.status_code == 200 and "Ma sélection" in page.text
        vote = {"product_id": pid, "vote": "like", "voter_id": "friend-000001"}
        c.post(f"/api/v1/shares/{share['code']}/votes", json=vote)
        c.post(f"/api/v1/shares/{share['code']}/votes", json=vote)  # same friend: no double count
        items = c.get(f"/api/v1/shares/{share['code']}").json()["items"]
        assert items[0]["likes"] == 1
