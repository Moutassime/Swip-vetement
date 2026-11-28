from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from app.dependencies import CurrentUserId, DbSession
from app.looks import complete_look
from app.models import Product
from app.routers.feed import user_profile
from app.schemas import ProductOut

router = APIRouter(prefix="/products", tags=["products"])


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
