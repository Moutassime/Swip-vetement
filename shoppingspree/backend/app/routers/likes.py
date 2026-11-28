from fastapi import APIRouter
from sqlalchemy import select

from app.dependencies import CurrentUserId, DbSession
from app.models import Product, Swipe
from app.schemas import ProductOut

router = APIRouter(prefix="/likes", tags=["likes"])


@router.get("")
def list_likes(db: DbSession, user_id: CurrentUserId) -> list[ProductOut]:
    """Liked products, most recent first."""
    products = db.scalars(
        select(Product)
        .join(Swipe, Swipe.product_id == Product.id)
        .where(Swipe.user_id == user_id, Swipe.action == "like")
        .order_by(Swipe.id.desc())
    )
    return [ProductOut.model_validate(p) for p in products]
