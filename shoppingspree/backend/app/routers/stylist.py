from fastapi import APIRouter
from sqlalchemy import or_, select

from app import recommender, stylist
from app.dependencies import CurrentUserId, DbSession
from app.models import Product, User
from app.routers.feed import user_profile
from app.schemas import ProductOut, StylistIn, StylistOut

router = APIRouter(prefix="/stylist", tags=["stylist"])

PER_CATEGORY = 2
MAX_RESULTS = 8


@router.post("")
def ask_stylist(body: StylistIn, db: DbSession, user_id: CurrentUserId) -> StylistOut:
    """Free-text request -> filters (keyword rules) -> catalogue picks, best for this user first."""
    plan = stylist.keyword_plan(body.message)
    user = db.get(User, user_id)
    gender = plan.gender or (user.gender if user else None)

    query = select(Product).where(Product.active)
    if plan.categories:
        query = query.where(Product.category.in_(plan.categories))
    if gender in ("Men", "Women"):
        query = query.where(or_(Product.gender == gender, Product.gender == "Unisex"))
    if plan.max_price:
        query = query.where(Product.price <= plan.max_price)
    candidates = list(db.scalars(query))

    profile = user_profile(db, user_id)
    wanted = {f"style:{s}" for s in plan.styles} | {f"color:{c}" for c in plan.colors}

    def rank(p: Product) -> float:
        return 3 * len(wanted.intersection(p.tags)) + recommender.score(p.tags, profile)

    picks: list[Product] = []
    for category in plan.categories or sorted({p.category for p in candidates}):
        in_category = sorted((p for p in candidates if p.category == category), key=rank)
        picks += in_category[::-1][:PER_CATEGORY]
    return StylistOut(
        reply=plan.reply,
        products=[ProductOut.model_validate(p) for p in picks[:MAX_RESULTS]],
    )
