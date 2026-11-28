from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app import recommender
from app.dependencies import CurrentUserId, DbSession
from app.models import Product, Swipe
from app.routers.feed import user_profile
from app.schemas import SwipeIn, SwipeOut

router = APIRouter(prefix="/swipes", tags=["swipes"])


@router.post("", status_code=201)
def create_swipe(body: SwipeIn, db: DbSession, user_id: CurrentUserId) -> SwipeOut:
    """Record a like/dislike (re-swiping a product overwrites it) and return the updated taste."""
    if db.get(Product, body.product_id) is None:
        raise HTTPException(404, "Product not found")
    swipe = db.scalar(
        select(Swipe).where(Swipe.user_id == user_id, Swipe.product_id == body.product_id)
    )
    if swipe:
        swipe.action = body.action
    else:
        db.add(Swipe(user_id=user_id, product_id=body.product_id, action=body.action))
    db.commit()
    return SwipeOut(taste=recommender.top_tags(user_profile(db, user_id)))
