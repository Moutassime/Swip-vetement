"""My Wardrobe: rule-based outfits from owned pieces and the missing pieces that unlock more.

Same colour rule as 'complete the look' (looks.colours_match). No AI: the user tags each piece.
"""

from dataclasses import dataclass
from itertools import product as cartesian
from typing import Protocol

from app.looks import NEUTRALS, colours_match

# Outfit slots -> wardrobe categories that fill them.
SLOTS: dict[str, tuple[str, ...]] = {
    "top": ("Topwear",),
    "bottom": ("Bottomwear",),
    "shoes": ("Shoes", "Sandal"),
    "dress": ("Dress",),
}
CORE_SLOTS = ("top", "bottom", "shoes")
# Catalogue category used to shop a missing slot.
SLOT_CATEGORY = {"top": "Topwear", "bottom": "Bottomwear", "shoes": "Shoes"}
# Versatile colours to suggest first, in order.
SUGGESTED_COLOURS = ("White", "Black", "Beige", "Navy Blue", "Grey")
# Owning this many pieces in a slot already = no purchase suggestion (avoid redundant buys).
ENOUGH_IN_SLOT = 3

# (French label, plural?) and colour adjectives (singular masculine, plural feminine).
SLOT_FR = {
    "top": ("Un haut", False),
    "bottom": ("Un bas", False),
    "shoes": ("Des chaussures", True),
}
COLOUR_FR = {
    "White": ("blanc", "blanches"),
    "Black": ("noir", "noires"),
    "Beige": ("beige", "beiges"),
    "Navy Blue": ("bleu marine", "bleu marine"),
    "Grey": ("gris", "grises"),
}
STYLE_FR = {
    "Casual": "casual",
    "Formal": "chic",
    "Sports": "sport",
    "Party": "soirée",
    "Travel": "voyage",
}


class Piece(Protocol):
    id: int
    category: str
    color: str
    style: str | None


@dataclass
class Outfit:
    pieces: list[Piece]
    score: float
    reasons: list[str]


def slot_of(piece: Piece) -> str | None:
    return next((s for s, cats in SLOTS.items() if piece.category in cats), None)


def by_slot(pieces: list[Piece]) -> dict[str, list[Piece]]:
    slots: dict[str, list[Piece]] = {s: [] for s in SLOTS}
    for piece in pieces:
        slot = slot_of(piece)
        if slot:
            slots[slot].append(piece)
    return slots


def _compatible(pieces: tuple[Piece, ...]) -> bool:
    return all(
        colours_match(a.color, b.color) for i, a in enumerate(pieces) for b in pieces[i + 1 :]
    )


def _explain(pieces: tuple[Piece, ...], style: str | None) -> tuple[float, list[str]]:
    styles = {p.style for p in pieces if p.style}
    score = 0.0
    reasons: list[str] = []
    if style and all(p.style in (style, None) for p in pieces) and style in styles:
        score += 3
        reasons.append(f"Toutes les pièces vont avec un look {STYLE_FR.get(style, style)}.")
    elif len(styles) == 1:
        score += 2
        only = next(iter(styles))
        reasons.append(f"Même style : {STYLE_FR.get(only, only)}.")
    accents = [p.color for p in pieces if p.color not in NEUTRALS]
    if not accents:
        score += 1
        reasons.append("Que des couleurs neutres : facile à porter partout.")
    elif len(set(accents)) == 1:
        score += 1.5
        reasons.append("Une seule couleur forte, posée sur des neutres.")
    else:
        reasons.append("Couleurs assorties.")
    return score, reasons


def outfits(pieces: list[Piece], style: str | None = None, limit: int = 3) -> list[Outfit]:
    """Top + bottom + shoes, or dress + shoes; colours must match, the requested style wins."""
    slots = by_slot(pieces)
    combos = list(cartesian(slots["top"], slots["bottom"], slots["shoes"]))
    combos += list(cartesian(slots["dress"], slots["shoes"]))
    ranked = []
    for combo in combos:
        if _compatible(combo):
            score, reasons = _explain(combo, style)
            ranked.append(Outfit(list(combo), score, reasons))
    ranked.sort(key=lambda o: (-o.score, [p.id for p in o.pieces]))
    return ranked[:limit] if limit else ranked


@dataclass
class MissingPiece:
    slot: str
    category: str
    color: str
    new_outfits: int
    works_with: list[Piece]
    reason: str


def missing_pieces(pieces: list[Piece], limit: int = 2) -> list[MissingPiece]:
    """For each core slot not already well stocked: which versatile piece adds the most outfits.

    A neutral piece matches every colour, so it unlocks every compatible pair of the other two
    slots. Nothing is suggested when it would not create a single new outfit.
    """
    slots = by_slot(pieces)
    found: list[MissingPiece] = []
    for slot in CORE_SLOTS:
        owned = slots[slot]
        if len(owned) >= ENOUGH_IN_SLOT:
            continue
        others = [slots[s] for s in CORE_SLOTS if s != slot]
        pairs = [pair for pair in cartesian(*others) if _compatible(pair)]
        if not pairs:
            continue
        owned_colours = {p.color for p in owned}
        colour = next((c for c in SUGGESTED_COLOURS if c not in owned_colours), None)
        if colour is None:
            continue
        works_with = list({p.id: p for pair in pairs for p in pair}.values())
        label, plural = SLOT_FR[slot]
        adjective = COLOUR_FR[colour][1 if plural else 0]
        n_with, n_new = len(works_with), len(pairs)
        found.append(
            MissingPiece(
                slot=slot,
                category=SLOT_CATEGORY[slot],
                color=colour,
                new_outfits=n_new,
                works_with=works_with,
                reason=(
                    f"{label} {adjective} {'iraient' if plural else 'irait'} avec "
                    f"{n_with} pièce{'s' if n_with > 1 else ''} de ton dressing : "
                    f"{n_new} tenue{'s' if n_new > 1 else ''} de plus."
                ),
            )
        )
    found.sort(key=lambda m: -m.new_outfits)
    return found[:limit]
