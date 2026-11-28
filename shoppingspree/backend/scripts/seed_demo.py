"""Fictional users so the jury sees the social side: profiles, likes, friends and chats.

Usage: python scripts/seed_demo.py
Creates (once) 6 fictional people plus a `demo` account (password `demo1234`) that is friends
with all of them and already has conversations. Log in as `demo` on the phone to present.
Re-running does nothing for people that already exist.
"""

import random
import sys
from pathlib import Path

from sqlalchemy import select

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db import Base, SessionLocal, engine  # noqa: E402
from app.models import Account, Follow, Message, Product, Swipe, User  # noqa: E402
from app.routers.social import hash_password  # noqa: E402

PASSWORD = "demo1234"

# username, display name, bio, gender of the clothes they like, style tag, liked categories
PEOPLE = [
    ("ines.style", "Inès", "Toujours en noir 🖤 Paris", "Women", "Casual", ("Topwear", "Bags")),
    ("yanis_kicks", "Yanis", "Sneakers addict 👟", "Men", "Sports", ("Shoes", "Topwear")),
    ("sarah.mode", "Sarah", "Petits prix, grand style ✨", "Women", "Casual", ("Dress", "Shoes")),
    ("leo.street", "Léo", "Streetwear 🧢", "Men", "Casual", ("Headwear", "Bottomwear")),
    ("maya.chic", "Maya", "Chic en semaine 💼", "Women", "Formal", ("Topwear", "Watches")),
    ("noah.fit", "Noah", "Salle 5x/semaine 💪", "Men", "Sports", ("Topwear", "Shoes")),
]  # fmt: skip  # noqa: E501
DEMO = ("demo", "Toi", "Compte de démo ShoppingSpree")

# Conversations with the demo account: (friend, [(from_friend, text or None, share a product)])
CHATS = {
    "ines.style": [
        (True, "Regarde ce que j’ai trouvé 👀", True),
        (True, "Tu crois que ça m’irait ?", False),
        (False, "Trop frais, prends-le 🔥", False),
        (True, "Ok je craque, il est dans mon panier", False),
    ],
    "yanis_kicks": [
        (True, None, True),
        (True, "Les mêmes en blanc ou en noir ?", False),
        (False, "Noir sans hésiter", False),
    ],
    "sarah.mode": [
        (False, "J’ai liké une robe pour ton anniv, regarde mon profil 😉", False),
        (True, "Merciii, je regarde ça 😍", False),
    ],
    "leo.street": [(True, "Elle est dispo en M celle-là ?", True)],
}


def _user_id(username: str) -> str:
    return f"demo-user-{username.replace('.', '-').replace('_', '-')}"


def _picks(
    db, gender: str, style: str, categories: tuple[str, ...], rng: random.Random
) -> list[int]:  # noqa: ANN001
    products = db.scalars(
        select(Product).where(
            Product.active,
            Product.gender.in_((gender, "Unisex")),
            Product.category.in_(categories),
        )
    ).all()
    styled = [p for p in products if f"style:{style}" in p.tags] or list(products)
    rng.shuffle(styled)
    return [p.id for p in styled[: rng.randint(8, 14)]]


def main() -> None:
    Base.metadata.create_all(engine)
    rng = random.Random(2026)
    with SessionLocal() as db:
        created = 0
        for username, name, bio, *_ in [*PEOPLE, (*DEMO, None, None, None)]:
            if db.scalar(select(Account).where(Account.username == username)):
                continue
            uid = _user_id(username)
            if db.get(User, uid) is None:
                db.add(User(id=uid))
            db.add(
                Account(
                    user_id=uid,
                    username=username,
                    email=f"{username}@demo.shoppingspree.fr",
                    password_hash=hash_password(PASSWORD),
                    display_name=name,
                    bio=bio,
                )
            )
            created += 1
        db.flush()
        if created == 0:
            print("demo users already there")
            return

        # Likes, so each profile grid shows a style.
        for username, _, _, gender, style, categories in PEOPLE:
            uid = _user_id(username)
            for pid in _picks(db, gender, style, categories, rng):
                db.add(Swipe(user_id=uid, product_id=pid, action="like"))

        # Everyone follows everyone back: they are all friends, demo included.
        everyone = [_user_id(p[0]) for p in PEOPLE] + [_user_id(DEMO[0])]
        for a in everyone:
            for b in everyone:
                if a != b:
                    db.add(Follow(follower_id=a, followee_id=b))

        demo = _user_id(DEMO[0])
        for friend, lines in CHATS.items():
            fid = _user_id(friend)
            liked = db.scalars(select(Swipe.product_id).where(Swipe.user_id == fid)).all()
            for from_friend, text, share in lines:
                sender, recipient = (fid, demo) if from_friend else (demo, fid)
                db.add(
                    Message(
                        sender_id=sender,
                        recipient_id=recipient,
                        text=text,
                        product_id=rng.choice(liked) if share and liked else None,
                    )
                )
        db.commit()
    print(f"created {created} accounts; log in as demo / {PASSWORD}")


if __name__ == "__main__":
    main()
