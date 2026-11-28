"""Friends chat: add a friend by code, send texts and product references (polled by the app)."""

import secrets
from datetime import datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import and_, or_, select

from app.dependencies import CurrentUserId, DbSession
from app.models import ChatProfile, Friendship, Message, Product
from app.schemas import ProductOut

router = APIRouter(prefix="/chat", tags=["chat"])

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no 0/O/1/I: easy to read aloud


class ProfileIn(BaseModel):
    name: str = Field(min_length=1, max_length=30)


class ProfileOut(BaseModel):
    code: str
    name: str | None


class FriendIn(BaseModel):
    code: str = Field(min_length=4, max_length=8)


class FriendOut(ProfileOut):
    last_message: str | None = None
    last_at: datetime | None = None


class MessageIn(BaseModel):
    text: str | None = Field(default=None, max_length=1000)
    product_id: int | None = None

    @model_validator(mode="after")
    def not_empty(self) -> "MessageIn":
        if not (self.text and self.text.strip()) and self.product_id is None:
            raise ValueError("text or product_id is required")
        return self


class MessageOut(BaseModel):
    id: int
    mine: bool
    text: str | None
    product: ProductOut | None
    created_at: datetime


def _profile(db: DbSession, user_id: str) -> ChatProfile:
    profile = db.get(ChatProfile, user_id)
    if profile is None:
        code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        while db.scalar(select(ChatProfile).where(ChatProfile.code == code)):
            code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        profile = ChatProfile(user_id=user_id, code=code)
        db.add(profile)
        db.commit()
    return profile


def _friend(db: DbSession, user_id: str, code: str) -> ChatProfile:
    """The friend behind a code; 404 unless you are friends (you can only write to friends)."""
    friend = db.scalar(select(ChatProfile).where(ChatProfile.code == code.upper()))
    if friend is None or db.get(Friendship, (user_id, friend.user_id)) is None:
        raise HTTPException(404, "Ami introuvable")
    return friend


def _between(a: str, b: str):  # noqa: ANN202 - SQLAlchemy clause
    return or_(
        and_(Message.sender_id == a, Message.recipient_id == b),
        and_(Message.sender_id == b, Message.recipient_id == a),
    )


def _out(db: DbSession, m: Message, user_id: str) -> MessageOut:
    product = db.get(Product, m.product_id) if m.product_id else None
    return MessageOut(
        id=m.id,
        mine=m.sender_id == user_id,
        text=m.text,
        product=ProductOut.model_validate(product) if product else None,
        created_at=m.created_at,
    )


@router.get("/me")
def get_me(db: DbSession, user_id: CurrentUserId) -> ProfileOut:
    p = _profile(db, user_id)
    return ProfileOut(code=p.code, name=p.name)


@router.put("/me")
def set_me(body: ProfileIn, db: DbSession, user_id: CurrentUserId) -> ProfileOut:
    p = _profile(db, user_id)
    p.name = body.name.strip()
    db.commit()
    return ProfileOut(code=p.code, name=p.name)


@router.get("/friends")
def list_friends(db: DbSession, user_id: CurrentUserId) -> list[FriendOut]:
    friends = db.scalars(
        select(ChatProfile)
        .join(Friendship, Friendship.friend_id == ChatProfile.user_id)
        .where(Friendship.user_id == user_id)
    )
    out = []
    for f in friends:
        last = db.scalar(
            select(Message).where(_between(user_id, f.user_id)).order_by(Message.id.desc()).limit(1)
        )
        preview = None
        if last:
            preview = last.text or "📦 Article partagé"
            if last.sender_id == user_id:
                preview = f"Toi : {preview}"
        out.append(FriendOut(code=f.code, name=f.name, last_message=preview,
                             last_at=last.created_at if last else None))  # fmt: skip
    return sorted(out, key=lambda f: f.last_at or datetime.min, reverse=True)


@router.post("/friends", status_code=201)
def add_friend(body: FriendIn, db: DbSession, user_id: CurrentUserId) -> FriendOut:
    _profile(db, user_id)
    friend = db.scalar(select(ChatProfile).where(ChatProfile.code == body.code.strip().upper()))
    if friend is None:
        raise HTTPException(404, "Aucun utilisateur avec ce code")
    if friend.user_id == user_id:
        raise HTTPException(422, "C'est ton propre code")
    for a, b in ((user_id, friend.user_id), (friend.user_id, user_id)):
        if db.get(Friendship, (a, b)) is None:
            db.add(Friendship(user_id=a, friend_id=b))
    db.commit()
    return FriendOut(code=friend.code, name=friend.name)


@router.get("/friends/{code}/messages")
def list_messages(
    code: str, db: DbSession, user_id: CurrentUserId, after_id: int = 0
) -> list[MessageOut]:
    """Messages after `after_id`, oldest first: the app polls with the last id it has."""
    friend = _friend(db, user_id, code)
    rows = db.scalars(
        select(Message)
        .where(_between(user_id, friend.user_id), Message.id > after_id)
        .order_by(Message.id)
        .limit(200)
    )
    return [_out(db, m, user_id) for m in rows]


@router.post("/friends/{code}/messages", status_code=201)
def send_message(code: str, body: MessageIn, db: DbSession, user_id: CurrentUserId) -> MessageOut:
    friend = _friend(db, user_id, code)
    if body.product_id is not None and db.get(Product, body.product_id) is None:
        raise HTTPException(404, "Article introuvable")
    m = Message(
        sender_id=user_id,
        recipient_id=friend.user_id,
        text=body.text.strip() if body.text else None,
        product_id=body.product_id,
    )
    db.add(m)
    db.commit()
    return _out(db, m, user_id)
