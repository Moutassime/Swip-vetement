from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.db import SessionLocal
from app.main import app
from app.models import Click, Product

HEADERS = {"X-User-Id": "test-user-0001"}


def test_swipe_flow() -> None:
    """Runs against the imported DB (python scripts/import_kaggle.py first)."""
    with TestClient(app) as client:
        feed = client.get("/api/v1/feed?limit=5", headers=HEADERS).json()
        first = feed["products"][0]
        r = client.post(
            "/api/v1/swipes", json={"product_id": first["id"], "action": "like"}, headers=HEADERS
        )
        assert r.status_code == 201
        assert r.json()["taste"]
        assert first["id"] in [p["id"] for p in client.get("/api/v1/likes", headers=HEADERS).json()]
        next_ids = [p["id"] for p in client.get("/api/v1/feed", headers=HEADERS).json()["products"]]
        assert first["id"] not in next_ids
        r = client.get(f"/api/v1/out/{first['id']}?user_id=test-user-0001", follow_redirects=False)
        assert r.status_code == 307
        assert client.get("/api/v1/feed").status_code == 422  # header required
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Click)) >= 1
        assert db.scalar(select(func.count()).select_from(Product)) > 0
