import uuid
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from sqlalchemy import or_, select

from app import recommender, wardrobe
from app.config import settings
from app.dependencies import CurrentUserId, DbSession
from app.models import Product, User, WardrobeItem
from app.routers.feed import user_profile
from app.schemas import (
    MissingPieceOut,
    OutfitOut,
    ProductOut,
    WardrobeItemOut,
    WardrobeItemPatch,
)

router = APIRouter(prefix="/wardrobe", tags=["wardrobe"])

MAX_PHOTO_BYTES = 8 * 1024 * 1024
PHOTO_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/heic": ".heic",
}
CATEGORIES = {
    "Topwear", "Bottomwear", "Dress", "Shoes", "Sandal", "Bags",
    "Watches", "Eyewear", "Headwear", "Belts", "Scarves",
}  # fmt: skip
STYLES = set(wardrobe.STYLE_FR)
PHOTO_DIR = "wardrobe"


def _validate(category: str | None, style: str | None) -> None:
    if category is not None and category not in CATEGORIES:
        raise HTTPException(422, f"Unknown category: {category}")
    if style is not None and style not in STYLES:
        raise HTTPException(422, f"Unknown style: {style}")


def _items(db: DbSession, user_id: str) -> list[WardrobeItem]:
    query = select(WardrobeItem).where(WardrobeItem.user_id == user_id)
    return list(db.scalars(query.order_by(WardrobeItem.id.desc())))


def _get(db: DbSession, user_id: str, item_id: int) -> WardrobeItem:
    item = db.get(WardrobeItem, item_id)
    if item is None or item.user_id != user_id:
        raise HTTPException(404, "Item not found")
    return item


def _photo_path(item: WardrobeItem) -> Path:
    return Path(settings.media_dir) / item.image_path


@router.get("")
def list_items(db: DbSession, user_id: CurrentUserId) -> list[WardrobeItemOut]:
    return [WardrobeItemOut.model_validate(i) for i in _items(db, user_id)]


@router.post("", status_code=201)
async def add_item(
    db: DbSession,
    user_id: CurrentUserId,
    photo: Annotated[UploadFile, File()],
    category: Annotated[str, Form()],
    color: Annotated[str, Form(min_length=1, max_length=30)],
    style: Annotated[str | None, Form()] = None,
) -> WardrobeItemOut:
    """Photo + the tags the user confirmed. The photo is stored under an unguessable name."""
    _validate(category, style or None)
    suffix = PHOTO_TYPES.get(photo.content_type or "")
    if suffix is None:
        raise HTTPException(415, "Photo must be JPEG, PNG, WebP or HEIC")
    data = await photo.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(413, "Photo too large (8 MB max)")
    name = f"{PHOTO_DIR}/{uuid.uuid4().hex}{suffix}"
    target = Path(settings.media_dir) / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    item = WardrobeItem(
        user_id=user_id, image_path=name, category=category, color=color, style=style or None
    )
    db.add(item)
    db.commit()
    return WardrobeItemOut.model_validate(item)


@router.patch("/{item_id}")
def update_item(
    item_id: int, body: WardrobeItemPatch, db: DbSession, user_id: CurrentUserId
) -> WardrobeItemOut:
    """Correct the tags of a piece; style can be cleared with an empty string."""
    item = _get(db, user_id, item_id)
    _validate(body.category, body.style or None)
    if body.category is not None:
        item.category = body.category
    if body.color:
        item.color = body.color
    if body.style is not None:
        item.style = body.style or None
    db.commit()
    return WardrobeItemOut.model_validate(item)


@router.delete("/{item_id}", status_code=204)
def delete_item(item_id: int, db: DbSession, user_id: CurrentUserId) -> None:
    """Removes the row and the photo file (the user stays in control of their photos)."""
    item = _get(db, user_id, item_id)
    _photo_path(item).unlink(missing_ok=True)
    db.delete(item)
    db.commit()


@router.get("/outfits")
def get_outfits(
    db: DbSession,
    user_id: CurrentUserId,
    style: Annotated[str | None, Query()] = None,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=10)] = 3,
) -> list[OutfitOut]:
    """Outfits from owned pieces only; `skip` pages through them for "another one"."""
    _validate(None, style)
    ranked = wardrobe.outfits(_items(db, user_id), style, limit=0)
    if ranked:
        skip %= len(ranked)  # cycle back to the best one after the last
    return [
        OutfitOut(items=[WardrobeItemOut.model_validate(p) for p in o.pieces], reasons=o.reasons)
        for o in (ranked[skip:] + ranked[:skip])[:limit]
    ]


@router.get("/missing")
def get_missing(db: DbSession, user_id: CurrentUserId) -> list[MissingPieceOut]:
    """Versatile pieces worth adding, each with catalogue options: cheapest, priciest, best fit.

    Respects the onboarding gender and budget, but not the category filter: the gap is the point.
    """
    user = db.get(User, user_id)
    profile = user_profile(db, user_id)
    result: list[MissingPieceOut] = []
    for gap in wardrobe.missing_pieces(_items(db, user_id)):
        query = select(Product).where(
            Product.active, Product.category == gap.category, Product.color == gap.color
        )
        if user and user.gender:
            query = query.where(or_(Product.gender == user.gender, Product.gender == "Unisex"))
        if user and user.budget_max:
            query = query.where(Product.price <= user.budget_max)
        options = list(db.scalars(query))
        if not options:
            continue
        picks = [
            min(options, key=lambda p: p.price),
            max(options, key=lambda p: p.price),
            max(options, key=lambda p: recommender.score(p.tags, profile)),
        ]
        unique = list({p.id: p for p in picks}.values())
        result.append(
            MissingPieceOut(
                category=gap.category,
                color=gap.color,
                reason=gap.reason,
                new_outfits=gap.new_outfits,
                works_with=[WardrobeItemOut.model_validate(p) for p in gap.works_with[:4]],
                products=[ProductOut.model_validate(p) for p in unique],
            )
        )
    return result
