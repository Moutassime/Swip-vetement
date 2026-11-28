"""Stylist: turn a free-text request into catalogue filters (keyword rules)."""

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
        "Topwear": ["top", "t-shirt", "tee", "shirt", "sweater", "jumper", "hoodie", "jacket", "polo"],
        "Bottomwear": ["pants", "trousers", "jean", "jeans", "short", "shorts", "skirt"],
        "Dress": ["dress"],
        "Shoes": ["shoe", "sneaker", "trainer", "running", "boot"],
        "Sandal": ["sandal", "flip-flop", "summer", "beach"],
        "Bags": ["bag", "backpack", "suitcase"],
        "Watches": ["watch", "watches"],
        "Eyewear": ["glasses", "sunglasses"],
        "Headwear": ["cap", "hat", "beanie"],
        "Belts": ["belt"],
    },
    "styles": {
        "Formal": ["wedding", "office", "interview", "work", "classy", "chic", "elegant", "formal"],
        "Sports": ["sport", "sports", "running", "gym", "football", "yoga"],
        "Party": ["party", "night out", "birthday", "club"],
        "Casual": ["casual", "relaxed", "weekend", "everyday"],
        "Travel": ["travel", "trip", "vacation", "holiday"],
    },
    "colors": {
        "Black": ["black"],
        "White": ["white"],
        "Blue": ["blue"],
        "Navy Blue": ["navy"],
        "Red": ["red"],
        "Pink": ["pink"],
        "Grey": ["grey", "gray"],
        "Brown": ["brown"],
        "Green": ["green"],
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
    """Keyword matching: occasion, category, colour, gender, budget."""
    text = message.lower()

    def has(word: str) -> bool:  # whole word, optional plural: "hat" must not match "chat"
        return re.search(rf"\b{re.escape(word)}s?\b", text) is not None

    def found(group: str) -> list[str]:
        return [k for k, words in KEYWORDS[group].items() if any(map(has, words))]

    styles = found("styles")
    categories = found("categories") or (
        OCCASION_LOOKS.get(styles[0], []) if styles else ["Topwear", "Bottomwear", "Shoes"]
    )
    gender = (
        "Women"
        if re.search(r"\b(women|woman|her|she|girl|ladies)\b", text)
        else ("Men" if re.search(r"\b(men|man|him|he|boy|guy)\b", text) else None)
    )
    price = re.search(r"(?:€\s*(\d{2,4})|(\d{2,4})\s*(?:€|euros?))", text)
    return StylistPlan(
        reply="Here’s a selection that fits your request.",
        categories=categories,
        styles=styles,
        colors=found("colors"),
        gender=gender,
        max_price=float(price.group(1) or price.group(2)) if price else None,
    )
