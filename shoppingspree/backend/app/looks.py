"""'Complete the look': rule-based outfit pairing from catalogue tags."""

from collections.abc import Sequence

from app import recommender
from app.models import Product

# What goes with what, in display order.
PAIRINGS: dict[str, tuple[str, ...]] = {
    "Topwear": ("Bottomwear", "Shoes", "Watches", "Bags"),
    "Bottomwear": ("Topwear", "Shoes", "Belts"),
    "Dress": ("Sandal", "Bags", "Eyewear"),
    "Shoes": ("Bottomwear", "Topwear", "Bags"),
    "Sandal": ("Dress", "Topwear", "Bags"),
}
ACCESSORY_PAIRING = ("Topwear", "Bottomwear", "Shoes")
NEUTRALS = {"Black", "White", "Grey", "Navy Blue", "Beige", "Brown", "Off White", "Charcoal"}


def colours_match(a: str, b: str) -> bool:
    return a == b or a in NEUTRALS or b in NEUTRALS


def complete_look(
    base: Product,
    catalogue: Sequence[Product],
    profile: recommender.TagScores,
    limit: int = 4,
) -> list[Product]:
    """One best piece per complementary category: same gender (or unisex), compatible colour,
    same style preferred, then the user's taste."""
    wanted = PAIRINGS.get(base.category, ACCESSORY_PAIRING)
    style = next((t for t in base.tags if t.startswith("style:")), None)

    def rank(p: Product) -> float:
        return (2.0 if style in p.tags else 0.0) + recommender.score(p.tags, profile)

    look: list[Product] = []
    for category in wanted:
        options = [
            p
            for p in catalogue
            if p.category == category
            and p.id != base.id
            and p.gender in (base.gender, "Unisex")
            and colours_match(p.color, base.color)
        ]
        if options:
            look.append(max(options, key=rank))
        if len(look) == limit:
            break
    return look
