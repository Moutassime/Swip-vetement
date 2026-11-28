"""Deezer-style "your wardrobe" summary, computed from the products a user liked."""

from collections import Counter
from collections.abc import Sequence

from pydantic import BaseModel

from app.models import Product

MIN_LIKES = 3  # below this, a "you dress mostly X" headline would be noise

# Style families, checked in this order (first match wins). Built on H&M tags.
STREET_TYPES = {"Hoodie", "Sneakers", "Cap/peaked", "Hat/beanie"}
STREET_PATTERNS = {"Front print", "Placement print", "Denim"}
STREET_SECTIONS = {"Contemporary Street", "Divided Projects", "Men Project", "Divided Asia keys"}
CHIC_TYPES = {"Blazer", "Coat", "Blouse", "Shirt", "Pumps", "Heeled sandals"}
CHIC_WORDS = ("Tailoring", "Premium", "Smart", "Edition")
ROMANTIC_PATTERNS = {"Lace", "Embroidery", "Dot", "Sequin", "Glittering/Metallic"}

COLOR_NAMES = {
    "Black": "Noir", "White": "Blanc", "Blue": "Bleu", "Grey": "Gris", "Pink": "Rose",
    "Red": "Rouge", "Beige": "Beige", "Brown": "Marron", "Green": "Vert", "Khaki green": "Kaki",
    "Yellow": "Jaune", "Orange": "Orange", "Lilac Purple": "Lilas", "Turquoise": "Turquoise",
    "Mole": "Taupe", "Metal": "Métal", "Yellowish Green": "Vert anis", "Bluish Green": "Vert d’eau",
    "Lilac": "Lilas", "Navy Blue": "Bleu marine",
}  # fmt: skip


class Share(BaseModel):
    label: str
    percentage: int


class BrandLikes(BaseModel):
    brand: str
    likes: int


class Wardrobe(BaseModel):
    headline: str | None  # "Tu t’habilles beaucoup en streetwear"
    styles: list[Share]
    top_brands: list[BrandLikes]
    colors: list[Share]


def _tag(tags: Sequence[str], kind: str) -> str:
    return next((t.split(":", 1)[1] for t in tags if t.startswith(f"{kind}:")), "")


def style_of(tags: Sequence[str]) -> str:
    """One style family per product."""
    kind, pattern, section = _tag(tags, "type"), _tag(tags, "pattern"), _tag(tags, "section")
    if _tag(tags, "brand") == "H&M Move" or "Sport" in section:
        return "sportswear"
    if kind in STREET_TYPES or pattern in STREET_PATTERNS or section in STREET_SECTIONS:
        return "streetwear"
    if kind in CHIC_TYPES or any(word in section for word in CHIC_WORDS):
        return "chic"
    if pattern in ROMANTIC_PATTERNS:
        return "romantique"
    if "Basic" in section:
        return "basiques"
    return "casual"


def _shares(counter: Counter[str], total: int, n: int) -> list[Share]:
    return [Share(label=k, percentage=round(v / total * 100)) for k, v in counter.most_common(n)]


def wardrobe(liked: Sequence[Product]) -> Wardrobe:
    if not liked:
        return Wardrobe(headline=None, styles=[], top_brands=[], colors=[])
    total = len(liked)
    styles = Counter(style_of(p.tags) for p in liked)
    brands = Counter(p.brand for p in liked)
    colors = Counter(COLOR_NAMES.get(c, c) for p in liked if (c := _tag(p.tags, "color")))
    shares = _shares(styles, total, 4)
    headline = None
    if total >= MIN_LIKES:
        top = shares[0]
        if top.percentage >= 40 or len(shares) == 1:
            headline = f"Tu t’habilles beaucoup en {top.label}"
        else:
            headline = f"Ton style mélange {top.label} et {shares[1].label}"
    return Wardrobe(
        headline=headline,
        styles=shares,
        top_brands=[BrandLikes(brand=b, likes=n) for b, n in brands.most_common(3)],
        colors=_shares(colors, total, 4),
    )
