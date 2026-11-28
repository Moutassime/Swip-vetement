"""Accounts, follows and chat between friends (two people who follow each other).

Hackathon scope: the account is attached to the phone's X-User-Id, and logging in just hands
the phone that account's id. No tokens, no blocking or reporting yet.
"""

import hashlib
import re
import secrets
import uuid
from datetime import datetime
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.dependencies import CurrentUserId, DbSession
from app.models import Account, Follow, Message, Product, Repost, Swipe
from app.routers.wardrobe import MAX_PHOTO_BYTES, PHOTO_TYPES
from app.schemas import ProductOut
from app.style_stats import Wardrobe, wardrobe

router = APIRouter(tags=["social"])

USERNAME = re.compile(r"^[a-z0-9._]{3,30}$")
GRID_LIMIT = 30


# --- schemas -------------------------------------------------------------------------------


class SignupIn(BaseModel):
    username: str
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=6, max_length=128)
    display_name: str = Field(default="", max_length=50)


class LoginIn(BaseModel):
    login: str  # username or email
    password: str


class ProfilePatch(BaseModel):
    display_name: str | None = Field(default=None, max_length=50)
    bio: str | None = Field(default=None, max_length=150)


class PersonOut(BaseModel):
    username: str
    display_name: str
    avatar_url: str | None
    is_following: bool = False
    follows_me: bool = False

    @property
    def is_friend(self) -> bool:
        return self.is_following and self.follows_me


class ProfileOut(PersonOut):
    bio: str
    followers: int
    following: int
    likes_count: int
    is_me: bool
    friend: bool
    likes: list[ProductOut]
    reposts: list[ProductOut]
    wardrobe: Wardrobe


class SessionOut(BaseModel):
    user_id: str  # the phone stores it as its X-User-Id
    profile: ProfileOut


class MessageIn(BaseModel):
    text: str | None = Field(default=None, max_length=2000)
    product_id: int | None = None


class MessageOut(BaseModel):
    id: int
    mine: bool
    text: str | None
    product: ProductOut | None
    image_url: str | None
    created_at: datetime


class ConversationOut(BaseModel):
    friend: PersonOut
    last_message: MessageOut | None


# --- helpers -------------------------------------------------------------------------------


def hash_password(password: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=salt.encode(), n=2**14, r=8, p=1).hex()
    return f"scrypt${salt}${digest}"


def check_password(password: str, stored: str) -> bool:
    _, salt, _ = stored.split("$")
    return secrets.compare_digest(hash_password(password, salt), stored)


def _media_url(path: str | None) -> str | None:
    return f"/media/{path}" if path else None


async def _save_photo(photo: UploadFile, folder: str) -> str:
    suffix = PHOTO_TYPES.get(photo.content_type or "")
    if suffix is None:
        raise HTTPException(415, "Photo must be JPEG, PNG, WebP or HEIC")
    data = await photo.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(413, "Photo too large (8 MB max)")
    name = f"{folder}/{uuid.uuid4().hex}{suffix}"
    target = Path(settings.media_dir) / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return name


def _me(db: Session, user_id: str) -> Account:
    account = db.get(Account, user_id)
    if account is None:
        raise HTTPException(401, "Create an account first")
    return account


def _by_username(db: Session, username: str) -> Account:
    account = db.scalar(select(Account).where(Account.username == username.lower()))
    if account is None:
        raise HTTPException(404, "User not found")
    return account


def _follows(db: Session, follower: str, followee: str) -> bool:
    query = select(Follow.id).where(Follow.follower_id == follower, Follow.followee_id == followee)
    return db.scalar(query) is not None


def _person(db: Session, account: Account, viewer_id: str) -> PersonOut:
    return PersonOut(
        username=account.username,
        display_name=account.display_name,
        avatar_url=_media_url(account.avatar_path),
        is_following=_follows(db, viewer_id, account.user_id),
        follows_me=_follows(db, account.user_id, viewer_id),
    )


def _profile(db: Session, account: Account, viewer_id: str) -> ProfileOut:
    person = _person(db, account, viewer_id)
    liked = (
        select(Product)
        .join(Swipe, Swipe.product_id == Product.id)
        .where(Swipe.user_id == account.user_id, Swipe.action.in_(("like", "superlike")))
    )
    count = func.count(Follow.id)
    all_liked = list(db.scalars(liked))
    return ProfileOut(
        **person.model_dump(),
        bio=account.bio,
        followers=db.scalar(select(count).where(Follow.followee_id == account.user_id)) or 0,
        following=db.scalar(select(count).where(Follow.follower_id == account.user_id)) or 0,
        likes_count=len(all_liked),
        is_me=account.user_id == viewer_id,
        friend=person.is_friend,
        likes=[
            ProductOut.model_validate(p)
            for p in db.scalars(liked.order_by(Swipe.id.desc()).limit(GRID_LIMIT))
        ],
        reposts=[
            ProductOut.model_validate(p)
            for p in db.scalars(
                select(Product)
                .join(Repost, Repost.product_id == Product.id)
                .where(Repost.user_id == account.user_id)
                .order_by(Repost.id.desc())
                .limit(GRID_LIMIT)
            )
        ],
        wardrobe=wardrobe(all_liked),
    )


def _friend(db: Session, user_id: str, username: str) -> Account:
    """The other person, if you follow each other: only friends can chat."""
    other = _by_username(db, username)
    if not (_follows(db, user_id, other.user_id) and _follows(db, other.user_id, user_id)):
        raise HTTPException(403, "You can only message friends (people who follow you back)")
    return other


def _message_out(db: Session, message: Message, viewer_id: str) -> MessageOut:
    product = db.get(Product, message.product_id) if message.product_id else None
    return MessageOut(
        id=message.id,
        mine=message.sender_id == viewer_id,
        text=message.text,
        product=ProductOut.model_validate(product) if product else None,
        image_url=_media_url(message.image_path),
        created_at=message.created_at,
    )


def _between(a: str, b: str):  # noqa: ANN202 - SQLAlchemy clause
    return or_(
        and_(Message.sender_id == a, Message.recipient_id == b),
        and_(Message.sender_id == b, Message.recipient_id == a),
    )


# --- accounts ------------------------------------------------------------------------------


@router.post("/auth/signup", status_code=201)
def signup(body: SignupIn, db: DbSession, user_id: CurrentUserId) -> SessionOut:
    """Turns this phone's anonymous user into an account: its swipes and likes are kept."""
    username = body.username.strip().lower()
    if not USERNAME.match(username):
        raise HTTPException(422, "Pseudo : 3 à 30 caractères, lettres, chiffres, . ou _")
    if db.get(Account, user_id):
        raise HTTPException(409, "Ce téléphone a déjà un compte : déconnecte-toi d'abord")
    if db.scalar(select(Account).where(Account.username == username)):
        raise HTTPException(409, "Ce pseudo est déjà pris")
    email = body.email.strip().lower()
    if db.scalar(select(Account).where(Account.email == email)):
        raise HTTPException(409, "Cet e-mail a déjà un compte")
    account = Account(
        user_id=user_id,
        username=username,
        email=email,
        password_hash=hash_password(body.password),
        display_name=body.display_name.strip() or username,
    )
    db.add(account)
    db.commit()
    return SessionOut(user_id=user_id, profile=_profile(db, account, user_id))


@router.post("/auth/login")
def login(body: LoginIn, db: DbSession) -> SessionOut:
    key = body.login.strip().lower()
    account = db.scalar(select(Account).where(or_(Account.username == key, Account.email == key)))
    if account is None or not check_password(body.password, account.password_hash):
        raise HTTPException(401, "Pseudo ou mot de passe incorrect")
    return SessionOut(user_id=account.user_id, profile=_profile(db, account, account.user_id))


# --- profiles and follows ------------------------------------------------------------------


@router.get("/people/me")
def my_profile(db: DbSession, user_id: CurrentUserId) -> ProfileOut:
    return _profile(db, _me(db, user_id), user_id)


@router.patch("/people/me")
def edit_profile(body: ProfilePatch, db: DbSession, user_id: CurrentUserId) -> ProfileOut:
    account = _me(db, user_id)
    if body.display_name is not None:
        account.display_name = body.display_name.strip() or account.username
    if body.bio is not None:
        account.bio = body.bio.strip()
    db.commit()
    return _profile(db, account, user_id)


@router.post("/people/me/avatar")
async def set_avatar(
    db: DbSession, user_id: CurrentUserId, photo: Annotated[UploadFile, File()]
) -> ProfileOut:
    account = _me(db, user_id)
    account.avatar_path = await _save_photo(photo, "avatars")
    db.commit()
    return _profile(db, account, user_id)


@router.get("/people")
def search_people(
    db: DbSession, user_id: CurrentUserId, q: Annotated[str, Query(max_length=30)] = ""
) -> list[PersonOut]:
    """Usernames or names starting with q (everyone, newest first, when q is empty)."""
    query = select(Account).where(Account.user_id != user_id)
    if q.strip():
        like = f"{q.strip().lower()}%"
        query = query.where(or_(Account.username.like(like), Account.display_name.ilike(like)))
    accounts = db.scalars(query.order_by(Account.created_at.desc()).limit(30))
    return [_person(db, a, user_id) for a in accounts]


@router.get("/people/{username}")
def get_profile(username: str, db: DbSession, user_id: CurrentUserId) -> ProfileOut:
    return _profile(db, _by_username(db, username), user_id)


@router.post("/people/{username}/follow")
def follow(username: str, db: DbSession, user_id: CurrentUserId) -> ProfileOut:
    _me(db, user_id)
    other = _by_username(db, username)
    if other.user_id == user_id:
        raise HTTPException(422, "Tu ne peux pas te suivre toi-même")
    if not _follows(db, user_id, other.user_id):
        db.add(Follow(follower_id=user_id, followee_id=other.user_id))
        db.commit()
    return _profile(db, other, user_id)


@router.delete("/people/{username}/follow")
def unfollow(username: str, db: DbSession, user_id: CurrentUserId) -> ProfileOut:
    other = _by_username(db, username)
    row = db.scalar(
        select(Follow).where(Follow.follower_id == user_id, Follow.followee_id == other.user_id)
    )
    if row:
        db.delete(row)
        db.commit()
    return _profile(db, other, user_id)


# --- chat ----------------------------------------------------------------------------------


@router.get("/conversations")
def conversations(db: DbSession, user_id: CurrentUserId) -> list[ConversationOut]:
    """All friends, with the latest message first (friends you never talked to come last)."""
    following = select(Follow.followee_id).where(Follow.follower_id == user_id)
    followers = select(Follow.follower_id).where(Follow.followee_id == user_id)
    friends = db.scalars(
        select(Account).where(Account.user_id.in_(following), Account.user_id.in_(followers))
    )
    result = []
    for friend in friends:
        last = db.scalar(
            select(Message)
            .where(_between(user_id, friend.user_id))
            .order_by(Message.id.desc())
            .limit(1)
        )
        result.append(
            ConversationOut(
                friend=_person(db, friend, user_id),
                last_message=_message_out(db, last, user_id) if last else None,
            )
        )
    result.sort(key=lambda c: c.last_message.id if c.last_message else 0, reverse=True)
    return result


@router.get("/conversations/{username}")
def messages(
    username: str,
    db: DbSession,
    user_id: CurrentUserId,
    after_id: Annotated[int, Query(ge=0)] = 0,
) -> list[MessageOut]:
    """Oldest first; pass the last id you have in `after_id` to poll for new ones."""
    friend = _friend(db, user_id, username)
    rows = db.scalars(
        select(Message)
        .where(_between(user_id, friend.user_id), Message.id > after_id)
        .order_by(Message.id)
        .limit(200)
    )
    return [_message_out(db, m, user_id) for m in rows]


@router.post("/conversations/{username}", status_code=201)
def send_message(
    username: str, body: MessageIn, db: DbSession, user_id: CurrentUserId
) -> MessageOut:
    """Text and/or a product card (the "send to a friend" button sends just the product)."""
    friend = _friend(db, user_id, username)
    text = (body.text or "").strip() or None
    if text is None and body.product_id is None:
        raise HTTPException(422, "Empty message")
    if body.product_id is not None and db.get(Product, body.product_id) is None:
        raise HTTPException(404, "Product not found")
    message = Message(
        sender_id=user_id, recipient_id=friend.user_id, text=text, product_id=body.product_id
    )
    db.add(message)
    db.commit()
    return _message_out(db, message, user_id)


@router.post("/conversations/{username}/photo", status_code=201)
async def send_photo(
    username: str, db: DbSession, user_id: CurrentUserId, photo: Annotated[UploadFile, File()]
) -> MessageOut:
    friend = _friend(db, user_id, username)
    message = Message(
        sender_id=user_id, recipient_id=friend.user_id, image_path=await _save_photo(photo, "chat")
    )
    db.add(message)
    db.commit()
    return _message_out(db, message, user_id)


# --- reposts: double tap on a photo shares the outfit with your followers ----------------------


class RepostIn(BaseModel):
    product_id: int


class RepostOut(BaseModel):
    person: PersonOut
    product: ProductOut
    created_at: datetime


@router.post("/reposts", status_code=201)
def repost(body: RepostIn, db: DbSession, user_id: CurrentUserId) -> dict[str, bool]:
    """Idempotent: reposting twice keeps one repost."""
    if db.get(Product, body.product_id) is None:
        raise HTTPException(404, "Article introuvable")
    exists = db.scalar(
        select(Repost).where(Repost.user_id == user_id, Repost.product_id == body.product_id)
    )
    if exists is None:
        db.add(Repost(user_id=user_id, product_id=body.product_id))
        db.commit()
    return {"reposted": True}


@router.delete("/reposts/{product_id}", status_code=204)
def unrepost(product_id: int, db: DbSession, user_id: CurrentUserId) -> None:
    found = db.scalar(
        select(Repost).where(Repost.user_id == user_id, Repost.product_id == product_id)
    )
    if found:
        db.delete(found)
        db.commit()


@router.get("/reposts/feed")
def repost_feed(db: DbSession, user_id: CurrentUserId) -> list[RepostOut]:
    """Latest reposts of the people you follow, newest first."""
    followed = select(Follow.followee_id).where(Follow.follower_id == user_id)
    rows = db.execute(
        select(Repost, Account, Product)
        .join(Account, Account.user_id == Repost.user_id)
        .join(Product, Product.id == Repost.product_id)
        .where(Repost.user_id.in_(followed))
        .order_by(Repost.id.desc())
        .limit(50)
    ).all()
    return [
        RepostOut(
            person=_person(db, account, user_id),
            product=ProductOut.model_validate(product),
            created_at=r.created_at,
        )
        for r, account, product in rows
    ]
