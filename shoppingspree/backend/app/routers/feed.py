import random
from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import recommender
from app.dependencies import CurrentUserId, DbSession
from app.models import Product, Swipe
from app.schemas import FeedOut, ProductOut

router = APIRouter(prefix="/feed", tags=["feed"])


def user_profile(db: Session, user_id: str) -> recommender.TagScores:
    rows = db.execute(
        select(Swipe.action, Product.tags)
        .join(Product, Product.id == Swipe.product_id)
        .where(Swipe.user_id == user_id)
        .order_by(Swipe.id.desc())
    ).all()
    return recommender.taste_profile((action, tags) for action, tags in rows)


@router.get("")
def get_feed(
    db: DbSession,
    user_id: CurrentUserId,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
    exclude: Annotated[str, Query(description="Comma-separated ids already queued")] = "",
) -> FeedOut:
    """Next products for this user, skipping swiped ones and those already in the phone's queue."""
    excluded = {int(i) for i in exclude.split(",") if i.strip().isdigit()}
    swiped = select(Swipe.product_id).where(Swipe.user_id == user_id)
    # ponytail: scores the whole unswiped catalogue in Python; fine for ~1k products,
    # pre-filter in SQL by category/tags when the catalogue grows.
    candidates = db.execute(
        select(Product.id, Product.tags).where(Product.active, Product.id.not_in(swiped))
    ).all()
    profile = user_profile(db, user_id)
    ids = recommender.recommend(
        [(pid, tags) for pid, tags in candidates if pid not in excluded],
        profile,
        limit,
        random.Random(),
    )
    products = {p.id: p for p in db.scalars(select(Product).where(Product.id.in_(ids)))}
    return FeedOut(
        products=[ProductOut.model_validate(products[i]) for i in ids],
        taste=recommender.top_tags(profile),
    )
