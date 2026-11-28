from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app import recommender
from app.dependencies import CurrentUserId, DbSession
from app.models import Product, Swipe
from app.routers.feed import user_profile
from app.schemas import ProductOut, SwipeIn, SwipeOut, UndoOut

router = APIRouter(prefix="/swipes", tags=["swipes"])


@router.post("", status_code=201)
def create_swipe(body: SwipeIn, db: DbSession, user_id: CurrentUserId) -> SwipeOut:
    """Record a like/superlike/dislike (re-swiping overwrites it); returns the updated taste."""
    product = db.get(Product, body.product_id)
    if product is None:
        raise HTTPException(404, "Product not found")
    swipe = db.scalar(
        select(Swipe).where(Swipe.user_id == user_id, Swipe.product_id == body.product_id)
    )
    if swipe is None:
        swipe = Swipe(user_id=user_id, product_id=product.id, action=body.action)
        db.add(swipe)
    swipe.action = body.action
    swipe.dwell_ms = body.dwell_ms
    swipe.price_at_like = product.price if body.action != "dislike" else None
    db.commit()
    return SwipeOut(taste=recommender.top_tags(user_profile(db, user_id)))


@router.delete("/last")
def undo_last_swipe(db: DbSession, user_id: CurrentUserId) -> UndoOut:
    """Cancel the most recent swipe and return its product so the app puts it back on top."""
    swipe = db.scalar(
        select(Swipe).where(Swipe.user_id == user_id).order_by(Swipe.id.desc()).limit(1)
    )
    if swipe is None:
        raise HTTPException(404, "Nothing to undo")
    product = db.get(Product, swipe.product_id)
    db.delete(swipe)
    db.commit()
    return UndoOut(
        product=ProductOut.model_validate(product),
        taste=recommender.top_tags(user_profile(db, user_id)),
    )
