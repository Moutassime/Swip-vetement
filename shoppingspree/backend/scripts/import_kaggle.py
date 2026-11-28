"""Import a sample of the H&M catalogue (Kaggle) into SQLite.

Usage: python scripts/import_kaggle.py [limit]
Downloads articles.csv first if missing, then only the photos of the sampled products.
"""

import sys
from pathlib import Path

from sqlalchemy import select

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db import Base, SessionLocal, engine  # noqa: E402
from app.models import Product  # noqa: E402
from app.providers import HMProvider, ProductProvider  # noqa: E402
from scripts import fetch_kaggle  # noqa: E402


def import_products(provider: ProductProvider) -> int:
    """Upsert products by (source, external_id). Returns the number imported."""
    Base.metadata.create_all(engine)
    count = 0
    with SessionLocal() as db:
        for data in provider.fetch():
            existing = db.scalar(
                select(Product).where(
                    Product.source == data["source"], Product.external_id == data["external_id"]
                )
            )
            if existing:
                for key, value in data.items():
                    setattr(existing, key, value)
            else:
                db.add(Product(**data))
            count += 1
        db.commit()
    return count


if __name__ == "__main__":
    if not (fetch_kaggle.DATA_DIR / "articles.csv").exists():
        fetch_kaggle.fetch_articles()
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 1200
    provider = HMProvider(fetch_kaggle.DATA_DIR, fetch_kaggle.IMAGE_DIR, limit)
    fetch_kaggle.fetch_images(provider.candidate_ids())
    print(f"imported {import_products(provider)} products")
