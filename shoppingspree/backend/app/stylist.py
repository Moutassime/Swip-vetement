"""Stylist: turn a free-text French request into catalogue filters (keyword rules)."""

import re

from pydantic import BaseModel


class StylistPlan(BaseModel):
    reply: str
    categories: list[str]
    styles: list[str]
    colors: list[str]
    gender: str | None
    max_price: float | None


KEYWORDS: dict[str, dict[str, list[str]]] = {
    "categories": {
        "Topwear": ["haut", "t-shirt", "chemise", "pull", "sweat", "top", "veste", "polo"],
        "Bottomwear": ["pantalon", "jean", "short", "jupe", "bas"],
        "Dress": ["robe"],
        "Shoes": ["chaussure", "basket", "sneaker", "running"],
        "Sandal": ["sandale", "tong", "été", "plage"],
        "Bags": ["sac", "sacoche", "valise"],
        "Watches": ["montre"],
        "Eyewear": ["lunette"],
        "Headwear": ["casquette", "chapeau", "bonnet"],
        "Belts": ["ceinture"],
    },
    "styles": {
        "Formal": ["mariage", "bureau", "entretien", "travail", "classe", "chic", "élégant"],
        "Sports": ["sport", "running", "salle", "gym", "foot", "yoga"],
        "Party": ["soirée", "fête", "party", "anniversaire"],
        "Casual": ["casual", "décontracté", "week-end", "tous les jours"],
        "Travel": ["voyage", "vacances"],
    },
    "colors": {
        "Black": ["noir", "noire"],
        "White": ["blanc", "blanche"],
        "Blue": ["bleu", "bleue"],
        "Navy Blue": ["marine"],
        "Red": ["rouge"],
        "Pink": ["rose"],
        "Grey": ["gris", "grise"],
        "Brown": ["marron"],
        "Green": ["vert", "verte"],
        "Beige": ["beige"],
    },  # fmt: skip
}
OCCASION_LOOKS = {
    "Formal": ["Topwear", "Bottomwear", "Shoes", "Watches"],
    "Sports": ["Topwear", "Shoes", "Bags"],
    "Party": ["Dress", "Topwear", "Shoes", "Bags"],
    "Travel": ["Topwear", "Bags", "Shoes"],
}


def keyword_plan(message: str) -> StylistPlan:
    """French keyword matching: occasion, category, colour, gender, budget."""
    text = message.lower()

    def has(word: str) -> bool:  # whole word, optional plural: "bas" must not match "baskets"
        return re.search(rf"\b{re.escape(word)}s?\b", text) is not None

    def found(group: str) -> list[str]:
        return [k for k, words in KEYWORDS[group].items() if any(map(has, words))]

    styles = found("styles")
    categories = found("categories") or (
        OCCASION_LOOKS.get(styles[0], []) if styles else ["Topwear", "Bottomwear", "Shoes"]
    )
    gender = (
        "Women"
        if re.search(r"\b(femme|elle|fille)\b", text)
        else ("Men" if re.search(r"\b(homme|lui|garçon|mec)\b", text) else None)
    )
    price = re.search(r"(\d{2,4})\s*(€|euros?)", text)
    return StylistPlan(
        reply="Voici une sélection qui colle à ta demande.",
        categories=categories,
        styles=styles,
        colors=found("colors"),
        gender=gender,
        max_price=float(price.group(1)) if price else None,
    )
