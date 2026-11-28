"""Minimal Mollie Payments API v2 client (https://docs.mollie.com/reference/create-payment)."""

from typing import Any

import httpx

from app.config import settings

API_BASE = "https://api.mollie.com/v2"
API_URL = f"{API_BASE}/payments"


class MollieNotConfiguredError(Exception):
    """The message is shown to the user as the reason payment is unavailable."""


def check_key(key: str, allow_live: bool) -> None:
    """Refuse a missing key, and a live key unless explicitly allowed."""
    if not key:
        raise MollieNotConfiguredError("MOLLIE_API_KEY manquante dans backend/.env")
    if not key.startswith("test_") and not allow_live:
        raise MollieNotConfiguredError(
            "la clé Mollie n'est pas une clé de test (elle doit commencer par test_)"
        )


def _headers() -> dict[str, str]:
    check_key(settings.mollie_api_key, settings.mollie_allow_live)
    return {"Authorization": f"Bearer {settings.mollie_api_key}"}


def create_payment(
    amount: float, currency: str, description: str, redirect_url: str, order_id: int
) -> dict[str, Any]:
    """Create a payment; the customer pays at response['_links']['checkout']['href']."""
    body = {
        "amount": {"currency": currency, "value": f"{amount:.2f}"},
        "description": description[:255],
        "redirectUrl": redirect_url,
        "locale": "fr_FR",
        "metadata": {"order_id": order_id},
    }
    # No webhookUrl: Mollie cannot reach a LAN backend, so status is polled on return.
    r = httpx.post(API_URL, json=body, headers=_headers(), timeout=15)
    r.raise_for_status()
    data: dict[str, Any] = r.json()
    return data


def list_methods() -> list[dict[str, Any]]:
    """Payment methods enabled on the Mollie profile behind the key."""
    r = httpx.get(f"{API_BASE}/methods", headers=_headers(), timeout=15)
    r.raise_for_status()
    methods: list[dict[str, Any]] = r.json()["_embedded"]["methods"]
    return methods


def get_payment(payment_id: str) -> dict[str, Any]:
    r = httpx.get(f"{API_URL}/{payment_id}", headers=_headers(), timeout=15)
    r.raise_for_status()
    data: dict[str, Any] = r.json()
    return data
