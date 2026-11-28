"""Catalogue sources. Add an AffiliateFeedProvider (Awin, Rakuten...) next to HMProvider."""

import csv
import random
from collections.abc import Iterator
from pathlib import Path
from typing import Protocol, TypedDict


class ProductData(TypedDict):
    source: str
    external_id: str
    title: str
    brand: str
    category: str
    sub_category: str
    gender: str
    color: str
    price: float
    currency: str
    image_url: str
    product_url: str
    tags: list[str]


class ProductProvider(Protocol):
    def fetch(self) -> Iterator[ProductData]: ...


# H&M product types -> the app's categories (same vocabulary as the onboarding filters).
CATEGORIES = {
    "Topwear": ["T-shirt", "Top", "Blouse", "Sweater", "Shirt", "Vest top", "Hoodie", "Cardigan",
                "Jacket", "Blazer", "Coat", "Polo shirt"],
    "Bottomwear": ["Trousers", "Shorts", "Skirt"],
    "Dress": ["Dress", "Jumpsuit/Playsuit"],
    "Shoes": ["Sneakers", "Boots", "Other shoe", "Ballerinas", "Pumps", "Flat shoe"],
    "Sandal": ["Sandals", "Heeled sandals"],
    "Bags": ["Bag"],
    "Headwear": ["Hat/beanie", "Cap/peaked", "Hat/brim"],
    "Eyewear": ["Sunglasses"],
    "Belts": ["Belt"],
    "Scarves": ["Scarf"],
}  # fmt: skip
TYPE_TO_CATEGORY = {t: cat for cat, types in CATEGORIES.items() for t in types}
PRICE_RANGES_EUR = {
    "Topwear": (10, 60), "Bottomwear": (20, 70), "Dress": (20, 90), "Shoes": (30, 100),
    "Sandal": (20, 60), "Bags": (15, 60), "Headwear": (8, 25), "Eyewear": (10, 25),
    "Belts": (10, 30), "Scarves": (10, 35),
}  # fmt: skip
# Adult lines only; the H&M sub-lines stand in for brands.
INDEXES = {
    "Ladieswear": ("Women", "H&M"),
    "Ladies Accessories": ("Women", "H&M"),
    "Divided": ("Women", "Divided"),
    "Menswear": ("Men", "H&M Man"),
    "Sport": ("Unisex", "H&M Move"),
}


def price_band(price: float, low: float, high: float) -> str:
    third = (high - low) / 3
    return "price:€" if price < low + third else "price:€€" if price < high - third else "price:€€€"


class HMProvider:
    """H&M catalogue from Kaggle. No prices in the dataset: demo prices are generated
    deterministically from the article id. Photos are served by the API from media/products/."""

    def __init__(self, data_dir: Path, image_dir: Path, limit: int = 1200, seed: int = 42) -> None:
        self.data_dir = data_dir
        self.image_dir = image_dir
        self.limit = limit
        self.seed = seed
        self._picked: list[dict[str, str]] | None = None

    def _sample(self) -> list[dict[str, str]]:
        if self._picked is not None:
            return self._picked
        rows: list[dict[str, str]] = []
        seen_codes: set[str] = set()
        with open(self.data_dir / "articles.csv", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                # One colour per product, otherwise the feed repeats the same item.
                if (
                    row["product_type_name"] in TYPE_TO_CATEGORY
                    and row["index_name"] in INDEXES
                    and row["product_code"] not in seen_codes
                ):
                    seen_codes.add(row["product_code"])
                    rows.append(row)
        # Random sample, so the mix follows H&M's real assortment (mostly clothes, few belts).
        size = min(len(rows), round(self.limit * 1.1))  # margin for missing photos
        self._picked = random.Random(self.seed).sample(rows, size)
        return self._picked

    def candidate_ids(self) -> list[str]:
        """Article ids whose photo must be on disk before fetch()."""
        return [row["article_id"] for row in self._sample()]

    def fetch(self) -> Iterator[ProductData]:
        rows = [r for r in self._sample() if (self.image_dir / f"{r['article_id']}.jpg").exists()]
        for row in rows[: self.limit]:
            article_id = row["article_id"]
            category = TYPE_TO_CATEGORY[row["product_type_name"]]
            gender, brand = INDEXES[row["index_name"]]
            low, high = PRICE_RANGES_EUR[category]
            price = round(random.Random(article_id).uniform(low, high)) - 0.01
            style = "Sports" if row["index_name"] == "Sport" else "Casual"
            color = row["colour_group_name"]  # "Dark Blue" for display; the tag uses "Blue"
            name = row["prod_name"].strip()
            title = name.title() if name.isupper() else name  # "CALEXICO" -> "Calexico"
            tags = [
                f"brand:{brand}",
                f"cat:{category}",
                f"type:{row['product_type_name']}",
                f"color:{row['perceived_colour_master_name']}",
                f"pattern:{row['graphical_appearance_name']}",
                f"fabric:{row['garment_group_name']}",
                f"section:{row['section_name']}",
                f"style:{style}",
                f"gender:{gender}",
                price_band(price, low, high),
            ]
            tags = [t for t in tags if not t.endswith(("Unknown", "undefined", ":"))]
            yield ProductData(
                source="hm",
                external_id=article_id,
                title=title,
                brand=brand,
                category=category,
                sub_category=row["product_type_name"],
                gender=gender,
                color=color,
                price=price,
                currency="EUR",
                image_url=f"/media/products/{article_id}.jpg",  # relative: the app adds its API URL
                product_url=f"https://www2.hm.com/fr_fr/productpage.{article_id}.html",
                tags=tags,
            )
