from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import func, select

from app.dependencies import DbSession
from app.models import Click, Product, Swipe
from app.schemas import BusinessBrandOut, BusinessProductOut, BusinessStatsOut

router = APIRouter(prefix="/stats", tags=["business"])


@router.get("/business", response_model=BusinessStatsOut)
def business_stats(
    db: DbSession,
    conversion_rate: Annotated[float, Query(ge=0, le=1)] = 0.03,
    commission_rate: Annotated[float, Query(ge=0, le=1)] = 0.05,
) -> BusinessStatsOut:
    clicks = db.scalar(select(func.count(Click.id))) or 0
    average_price = db.scalar(select(func.avg(Product.price)).where(Product.active)) or 0.0

    clicked = db.execute(
        select(
            Product.id,
            Product.title,
            Product.brand,
            Product.image_url,
            func.count(Click.id).label("clicks"),
        )
        .join(Click, Click.product_id == Product.id)
        .group_by(Product.id)
        .order_by(func.count(Click.id).desc(), Product.id)
        .limit(5)
    ).all()
    brands = db.execute(
        select(Product.brand, func.count(Swipe.id).label("likes"))
        .join(Swipe, Swipe.product_id == Product.id)
        .where(Swipe.action.in_(("like", "superlike")))
        .group_by(Product.brand)
        .order_by(func.count(Swipe.id).desc(), Product.brand)
        .limit(5)
    ).all()

    return BusinessStatsOut(
        clicks=clicks,
        average_product_price=round(float(average_price), 2),
        conversion_rate=conversion_rate,
        commission_rate=commission_rate,
        estimated_revenue=round(
            clicks * conversion_rate * float(average_price) * commission_rate, 2
        ),
        top_clicked=[
            BusinessProductOut(
                product_id=row.id,
                title=row.title,
                brand=row.brand,
                image_url=row.image_url,
                clicks=row.clicks,
            )
            for row in clicked
        ],
        top_brands=[BusinessBrandOut(brand=row.brand, likes=row.likes) for row in brands],
    )
