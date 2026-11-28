"""Minimal Mollie Payments API v2 client (https://docs.mollie.com/reference/create-payment)."""

from typing import Any

import httpx

from app.config import settings

API_URL = "https://api.mollie.com/v2/payments"


class MollieNotConfiguredError(Exception):
    pass


def _headers() -> dict[str, str]:
    if not settings.mollie_api_key:
        raise MollieNotConfiguredError("MOLLIE_API_KEY missing in backend/.env")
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


def get_payment(payment_id: str) -> dict[str, Any]:
    r = httpx.get(f"{API_URL}/{payment_id}", headers=_headers(), timeout=15)
    r.raise_for_status()
    data: dict[str, Any] = r.json()
    return data
