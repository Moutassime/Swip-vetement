from pydantic import BaseModel, ConfigDict, Field

from app.models import SwipeAction, Vote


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
    dwell_ms: int | None = Field(default=None, ge=0)


class SwipeOut(BaseModel):
    taste: list[str]


class CheckoutIn(BaseModel):
    product_id: int
    return_url: str  # app deep link the browser goes back to after payment


class CheckoutOut(BaseModel):
    order_id: int
    checkout_url: str


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    amount: float
    currency: str
    status: str


class UndoOut(BaseModel):
    product: ProductOut
    taste: list[str]


class LikeOut(ProductOut):
    superliked: bool = False
    price_at_like: float | None = None  # set when the price dropped since the like


class PreferencesIn(BaseModel):
    gender: str | None = None
    budget_max: float | None = Field(default=None, gt=0)
    categories: list[str] = []


class PreferencesOut(PreferencesIn):
    onboarded: bool


class StylistIn(BaseModel):
    message: str = Field(min_length=1, max_length=500)


class StylistOut(BaseModel):
    reply: str
    products: list[ProductOut]


class ShareIn(BaseModel):
    product_ids: list[int] = Field(default_factory=list, max_length=30)


class ShareOut(BaseModel):
    code: str
    url: str


class SharedItem(ProductOut):
    likes: int
    dislikes: int


class ShareDetail(BaseModel):
    code: str
    url: str
    items: list[SharedItem]


class VoteIn(BaseModel):
    product_id: int
    vote: Vote
    voter_id: str = Field(min_length=8, max_length=64)
