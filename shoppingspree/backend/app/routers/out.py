from fastapi import APIRouter, HTTPException
from fastapi.responses import RedirectResponse

from app.dependencies import DbSession
from app.models import Click, Product, User

router = APIRouter(prefix="/out", tags=["affiliate"])


@router.get("/{product_id}")
def redirect_to_merchant(
    product_id: int, db: DbSession, user_id: str | None = None
) -> RedirectResponse:
    """Log the outbound click, then redirect to the merchant.

    user_id is a query param because the in-app browser cannot send our headers.
    Later: inject affiliate params from a per-merchant affiliate_url_template here.
    """
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(404, "Product not found")
    known_user = user_id if user_id and db.get(User, user_id) else None
    db.add(Click(user_id=known_user, product_id=product_id))
    db.commit()
    return RedirectResponse(product.product_url, status_code=307)
