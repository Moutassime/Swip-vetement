from scripts.add_brand_products import chunks, pick_by_brand


def _row(i: int, brand: str) -> tuple[dict[str, str], str]:
    return {"id": str(i), "productDisplayName": f"{brand} Men Blue Shirt"}, ""


def test_pick_by_brand_spreads_brands_and_puts_new_ones_first() -> None:
    rows = [_row(i, "Nike") for i in range(5)] + [_row(10, "Puma"), _row(11, "Fila")]
    picked = pick_by_brand(rows, known_brands={"Nike"}, count=3)
    brands = [r[0]["productDisplayName"].split()[0] for r in picked]
    assert sorted(brands[:2]) == ["Fila", "Puma"] and brands[2] == "Nike"
    assert len(pick_by_brand(rows, set(), count=100)) == len(rows)


def test_chunks() -> None:
    assert [list(c) for c in chunks([1, 2, 3, 4, 5], 2)] == [[1, 2], [3, 4], [5]]
