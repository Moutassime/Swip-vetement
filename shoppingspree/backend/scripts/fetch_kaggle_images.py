"""Extract the photos of imported products from the Kaggle archive and serve them locally.

Usage: python scripts/fetch_kaggle_images.py [count]   (default 200: enough for a demo)
Reads only the needed members of the ~25 GB zip (HTTP range requests), writes them to
<media_dir>/products/<id>.jpg and points Product.image_url at /media/products/<id>.jpg.
Products left without a local photo are deactivated, so the feed only shows Kaggle images.
Already-extracted photos are skipped, so the script can be re-run after an interruption.
"""

import sys
import zipfile
from pathlib import Path

from sqlalchemy import select

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import settings  # noqa: E402
from app.db import SessionLocal  # noqa: E402
from app.models import Product  # noqa: E402
from scripts.fetch_kaggle import DATASET_URL, HttpRangeFile  # noqa: E402

DEFAULT_COUNT = 200


def main(count: int = DEFAULT_COUNT) -> None:
    out_dir = Path(settings.media_dir) / "products"
    out_dir.mkdir(parents=True, exist_ok=True)
    with SessionLocal() as db:
        query = select(Product).where(Product.source == "kaggle").order_by(Product.id)
        products = list(db.scalars(query))[:count]
        todo = [p for p in products if not (out_dir / f"{p.external_id}.jpg").exists()]
        print(f"{len(products)} products, {len(todo)} photos to extract")
        if todo:
            with zipfile.ZipFile(HttpRangeFile(DATASET_URL)) as archive:
                members = {Path(n).stem: n for n in archive.namelist() if "/images/" in f"/{n}"}
                for i, product in enumerate(todo, 1):
                    member = members.get(product.external_id)
                    if member is None:
                        print(f"  missing in archive: {product.external_id}")
                        continue
                    (out_dir / f"{product.external_id}.jpg").write_bytes(archive.read(member))
                    if i % 25 == 0:
                        print(f"  {i}/{len(todo)}")
        local = 0
        for product in db.scalars(select(Product)):
            has_photo = (out_dir / f"{product.external_id}.jpg").exists()
            product.active = has_photo
            if has_photo:
                product.image_url = f"/media/products/{product.external_id}.jpg"
                local += 1
        db.commit()
    print(f"{local} products active with a local Kaggle photo")
    print("done")


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_COUNT)
