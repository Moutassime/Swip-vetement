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


class FeedProductOut(ProductOut):
    compatibility: int = Field(ge=0, le=100, default=50)
    reasons: list[str] = Field(default_factory=list, max_length=2)


class FeedOut(BaseModel):
    products: list[FeedProductOut]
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


class CartAddIn(BaseModel):
    product_id: int
    quantity: int = Field(default=1, ge=1, le=99)


class CartQuantityIn(BaseModel):
    quantity: int = Field(ge=1, le=99)


class CartItemOut(BaseModel):
    product: ProductOut
    quantity: int
    line_total: float


class CartOut(BaseModel):
    items: list[CartItemOut]
    item_count: int
    subtotal: float
    currency: str = "EUR"


class CartCheckoutOut(BaseModel):
    cart_order_id: int
    checkout_url: str


class CartOrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    amount: float
    currency: str
    status: str


class UndoOut(BaseModel):
    product: ProductOut
    taste: list[str]


class LikeOut(ProductOut):
    superliked: bool = False
    price_at_like: float | None = None  # set when the price dropped since the like


class StyleTagOut(BaseModel):
    tag: str
    kind: str
    score: float
    percentage: int = Field(ge=0, le=100)


class StyleProfileOut(BaseModel):
    swipe_count: int
    likes_count: int
    tags: list[StyleTagOut]


class BusinessProductOut(BaseModel):
    product_id: int
    title: str
    brand: str
    image_url: str
    clicks: int


class BusinessBrandOut(BaseModel):
    brand: str
    likes: int


class BusinessStatsOut(BaseModel):
    clicks: int
    average_product_price: float
    conversion_rate: float
    commission_rate: float
    estimated_revenue: float
    top_clicked: list[BusinessProductOut]
    top_brands: list[BusinessBrandOut]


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


class WardrobeItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image_url: str  # path on the API host, e.g. /media/wardrobe/<file>.jpg
    category: str
    color: str
    style: str | None


class WardrobeItemPatch(BaseModel):
    category: str | None = None
    color: str | None = None
    style: str | None = None


class OutfitOut(BaseModel):
    items: list[WardrobeItemOut]
    reasons: list[str]


class MissingPieceOut(BaseModel):
    category: str
    color: str
    reason: str
    new_outfits: int
    works_with: list[WardrobeItemOut]
    products: list[ProductOut]  # économique, premium, pour toi (deduplicated)
