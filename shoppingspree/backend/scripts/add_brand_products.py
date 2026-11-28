"""Add catalogue products from as many different brands as possible, with Kaggle photos.

Usage: python scripts/add_brand_products.py [count]   (default 400)
Picks new styles.csv rows round-robin across brands (brands not in the catalogue yet first),
extracts each photo from the Kaggle zip and inserts the products in batches of 50, committing
after each batch: an interruption keeps what is done, and a re-run skips existing products.
"""

import random
import sys
import zipfile
from collections import defaultdict
from collections.abc import Iterator, Sequence
from pathlib import Path

from sqlalchemy import select

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import settings  # noqa: E402
from app.db import Base, SessionLocal, engine  # noqa: E402
from app.models import Product  # noqa: E402
from app.providers import brand_from_title, eligible_rows, to_product  # noqa: E402
from scripts.fetch_kaggle import DATA_DIR, DATASET_URL, HttpRangeFile  # noqa: E402

DEFAULT_COUNT = 400
BATCH = 50

Row = tuple[dict[str, str], str]


def chunks[T](items: Sequence[T], size: int) -> Iterator[Sequence[T]]:
    for start in range(0, len(items), size):
        yield items[start : start + size]


def pick_by_brand(rows: list[Row], known_brands: set[str], count: int, seed: int = 7) -> list[Row]:
    """Round-robin across brands: one product per brand per round, unseen brands first."""
    by_brand: defaultdict[str, list[Row]] = defaultdict(list)
    for row in rows:
        by_brand[brand_from_title(row[0]["productDisplayName"])].append(row)
    rng = random.Random(seed)
    for group in by_brand.values():
        rng.shuffle(group)
    brands = sorted(by_brand, key=lambda b: (b in known_brands, -len(by_brand[b]), b))
    picked: list[Row] = []
    for i in range(max((len(g) for g in by_brand.values()), default=0)):
        for brand in brands:
            if i < len(by_brand[brand]):
                picked.append(by_brand[brand][i])
                if len(picked) == count:
                    return picked
    return picked


def main(count: int = DEFAULT_COUNT) -> None:
    Base.metadata.create_all(engine)
    out_dir = Path(settings.media_dir) / "products"
    out_dir.mkdir(parents=True, exist_ok=True)
    with SessionLocal() as db:
        existing = set(db.scalars(select(Product.external_id).where(Product.source == "kaggle")))
        known_brands = set(db.scalars(select(Product.brand).where(Product.active)))
    fresh = [r for r in eligible_rows(DATA_DIR) if r[0]["id"] not in existing]
    picked = pick_by_brand(fresh, known_brands, count)
    new_brands = {brand_from_title(r[0]["productDisplayName"]) for r in picked} - known_brands
    print(f"{len(picked)} products to add, {len(new_brands)} new brands")

    added = 0
    with zipfile.ZipFile(HttpRangeFile(DATASET_URL)) as archive:
        members = {Path(n).stem: n for n in archive.namelist() if "/images/" in f"/{n}"}
        for batch in chunks(picked, BATCH):
            with SessionLocal() as db:
                for row, _link in batch:
                    member = members.get(row["id"])
                    if member is None:
                        continue
                    (out_dir / f"{row['id']}.jpg").write_bytes(archive.read(member))
                    data = to_product(row, f"/media/products/{row['id']}.jpg")
                    db.add(Product(**data))
                    added += 1
                db.commit()
            print(f"  {added}/{len(picked)}")
    print(f"done: {added} products added")


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_COUNT)
