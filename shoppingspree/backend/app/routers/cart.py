from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.dependencies import CurrentUserId, DbSession
from app.models import CartItem, Product
from app.schemas import CartAddIn, CartItemOut, CartOut, CartQuantityIn, ProductOut

router = APIRouter(prefix="/cart", tags=["cart"])


def _cart(db: DbSession, user_id: str) -> CartOut:
    rows = db.execute(
        select(Product, CartItem)
        .join(CartItem, CartItem.product_id == Product.id)
        .where(CartItem.user_id == user_id, Product.active)
        .order_by(CartItem.created_at.desc(), CartItem.id.desc())
    ).all()
    items = [
        CartItemOut(
            product=ProductOut.model_validate(product),
            quantity=item.quantity,
            line_total=round(product.price * item.quantity, 2),
        )
        for product, item in rows
    ]
    return CartOut(
        items=items,
        item_count=sum(item.quantity for item in items),
        subtotal=round(sum(item.line_total for item in items), 2),
        currency=items[0].product.currency if items else "EUR",
    )


@router.get("")
def get_cart(db: DbSession, user_id: CurrentUserId) -> CartOut:
    return _cart(db, user_id)


@router.post("/items")
def add_cart_item(body: CartAddIn, db: DbSession, user_id: CurrentUserId) -> CartOut:
    product = db.get(Product, body.product_id)
    if product is None or not product.active:
        raise HTTPException(404, "Product not found")
    item = db.scalar(
        select(CartItem).where(
            CartItem.user_id == user_id,
            CartItem.product_id == product.id,
        )
    )
    if item:
        item.quantity = min(99, item.quantity + body.quantity)
    else:
        db.add(CartItem(user_id=user_id, product_id=product.id, quantity=body.quantity))
    db.commit()
    return _cart(db, user_id)


@router.patch("/items/{product_id}")
def set_cart_quantity(
    product_id: int, body: CartQuantityIn, db: DbSession, user_id: CurrentUserId
) -> CartOut:
    item = db.scalar(
        select(CartItem).where(
            CartItem.user_id == user_id,
            CartItem.product_id == product_id,
        )
    )
    if item is None:
        raise HTTPException(404, "Cart item not found")
    item.quantity = body.quantity
    db.commit()
    return _cart(db, user_id)


@router.delete("/items/{product_id}", status_code=204)
def remove_cart_item(product_id: int, db: DbSession, user_id: CurrentUserId) -> None:
    item = db.scalar(
        select(CartItem).where(
            CartItem.user_id == user_id,
            CartItem.product_id == product_id,
        )
    )
    if item is None:
        raise HTTPException(404, "Cart item not found")
    db.delete(item)
    db.commit()


@router.delete("", status_code=204)
def empty_cart(db: DbSession, user_id: CurrentUserId) -> None:
    for item in db.scalars(select(CartItem).where(CartItem.user_id == user_id)):
        db.delete(item)
    db.commit()
