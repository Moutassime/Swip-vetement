import uuid

from fastapi.testclient import TestClient

from app.main import app


def account(c: TestClient) -> tuple[dict[str, str], str]:
    h = {"X-User-Id": f"test-{uuid.uuid4()}"}
    name = f"u{uuid.uuid4().hex[:10]}"
    r = c.post("/api/v1/auth/signup", headers=h,
               json={"username": name, "email": f"{name}@x.fr", "password": "secret123",
                     "display_name": name})  # fmt: skip
    assert r.status_code == 201, r.text
    return h, name


def test_repost_is_seen_by_followers_only() -> None:
    with TestClient(app) as c:
        (alice, alice_name), (bob, _), (eve, _) = account(c), account(c), account(c)
        product_id = c.get("/api/v1/feed?limit=1", headers=alice).json()["products"][0]["id"]
        c.post(f"/api/v1/people/{alice_name}/follow", headers=bob)

        body = {"product_id": product_id}
        assert c.post("/api/v1/reposts", json=body, headers=alice).status_code == 201
        c.post("/api/v1/reposts", json=body, headers=alice)  # idempotent

        feed = c.get("/api/v1/reposts/feed", headers=bob).json()
        seen = [(r["person"]["username"], r["product"]["id"]) for r in feed]
        assert seen == [(alice_name, product_id)]
        assert c.get("/api/v1/reposts/feed", headers=eve).json() == []  # not following
        profile = c.get(f"/api/v1/people/{alice_name}", headers=eve).json()
        assert [p["id"] for p in profile["reposts"]] == [product_id]

        assert c.delete(f"/api/v1/reposts/{product_id}", headers=alice).status_code == 204
        assert c.get("/api/v1/reposts/feed", headers=bob).json() == []
        missing = c.post("/api/v1/reposts", json={"product_id": 10**9}, headers=alice)
        assert missing.status_code == 404
