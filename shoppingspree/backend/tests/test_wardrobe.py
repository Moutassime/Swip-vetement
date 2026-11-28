from dataclasses import dataclass
from pathlib import Path

from fastapi.testclient import TestClient

from app import wardrobe
from app.config import settings
from app.main import app

HEADERS = {"X-User-Id": "wardrobe-user-0001"}
OTHER = {"X-User-Id": "wardrobe-user-0002"}
JPEG = b"\xff\xd8\xff\xe0" + b"0" * 64


@dataclass
class P:
    id: int
    category: str
    color: str
    style: str | None = None


def test_outfits_need_matching_colours_and_rank_style() -> None:
    pieces = [
        P(1, "Topwear", "Red", "Casual"),
        P(2, "Topwear", "White", "Formal"),
        P(3, "Bottomwear", "Green", "Casual"),  # Red + Green: two accents, no neutral -> rejected
        P(4, "Bottomwear", "Black", "Formal"),
        P(5, "Shoes", "Black", "Formal"),
        P(6, "Dress", "Pink", "Party"),
    ]
    result = wardrobe.outfits(pieces, style="Formal", limit=0)
    ids = [[p.id for p in o.pieces] for o in result]
    assert ids[0] == [2, 4, 5]  # all Formal wins
    assert [1, 3, 5] not in ids
    assert [6, 5] in ids  # dress + shoes
    assert all(o.reasons for o in result)
    assert wardrobe.outfits([P(1, "Topwear", "Black")]) == []


def test_missing_pieces_skip_stocked_slots_and_useless_gaps() -> None:
    assert wardrobe.missing_pieces([P(1, "Topwear", "Black")]) == []  # no pair to complete
    pieces = [P(1, "Topwear", "Black"), P(2, "Topwear", "Red"), P(3, "Bottomwear", "Blue")]
    gaps = wardrobe.missing_pieces(pieces)
    assert [g.slot for g in gaps] == ["shoes"]
    assert gaps[0].new_outfits == 1 and gaps[0].color == "White"  # Red + Blue clash
    assert "Des chaussures blanches iraient" in gaps[0].reason
    stocked = pieces + [P(i, "Shoes", "Black") for i in (4, 5, 6)]
    assert "shoes" not in [g.slot for g in wardrobe.missing_pieces(stocked)]


def _add(client: TestClient, category: str, color: str, style: str | None = None) -> dict:
    data = {"category": category, "color": color} | ({"style": style} if style else {})
    r = client.post(
        "/api/v1/wardrobe",
        data=data,
        files={"photo": ("p.jpg", JPEG, "image/jpeg")},
        headers=HEADERS,
    )
    assert r.status_code == 201, r.text
    return r.json()


def test_wardrobe_api_flow() -> None:
    with TestClient(app) as client:
        top = _add(client, "Topwear", "Black", "Casual")
        _add(client, "Bottomwear", "Blue", "Casual")
        assert client.get("/api/v1/wardrobe/outfits", headers=HEADERS).json() == []

        gaps = client.get("/api/v1/wardrobe/missing", headers=HEADERS).json()
        shoes = next(g for g in gaps if g["category"] == "Shoes")
        assert shoes["products"] and all(p["category"] == "Shoes" for p in shoes["products"])
        assert {i["id"] for i in shoes["works_with"]} >= {top["id"]}

        _add(client, "Shoes", "White")
        outfits = client.get("/api/v1/wardrobe/outfits?style=Casual", headers=HEADERS).json()
        assert len(outfits) == 1 and len(outfits[0]["items"]) == 3
        again = client.get("/api/v1/wardrobe/outfits?style=Casual&skip=1", headers=HEADERS).json()
        assert again == outfits  # one outfit: "another one" cycles back

        photo = client.get(top["image_url"])
        assert photo.status_code == 200 and photo.content == JPEG

        r = client.patch(f"/api/v1/wardrobe/{top['id']}", json={"color": "Grey"}, headers=HEADERS)
        assert r.json()["color"] == "Grey" and r.json()["category"] == "Topwear"
        assert (
            client.patch(f"/api/v1/wardrobe/{top['id']}", json={}, headers=OTHER).status_code == 404
        )

        file = Path(settings.media_dir) / top["image_url"].removeprefix("/media/")
        assert file.exists()
        assert client.delete(f"/api/v1/wardrobe/{top['id']}", headers=HEADERS).status_code == 204
        assert not file.exists()
        assert top["id"] not in [
            i["id"] for i in client.get("/api/v1/wardrobe", headers=HEADERS).json()
        ]


def test_wardrobe_rejects_bad_input() -> None:
    with TestClient(app) as client:
        bad_type = client.post(
            "/api/v1/wardrobe",
            data={"category": "Topwear", "color": "Black"},
            files={"photo": ("x.txt", b"hello", "text/plain")},
            headers=HEADERS,
        )
        assert bad_type.status_code == 415
        bad_cat = client.post(
            "/api/v1/wardrobe",
            data={"category": "Spaceship", "color": "Black"},
            files={"photo": ("p.jpg", JPEG, "image/jpeg")},
            headers=HEADERS,
        )
        assert bad_cat.status_code == 422
        assert client.get("/api/v1/wardrobe/outfits?style=Nope", headers=HEADERS).status_code == 422
