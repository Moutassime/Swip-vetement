from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import or_, select

from app.dependencies import CurrentUserId, DbSession
from app.looks import complete_look
from app.models import Product
from app.routers.feed import user_profile
from app.schemas import ProductOut

router = APIRouter(prefix="/products", tags=["products"])


@router.get("")
def list_products(
    db: DbSession,
    q: Annotated[str | None, Query(max_length=120)] = None,
    category: Annotated[str | None, Query(max_length=80)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 48,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ProductOut]:
    """Browse the full active catalogue for the shop."""
    query = select(Product).where(Product.active)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.where(or_(Product.title.ilike(pattern), Product.brand.ilike(pattern)))
    if category:
        query = query.where(Product.category == category)
    products = db.scalars(query.order_by(Product.id).offset(offset).limit(limit))
    return [ProductOut.model_validate(product) for product in products]


def _get(db: DbSession, product_id: int) -> Product:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(404, "Product not found")
    return product


@router.get("/{product_id}")
def get_product(product_id: int, db: DbSession) -> ProductOut:
    return ProductOut.model_validate(_get(db, product_id))


@router.get("/{product_id}/complete-look")
def get_complete_look(product_id: int, db: DbSession, user_id: CurrentUserId) -> list[ProductOut]:
    """Pieces that go with this product, ranked with the user's taste."""
    base = _get(db, product_id)
    catalogue = list(db.scalars(select(Product).where(Product.active)))
    look = complete_look(base, catalogue, user_profile(db, user_id))
    return [ProductOut.model_validate(p) for p in look]
