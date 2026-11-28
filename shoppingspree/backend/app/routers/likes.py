import random

from fastapi import APIRouter
from sqlalchemy import select

from app.dependencies import CurrentUserId, DbSession
from app.models import Product, Swipe
from app.schemas import LikeOut, ProductOut

router = APIRouter(prefix="/likes", tags=["likes"])


def _like_out(product: Product, swipe: Swipe) -> LikeOut:
    dropped = swipe.price_at_like is not None and product.price < swipe.price_at_like
    return LikeOut(
        **ProductOut.model_validate(product).model_dump(),
        superliked=swipe.action == "superlike",
        price_at_like=swipe.price_at_like if dropped else None,
    )


def _liked(db: DbSession, user_id: str) -> list[tuple[Product, Swipe]]:
    rows = db.execute(
        select(Product, Swipe)
        .join(Swipe, Swipe.product_id == Product.id)
        .where(Swipe.user_id == user_id, Swipe.action.in_(("like", "superlike")))
        .order_by(Swipe.action.desc(), Swipe.id.desc())  # superlikes first
    ).all()
    return [(p, s) for p, s in rows]


@router.get("")
def list_likes(db: DbSession, user_id: CurrentUserId) -> list[LikeOut]:
    """Liked products: superlikes first, then most recent."""
    return [_like_out(p, s) for p, s in _liked(db, user_id)]


@router.get("/price-drops")
def price_drops(db: DbSession, user_id: CurrentUserId) -> list[LikeOut]:
    """Liked items now cheaper than when they were liked."""
    return [o for o in (_like_out(p, s) for p, s in _liked(db, user_id)) if o.price_at_like]


@router.post("/price-drops/simulate")
def simulate_price_drop(db: DbSession, user_id: CurrentUserId) -> list[LikeOut]:
    """Demo only: discount up to 2 liked items by 15-30% so the alert can be shown live.

    ponytail: real alerts come from the merchant feed refresh (AffiliateFeedProvider).
    """
    liked = _liked(db, user_id)
    for product, _ in random.sample(liked, k=min(2, len(liked))):
        product.price = round(product.price * random.uniform(0.70, 0.85)) - 0.01
    db.commit()
    return price_drops(db, user_id)
