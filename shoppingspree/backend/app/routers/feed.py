import random
from typing import Annotated, Any

from fastapi import APIRouter, Query
from sqlalchemy import Select, or_, select
from sqlalchemy.orm import Session

from app import recommender
from app.dependencies import CurrentUserId, DbSession
from app.models import Product, Swipe, User
from app.schemas import FeedOut, FeedProductOut, ProductOut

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


def explain_product(tags: list[str], profile: recommender.TagScores) -> tuple[int, list[str]]:
    """Fit percentage (50 = no opinion yet) with the liked tags that drive it."""
    compatibility = round(recommender.match(tags, profile) * 100)
    liked = sorted(
        ((profile.get(t, 0.0), t) for t in tags if profile.get(t, 0.0) > 0),
        reverse=True,
    )
    reasons = [t for _, t in liked if recommender.DIMENSIONS.get(t.split(":", 1)[0])][:2]
    return compatibility, reasons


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
    feed_products = []
    for product_id in ids:
        product = products[product_id]
        compatibility, reasons = explain_product(product.tags, profile)
        feed_products.append(
            FeedProductOut(
                **ProductOut.model_validate(product).model_dump(),
                compatibility=compatibility,
                reasons=reasons,
            )
        )
    return FeedOut(
        products=feed_products,
        taste=recommender.top_tags(profile),
    )
