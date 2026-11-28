"""Check that test payments are ready: key present, test mode, at least one payment method.

Usage: python scripts/mollie_check.py [--pay]
--pay also creates a 1.00 EUR test payment and prints its page, to try the Mollie test screen.
"""

import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import mollie  # noqa: E402
from app.config import settings  # noqa: E402


def main() -> int:
    try:
        methods = mollie.list_methods()
    except mollie.MollieNotConfiguredError as e:
        print(f"KO : {e}")
        return 1
    except httpx.HTTPStatusError as e:
        if e.response.status_code == 401:
            print("KO : Mollie refuse la clé (401). Recopie-la depuis Developers > API keys.")
        else:
            print(f"KO : Mollie a répondu {e.response.status_code} : {e.response.text[:200]}")
        return 1
    except httpx.HTTPError as e:
        print(f"KO : Mollie est injoignable ({e.__class__.__name__}). Vérifie la connexion.")
        return 1

    mode = "test" if settings.mollie_api_key.startswith("test_") else "RÉEL"
    print(f"OK : clé acceptée par Mollie, mode {mode}.")
    if not methods:
        print("KO : aucun moyen de paiement actif. Actives-en un dans le dashboard Mollie")
        print("     (Settings > Website profiles > Payment methods), sinon le paiement échoue.")
        return 1
    print("Moyens de paiement actifs : " + ", ".join(m["description"] for m in methods))

    if "--pay" in sys.argv:
        payment = mollie.create_payment(
            1.00, "EUR", "ShoppingSpree — paiement de test", "https://example.org/", 0
        )
        print(f"Paiement de test {payment['id']} créé (mode {payment.get('mode', '?')}).")
        print("Ouvre cette page pour choisir l'issue du paiement :")
        print(payment["_links"]["checkout"]["href"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
