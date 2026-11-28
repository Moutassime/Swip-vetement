from fastapi import APIRouter

from app.dependencies import CurrentUserId, DbSession
from app.models import User
from app.schemas import PreferencesIn, PreferencesOut

router = APIRouter(prefix="/users", tags=["users"])


def _out(user: User) -> PreferencesOut:
    return PreferencesOut(
        gender=user.gender,
        budget_max=user.budget_max,
        categories=user.categories or [],
        onboarded=bool(user.gender or user.budget_max or user.categories),
    )


@router.get("/me")
def get_preferences(db: DbSession, user_id: CurrentUserId) -> PreferencesOut:
    user = db.get(User, user_id)
    assert user is not None  # created by get_current_user_id
    return _out(user)


@router.put("/me")
def set_preferences(body: PreferencesIn, db: DbSession, user_id: CurrentUserId) -> PreferencesOut:
    """Onboarding answers; they become hard filters on the feed."""
    user = db.get(User, user_id)
    assert user is not None
    user.gender = body.gender if body.gender in ("Men", "Women") else None
    user.budget_max = body.budget_max
    user.categories = body.categories
    db.commit()
    return _out(user)
