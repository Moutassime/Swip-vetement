from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User

DbSession = Annotated[Session, Depends(get_db)]


def get_current_user_id(
    db: DbSession, x_user_id: Annotated[str, Header(min_length=8, max_length=64)]
) -> str:
    """Anonymous identity: the phone sends its UUID in X-User-Id; create the user on first sight."""
    if db.get(User, x_user_id) is None:
        db.add(User(id=x_user_id))
        db.commit()
    return x_user_id


CurrentUserId = Annotated[str, Depends(get_current_user_id)]
