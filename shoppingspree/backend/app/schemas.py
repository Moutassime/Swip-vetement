from pydantic import BaseModel, ConfigDict

from app.models import SwipeAction


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    brand: str
    category: str
    sub_category: str
    gender: str
    color: str
    price: float
    currency: str
    image_url: str
    tags: list[str]


class FeedOut(BaseModel):
    products: list[ProductOut]
    taste: list[str]


class SwipeIn(BaseModel):
    product_id: int
    action: SwipeAction


class SwipeOut(BaseModel):
    taste: list[str]
