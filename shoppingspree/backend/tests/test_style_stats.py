from types import SimpleNamespace

from app.style_stats import style_of, wardrobe


def item(brand: str, *tags: str) -> SimpleNamespace:
    return SimpleNamespace(brand=brand, tags=list(tags))


def test_style_families() -> None:
    assert style_of(["type:Hoodie"]) == "streetwear"
    assert style_of(["type:Trousers", "pattern:Denim"]) == "streetwear"
    assert style_of(["type:Blazer"]) == "chic"
    assert style_of(["brand:H&M Move", "type:Hoodie"]) == "sportswear"  # sport wins
    assert style_of(["type:Dress", "pattern:Lace"]) == "romantique"
    assert style_of(["type:T-shirt", "section:Womens Everyday Basics"]) == "basiques"
    assert style_of(["type:Skirt"]) == "casual"


def test_wardrobe_headline_brands_and_colors() -> None:
    liked = [
        item("Divided", "type:Hoodie", "color:Black"),
        item("Divided", "type:Sneakers", "color:Black"),
        item("H&M", "type:T-shirt", "pattern:Front print", "color:White"),
        item("H&M Man", "type:Blazer", "color:Blue"),
    ]
    w = wardrobe(liked)  # type: ignore[arg-type]
    assert w.headline == "Tu t’habilles beaucoup en streetwear"
    assert w.styles[0].label == "streetwear" and w.styles[0].percentage == 75
    assert [b.brand for b in w.top_brands] == ["Divided", "H&M", "H&M Man"]
    assert w.colors[0].label == "Noir" and w.colors[0].percentage == 50


def test_wardrobe_needs_a_few_likes() -> None:
    assert wardrobe([]).headline is None
    assert wardrobe([item("H&M", "type:Hoodie")]).headline is None  # type: ignore[list-item]
