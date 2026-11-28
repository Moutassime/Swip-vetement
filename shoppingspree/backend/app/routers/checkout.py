import httpx
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import mollie
from app.dependencies import CurrentUserId, DbSession
from app.models import CartItem, CartOrder, Order, Product
from app.schemas import CartCheckoutOut, CartOrderOut, CheckoutIn, CheckoutOut, OrderOut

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


def refresh_cart_status(db: Session, order: CartOrder) -> CartOrder:
    """Refresh a cart payment and remove only its purchased lines when paid."""
    if order.mollie_id and order.status in ("open", "pending", "authorized"):
        try:
            order.status = mollie.get_payment(order.mollie_id)["status"]
            if order.status == "paid":
                product_ids = [item["product_id"] for item in order.items]
                for item in db.scalars(
                    select(CartItem).where(
                        CartItem.user_id == order.user_id,
                        CartItem.product_id.in_(product_ids),
                    )
                ):
                    db.delete(item)
            db.commit()
        except (httpx.HTTPError, mollie.MollieNotConfiguredError):
            pass
    return order


@router.post("/checkout/cart", status_code=201)
def create_cart_checkout(
    request: Request, db: DbSession, user_id: CurrentUserId, return_url: str
) -> CartCheckoutOut:
    """Create one Mollie payment for the complete basket."""
    if not return_url.startswith(ALLOWED_RETURN_SCHEMES):
        raise HTTPException(422, "return_url must be an app deep link")
    rows = db.execute(
        select(Product, CartItem)
        .join(CartItem, CartItem.product_id == Product.id)
        .where(CartItem.user_id == user_id, Product.active)
        .order_by(CartItem.id)
    ).all()
    if not rows:
        raise HTTPException(422, "Le panier est vide")

    currencies = {product.currency for product, _ in rows}
    if len(currencies) != 1:
        raise HTTPException(422, "Le panier contient plusieurs devises")

    items = [
        {
            "product_id": product.id,
            "title": product.title,
            "brand": product.brand,
            "image_url": product.image_url,
            "price": product.price,
            "quantity": item.quantity,
        }
        for product, item in rows
    ]
    amount = round(sum(item["price"] * item["quantity"] for item in items), 2)
    currency = next(iter(currencies))
    order = CartOrder(
        user_id=user_id,
        items=items,
        amount=amount,
        currency=currency,
        return_url=return_url,
    )
    db.add(order)
    db.commit()
    redirect_url = str(request.url_for("cart_checkout_return", order_id=order.id))
    description = f"ShoppingSpree — panier de {sum(item['quantity'] for item in items)} articles"
    try:
        payment = mollie.create_payment(amount, currency, description, redirect_url, order.id)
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
    return CartCheckoutOut(
        cart_order_id=order.id,
        checkout_url=payment["_links"]["checkout"]["href"],
    )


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


@router.get("/checkout/cart/return/{order_id}", name="cart_checkout_return")
def cart_checkout_return(order_id: int, db: DbSession) -> RedirectResponse:
    order = db.get(CartOrder, order_id)
    if order is None:
        raise HTTPException(404, "Order not found")
    refresh_cart_status(db, order)
    separator = "&" if "?" in order.return_url else "?"
    return RedirectResponse(
        f"{order.return_url}{separator}cart_order_id={order.id}", status_code=303
    )


@router.get("/orders/{order_id}")
def get_order(order_id: int, db: DbSession, user_id: CurrentUserId) -> OrderOut:
    order = db.get(Order, order_id)
    if order is None or order.user_id != user_id:
        raise HTTPException(404, "Order not found")
    return OrderOut.model_validate(refresh_status(db, order))


@router.get("/cart-orders/{order_id}")
def get_cart_order(order_id: int, db: DbSession, user_id: CurrentUserId) -> CartOrderOut:
    order = db.get(CartOrder, order_id)
    if order is None or order.user_id != user_id:
        raise HTTPException(404, "Order not found")
    return CartOrderOut.model_validate(refresh_cart_status(db, order))
