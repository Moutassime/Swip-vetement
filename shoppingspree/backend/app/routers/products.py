from fastapi import APIRouter, HTTPException

from app.dependencies import DbSession
from app.models import Product
from app.schemas import ProductOut

router = APIRouter(prefix="/products", tags=["products"])


@router.get("/{product_id}")
def get_product(product_id: int, db: DbSession) -> ProductOut:
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(404, "Product not found")
    return ProductOut.model_validate(product)
