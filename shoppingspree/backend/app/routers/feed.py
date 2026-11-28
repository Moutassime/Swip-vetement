import random
from typing import Annotated, Any

from fastapi import APIRouter, Query
from sqlalchemy import Select, or_, select
from sqlalchemy.orm import Session

from app import recommender
from app.dependencies import CurrentUserId, DbSession
from app.models import Product, Swipe, User
from app.schemas import FeedOut, ProductOut

router = APIRouter(prefix="/feed", tags=["feed"])


def user_profile(db: Session, user_id: str) -> recommender.TagScores:
    rows = db.execute(
        select(Swipe.action, Product.tags, Swipe.dwell_ms)
        .join(Product, Product.id == Swipe.product_id)
        .where(Swipe.user_id == user_id)
        .order_by(Swipe.id.desc())
    ).all()
    return recommender.taste_profile((a, t, d) for a, t, d in rows)


def with_preferences(query: Select[Any], user: User | None) -> Select[Any]:
    """Hard filters from onboarding: gender (unisex always matches), budget, categories."""
    if user is None:
        return query
    if user.gender:
        query = query.where(or_(Product.gender == user.gender, Product.gender == "Unisex"))
    if user.budget_max:
        query = query.where(Product.price <= user.budget_max)
    if user.categories:
        query = query.where(Product.category.in_(user.categories))
    return query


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
    query = select(Product.id, Product.tags).where(Product.active, Product.id.not_in(swiped))
    candidates = db.execute(with_preferences(query, db.get(User, user_id))).all()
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
