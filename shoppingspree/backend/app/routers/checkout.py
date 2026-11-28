import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app import mollie
from app.dependencies import CurrentUserId, DbSession
from app.models import Order, Product
from app.schemas import CheckoutIn, CheckoutOut, OrderOut

router = APIRouter(tags=["checkout"])

# Where the payment page may send the browser back: the app itself, never an arbitrary site.
ALLOWED_RETURN_SCHEMES = ("exp://", "exps://", "shoppingspree://")


def refresh_status(db: Session, order: Order) -> Order:
    """Mirror the Mollie payment status (polling replaces the webhook on a local network)."""
    if order.mollie_id and order.status in ("open", "pending", "authorized"):
        try:
            order.status = mollie.get_payment(order.mollie_id)["status"]
            db.commit()
        except (httpx.HTTPError, mollie.MollieNotConfiguredError):
            pass  # keep the last known status
    return order


@router.post("/checkout", status_code=201)
def create_checkout(
    body: CheckoutIn, request: Request, db: DbSession, user_id: CurrentUserId
) -> CheckoutOut:
    """Create an order and its Mollie payment; the app opens checkout_url."""
    if not body.return_url.startswith(ALLOWED_RETURN_SCHEMES):
        raise HTTPException(422, "return_url must be an app deep link")
    product = db.get(Product, body.product_id)
    if product is None:
        raise HTTPException(404, "Product not found")
    order = Order(
        user_id=user_id,
        product_id=product.id,
        amount=product.price,
        currency=product.currency,
        return_url=body.return_url,
    )
    db.add(order)
    db.commit()
    # The phone's browser comes back through us: we know the order, then hand over to the app.
    redirect_url = str(request.url_for("checkout_return", order_id=order.id))
    try:
        payment = mollie.create_payment(
            order.amount, order.currency, product.title, redirect_url, order.id
        )
    except mollie.MollieNotConfiguredError as e:
        order.status = "failed"
        db.commit()
        raise HTTPException(503, "Paiement indisponible : MOLLIE_API_KEY manquante") from e
    except httpx.HTTPError as e:
        order.status = "failed"
        db.commit()
        raise HTTPException(502, "Mollie a refusé la création du paiement") from e
    order.mollie_id = payment["id"]
    db.commit()
    return CheckoutOut(order_id=order.id, checkout_url=payment["_links"]["checkout"]["href"])


@router.get("/checkout/return/{order_id}", name="checkout_return")
def checkout_return(order_id: int, db: DbSession) -> RedirectResponse:
    """Mollie's redirectUrl: update the status, then send the browser back into the app."""
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(404, "Order not found")
    refresh_status(db, order)
    separator = "&" if "?" in order.return_url else "?"
    return RedirectResponse(f"{order.return_url}{separator}order_id={order.id}", status_code=303)


@router.get("/orders/{order_id}")
def get_order(order_id: int, db: DbSession, user_id: CurrentUserId) -> OrderOut:
    order = db.get(Order, order_id)
    if order is None or order.user_id != user_id:
        raise HTTPException(404, "Order not found")
    return OrderOut.model_validate(refresh_status(db, order))
