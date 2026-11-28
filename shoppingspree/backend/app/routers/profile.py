from collections import defaultdict

from fastapi import APIRouter
from sqlalchemy import func, select

from app.dependencies import CurrentUserId, DbSession
from app.models import Swipe
from app.routers.feed import user_profile
from app.schemas import StyleProfileOut, StyleTagOut

router = APIRouter(prefix="/profile", tags=["profile"])

TAG_KINDS = {
    "style": "style",
    "color": "color",
    "brand": "brand",
    "cat": "category",
    "type": "type",
    "price": "price",
}


@router.get("/style", response_model=StyleProfileOut)
def get_style_profile(db: DbSession, user_id: CurrentUserId) -> StyleProfileOut:
    profile = user_profile(db, user_id)
    swipe_count = db.scalar(select(func.count(Swipe.id)).where(Swipe.user_id == user_id)) or 0
    likes_count = (
        db.scalar(
            select(func.count(Swipe.id)).where(
                Swipe.user_id == user_id,
                Swipe.action.in_(("like", "superlike")),
            )
        )
        or 0
    )

    grouped: defaultdict[str, list[tuple[str, float]]] = defaultdict(list)
    for raw_tag, score in profile.items():
        kind, separator, value = raw_tag.partition(":")
        if separator and value and score > 0 and kind in TAG_KINDS:
            grouped[TAG_KINDS[kind]].append((value, score))

    tags: list[StyleTagOut] = []
    for kind, values in grouped.items():
        total = sum(score for _, score in values)
        for tag, score in sorted(values, key=lambda item: item[1], reverse=True)[:5]:
            tags.append(
                StyleTagOut(
                    tag=tag,
                    kind=kind,
                    score=round(score, 2),
                    percentage=min(100, round(score / total * 100)) if total else 0,
                )
            )
    tags.sort(key=lambda item: (item.kind, -item.score))
    return StyleProfileOut(swipe_count=swipe_count, likes_count=likes_count, tags=tags)
