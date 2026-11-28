import uuid

from fastapi.testclient import TestClient

from app.main import app


def headers() -> dict[str, str]:
    return {"X-User-Id": f"test-{uuid.uuid4()}"}


def test_friends_chat_with_product_reference() -> None:
    alice, bob, eve = headers(), headers(), headers()
    with TestClient(app) as c:
        alice_code = c.put("/api/v1/chat/me", json={"name": "Alice"}, headers=alice).json()["code"]
        bob_code = c.get("/api/v1/chat/me", headers=bob).json()["code"]
        assert c.get("/api/v1/chat/me", headers=bob).json()["code"] == bob_code  # stable

        friends = "/api/v1/chat/friends"
        assert c.post(friends, json={"code": alice_code}, headers=alice).status_code == 422
        assert c.post(friends, json={"code": "ZZZZZZ"}, headers=alice).status_code == 404
        added = c.post(friends, json={"code": bob_code.lower()}, headers=alice)
        assert added.status_code == 201
        # Friendship works both ways.
        assert [f["name"] for f in c.get("/api/v1/chat/friends", headers=bob).json()] == ["Alice"]

        product_id = c.get("/api/v1/feed?limit=1", headers=alice).json()["products"][0]["id"]
        url_ab = f"/api/v1/chat/friends/{bob_code}/messages"
        url_ba = f"/api/v1/chat/friends/{alice_code}/messages"
        assert c.post(url_ab, json={}, headers=alice).status_code == 422  # empty message
        first = c.post(url_ab, json={"text": "Regarde ça"}, headers=alice).json()
        c.post(url_ab, json={"product_id": product_id}, headers=alice)
        c.post(url_ba, json={"text": "Trop bien"}, headers=bob)

        msgs = c.get(url_ba, headers=bob).json()
        assert [m["mine"] for m in msgs] == [False, False, True]
        assert msgs[1]["product"]["id"] == product_id
        # Polling: only what came after the last id the app has.
        newer = c.get(f"{url_ab}?after_id={first['id']}", headers=alice).json()
        assert [m["text"] for m in newer] == [None, "Trop bien"]
        assert c.get("/api/v1/chat/friends", headers=alice).json()[0]["last_message"] == "Trop bien"

        # Strangers can neither read nor write.
        assert c.get(url_ab, headers=eve).status_code == 404
        assert c.post(url_ab, json={"text": "spam"}, headers=eve).status_code == 404
