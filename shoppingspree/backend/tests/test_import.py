from sqlalchemy import select, update

from app.db import SessionLocal
from app.models import Product
from scripts.import_kaggle import import_products


class OneProduct:
    """Stand-in catalogue: re-imports one product that is already in the DB."""

    def __init__(self, product: Product) -> None:
        self.data = {
            c: getattr(product, c)
            for c in ("source", "external_id", "title", "brand", "category", "sub_category",
                      "gender", "color", "price", "currency", "image_url", "product_url", "tags")
        }  # fmt: skip

    def fetch(self):  # noqa: ANN201
        yield self.data


def test_import_deactivates_products_of_an_older_catalogue() -> None:
    with SessionLocal() as db:
        was_active = db.scalars(select(Product.id).where(Product.active)).all()
        kept = db.scalars(select(Product).where(Product.active)).first()
        assert kept is not None
        old = Product(source="kaggle", external_id="old-myntra", title="Old", brand="X",
                      category="Topwear", sub_category="Tshirts", gender="Men", color="Red",
                      price=10, currency="EUR", image_url="https://cdn/x.jpg",
                      product_url="https://myntra/x", tags=[])  # fmt: skip
        db.add(old)
        db.commit()
        old_id, kept_id = old.id, kept.id
        provider = OneProduct(kept)

    try:
        assert import_products(provider) == 1
        with SessionLocal() as db:
            assert db.get(Product, old_id).active is False
            assert db.get(Product, kept_id).active is True
            active = db.scalars(select(Product.id).where(Product.active)).all()
            assert active == [kept_id]
    finally:  # the DB is shared by the whole test session: put the catalogue back
        with SessionLocal() as db:
            db.execute(update(Product).where(Product.id.in_(was_active)).values(active=True))
            db.commit()
