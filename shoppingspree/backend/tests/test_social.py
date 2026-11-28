from fastapi.testclient import TestClient

from app.main import app
from app.routers.social import check_password, hash_password

A = {"X-User-Id": "social-user-aaaa"}
B = {"X-User-Id": "social-user-bbbb"}
C = {"X-User-Id": "social-user-cccc"}
JPEG = b"\xff\xd8\xff\xe0" + b"0" * 64


def _signup(client: TestClient, headers: dict, username: str) -> dict:
    r = client.post(
        "/api/v1/auth/signup",
        json={"username": username, "email": f"{username}@x.fr", "password": "secret1"},
        headers=headers,
    )
    assert r.status_code == 201, r.text
    return r.json()


def test_password_hash_round_trip() -> None:
    stored = hash_password("hunter22")
    assert stored.startswith("scrypt$") and "hunter22" not in stored
    assert check_password("hunter22", stored) and not check_password("nope", stored)


def test_accounts_follows_and_friend_chat() -> None:
    with TestClient(app) as client:
        # Likes made before signing up stay on the account.
        product = client.get("/api/v1/feed?limit=1", headers=A).json()["products"][0]
        client.post(
            "/api/v1/swipes", json={"product_id": product["id"], "action": "like"}, headers=A
        )
        me = _signup(client, A, "Alice.S")
        assert me["user_id"] == A["X-User-Id"] and me["profile"]["username"] == "alice.s"
        assert me["profile"]["likes_count"] == 1
        _signup(client, B, "bob")
        _signup(client, C, "carol")

        assert (
            client.post(
                "/api/v1/auth/signup",
                json={"username": "bob", "email": "z@z.fr", "password": "secret1"},
                headers={"X-User-Id": "social-user-dddd"},
            ).status_code
            == 409
        )
        assert (
            client.post(
                "/api/v1/auth/login", json={"login": "bob@x.fr", "password": "secret1"}
            ).json()["user_id"]
            == B["X-User-Id"]
        )
        assert (
            client.post(
                "/api/v1/auth/login", json={"login": "bob", "password": "wrong!"}
            ).status_code
            == 401
        )

        assert [p["username"] for p in client.get("/api/v1/people?q=bo", headers=A).json()] == [
            "bob"
        ]

        # Following one way is not enough to chat.
        client.post("/api/v1/people/bob/follow", headers=A)
        assert (
            client.post("/api/v1/conversations/bob", json={"text": "yo"}, headers=A).status_code
            == 403
        )
        profile = client.post("/api/v1/people/alice.s/follow", headers=B).json()
        assert profile["friend"] and profile["followers"] == 1

        sent = client.post(
            "/api/v1/conversations/bob", json={"product_id": product["id"]}, headers=A
        ).json()
        assert sent["mine"] and sent["product"]["id"] == product["id"]
        client.post("/api/v1/conversations/alice.s", json={"text": "trop frais 🔥"}, headers=B)
        photo = client.post(
            "/api/v1/conversations/alice.s/photo",
            files={"photo": ("p.jpg", JPEG, "image/jpeg")},
            headers=B,
        ).json()
        assert photo["image_url"].startswith("/media/chat/")

        thread = client.get("/api/v1/conversations/bob", headers=A).json()
        assert [m["mine"] for m in thread] == [True, False, False]
        newer = client.get(
            f"/api/v1/conversations/bob?after_id={thread[0]['id']}", headers=A
        ).json()
        assert len(newer) == 2

        inbox = client.get("/api/v1/conversations", headers=A).json()
        assert inbox[0]["friend"]["username"] == "bob" and inbox[0]["last_message"]["image_url"]
        assert (
            client.post("/api/v1/conversations/carol", json={"text": "hi"}, headers=A).status_code
            == 403
        )

        client.delete("/api/v1/people/bob/follow", headers=A)
        assert client.get("/api/v1/conversations/bob", headers=A).status_code == 403
