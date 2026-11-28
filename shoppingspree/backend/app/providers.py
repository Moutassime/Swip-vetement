"""Catalogue sources. Add an AffiliateFeedProvider (Awin, Rakuten...) next to KaggleProvider."""

import csv
import random
import re
from collections import defaultdict
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Protocol, TypedDict

import httpx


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


KEPT_SUBCATEGORIES = {
    "Topwear", "Bottomwear", "Dress", "Shoes", "Sandal", "Bags",
    "Watches", "Eyewear", "Headwear", "Belts", "Scarves",
}  # fmt: skip
PRICE_RANGES_EUR = {
    "Topwear": (15, 70), "Bottomwear": (25, 90), "Dress": (30, 120), "Shoes": (45, 160),
    "Sandal": (20, 70), "Bags": (30, 180), "Watches": (60, 300), "Eyewear": (25, 150),
    "Headwear": (12, 40), "Belts": (15, 50), "Scarves": (12, 45),
}  # fmt: skip
GENDER_WORDS = re.compile(r"\b(Men|Man|Mens|Wom[ae]n|Womens|Boys?|Girls?|Unisex|Kids|Infants?)\b")


def brand_from_title(title: str) -> str:
    """Kaggle titles look like 'Peter England Men Party Blue Jeans': brand precedes the gender."""
    match = GENDER_WORDS.search(title)
    brand = title[: match.start()].strip() if match else ""
    brand = brand or title.split()[0]
    return brand.title() if brand.isupper() and len(brand) > 4 else brand  # ADIDAS -> Adidas


def price_band(price: float, low: float, high: float) -> str:
    third = (high - low) / 3
    return "price:€" if price < low + third else "price:€€" if price < high - third else "price:€€€"


def make_tags(row: dict[str, str], brand: str, band: str) -> list[str]:
    tags = [
        f"brand:{brand}",
        f"cat:{row['subCategory']}",
        f"type:{row['articleType']}",
        f"color:{row['baseColour']}",
        f"style:{row['usage']}",
        f"gender:{row['gender']}",
        band,
    ]
    return [t for t in tags if not t.endswith(":") and not t.endswith(":NA")]


def image_alive(client: httpx.Client, url: str) -> bool:
    try:
        return client.head(url).status_code == 200
    except httpx.HTTPError:
        return False


def eligible_rows(data_dir: Path) -> list[tuple[dict[str, str], str]]:
    """styles.csv rows we can sell (kept categories, not ethnic wear, with a photo link)."""
    with open(data_dir / "images.csv", encoding="utf-8") as f:
        links = {r["filename"].removesuffix(".jpg"): r["link"] for r in csv.DictReader(f)}
    rows: list[tuple[dict[str, str], str]] = []
    with open(data_dir / "styles.csv", encoding="utf-8", errors="replace") as f:
        for row in csv.DictReader(f):
            link = links.get(row["id"], "")
            if (
                row["subCategory"] in KEPT_SUBCATEGORIES
                and row["usage"] != "Ethnic"
                and link.startswith("http")
                and row["productDisplayName"]
            ):
                rows.append((row, link.replace("http://", "https://")))
    return rows


def to_product(row: dict[str, str], image_url: str) -> ProductData:
    """One styles.csv row -> catalogue product (demo price, deterministic per id)."""
    low, high = PRICE_RANGES_EUR[row["subCategory"]]
    price = round(random.Random(row["id"]).uniform(low, high)) - 0.01
    brand = brand_from_title(row["productDisplayName"])
    return ProductData(
        source="kaggle",
        external_id=row["id"],
        title=row["productDisplayName"],
        brand=brand,
        category=row["subCategory"],
        sub_category=row["articleType"],
        gender=row["gender"],
        color=row["baseColour"],
        price=price,
        currency="EUR",
        image_url=image_url,
        product_url=f"https://www.myntra.com/{row['id']}",
        tags=make_tags(row, brand, price_band(price, low, high)),
    )


class KaggleProvider:
    """Kaggle 'Fashion Product Images' (Myntra). No prices in the dataset: demo prices are
    generated deterministically from the product id."""

    def __init__(self, data_dir: Path, limit: int = 600, seed: int = 42) -> None:
        self.data_dir = data_dir
        self.limit = limit
        self.seed = seed

    def _sample(self) -> list[tuple[dict[str, str], str]]:
        groups: defaultdict[str, list[tuple[dict[str, str], str]]] = defaultdict(list)
        for row, link in eligible_rows(self.data_dir):
            groups[row["articleType"]].append((row, link))
        rng = random.Random(self.seed)
        for rows in groups.values():
            rng.shuffle(rows)
        # Round-robin across article types so T-shirts don't flood the catalogue.
        picked: list[tuple[dict[str, str], str]] = []
        lists = sorted(groups.values(), key=len, reverse=True)
        for i in range(max(map(len, lists))):
            picked += [rows[i] for rows in lists if i < len(rows)]
            if len(picked) >= self.limit * 1.2:  # margin for dead images
                break
        return picked

    def fetch(self) -> Iterator[ProductData]:
        candidates = self._sample()
        with httpx.Client(timeout=10) as client, ThreadPoolExecutor(32) as pool:
            alive = list(pool.map(lambda c: image_alive(client, c[1]), candidates))
        kept = [c for c, ok in zip(candidates, alive, strict=True) if ok][: self.limit]
        for row, image_url in kept:
            yield to_product(row, image_url)
