from typing import Any

import pytest
from fastapi.testclient import TestClient

from app import mollie
from app.main import app

HEADERS = {"X-User-Id": "test-user-0002"}
RETURN_URL = "exp://192.168.1.2:8081/--/checkout"


@pytest.fixture
def fake_mollie(monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    calls: dict[str, Any] = {}

    def create_payment(*args: Any) -> dict[str, Any]:
        calls["create"] = args
        return {"id": "tr_test123", "_links": {"checkout": {"href": "https://mollie.test/pay"}}}

    monkeypatch.setattr(mollie, "create_payment", create_payment)
    monkeypatch.setattr(mollie, "get_payment", lambda _id: {"status": "paid"})
    return calls


def test_checkout_flow(fake_mollie: dict[str, Any]) -> None:
    with TestClient(app) as client:
        product = client.get("/api/v1/feed?limit=1", headers=HEADERS).json()["products"][0]
        r = client.post(
            "/api/v1/checkout",
            json={"product_id": product["id"], "return_url": RETURN_URL},
            headers=HEADERS,
        )
        assert r.status_code == 201
        order_id = r.json()["order_id"]
        assert r.json()["checkout_url"] == "https://mollie.test/pay"
        amount, currency, _, redirect_url, _ = fake_mollie["create"]
        assert (amount, currency) == (product["price"], "EUR")
        assert redirect_url.endswith(f"/api/v1/checkout/return/{order_id}")

        back = client.get(f"/api/v1/checkout/return/{order_id}", follow_redirects=False)
        assert back.headers["location"] == f"{RETURN_URL}?order_id={order_id}"
        order = client.get(f"/api/v1/orders/{order_id}", headers=HEADERS).json()
        assert order["status"] == "paid"


def test_checkout_rejects_foreign_return_url(fake_mollie: dict[str, Any]) -> None:
    with TestClient(app) as client:
        r = client.post(
            "/api/v1/checkout",
            json={"product_id": 1, "return_url": "https://evil.example"},
            headers=HEADERS,
        )
        assert r.status_code == 422


def test_live_key_is_refused_by_default() -> None:
    mollie.check_key("test_abc", allow_live=False)
    mollie.check_key("live_abc", allow_live=True)
    with pytest.raises(mollie.MollieNotConfiguredError):
        mollie.check_key("live_abc", allow_live=False)
    with pytest.raises(mollie.MollieNotConfiguredError):
        mollie.check_key("", allow_live=False)
