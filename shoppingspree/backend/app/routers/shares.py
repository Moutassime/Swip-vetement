"""Share a shortlist by link: friends vote on a web page, no app needed."""

import html
import secrets

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import HTMLResponse
from sqlalchemy import func, select

from app.dependencies import CurrentUserId, DbSession
from app.models import Product, Share, ShareVote, Swipe
from app.schemas import ProductOut, ShareDetail, SharedItem, ShareIn, ShareOut, VoteIn

router = APIRouter(prefix="/shares", tags=["shares"])
page_router = APIRouter(tags=["shares"])

MAX_ITEMS = 12


def _share_url(request: Request, code: str) -> str:
    return str(request.url_for("share_page", code=code))


def _get(db: DbSession, code: str) -> Share:
    share = db.get(Share, code)
    if share is None:
        raise HTTPException(404, "Share not found")
    return share


def _items(db: DbSession, share: Share) -> list[SharedItem]:
    counts = dict(
        ((pid, vote), n)
        for pid, vote, n in db.execute(
            select(ShareVote.product_id, ShareVote.vote, func.count())
            .where(ShareVote.share_code == share.code)
            .group_by(ShareVote.product_id, ShareVote.vote)
        )
    )
    products = {
        p.id: p for p in db.scalars(select(Product).where(Product.id.in_(share.product_ids)))
    }
    return [
        SharedItem(
            **ProductOut.model_validate(products[pid]).model_dump(),
            likes=counts.get((pid, "like"), 0),
            dislikes=counts.get((pid, "dislike"), 0),
        )
        for pid in share.product_ids
        if pid in products
    ]


@router.post("", status_code=201)
def create_share(
    body: ShareIn, request: Request, db: DbSession, user_id: CurrentUserId
) -> ShareOut:
    """Share the given products, or by default the user's latest likes."""
    ids = body.product_ids or list(
        db.scalars(
            select(Swipe.product_id)
            .where(Swipe.user_id == user_id, Swipe.action.in_(("like", "superlike")))
            .order_by(Swipe.action.desc(), Swipe.id.desc())
            .limit(MAX_ITEMS)
        )
    )
    if not ids:
        raise HTTPException(422, "Rien à partager : like d'abord quelques articles")
    share = Share(code=secrets.token_urlsafe(6), user_id=user_id, product_ids=ids[:MAX_ITEMS])
    db.add(share)
    db.commit()
    return ShareOut(code=share.code, url=_share_url(request, share.code))


@router.get("/{code}")
def get_share(code: str, request: Request, db: DbSession) -> ShareDetail:
    share = _get(db, code)
    return ShareDetail(code=code, url=_share_url(request, code), items=_items(db, share))


@router.post("/{code}/votes", status_code=201)
def vote(code: str, body: VoteIn, db: DbSession) -> dict[str, int]:
    """One vote per friend and item (re-voting changes it)."""
    share = _get(db, code)
    if body.product_id not in share.product_ids:
        raise HTTPException(422, "Product not in this share")
    existing = db.scalar(
        select(ShareVote).where(
            ShareVote.share_code == code,
            ShareVote.product_id == body.product_id,
            ShareVote.voter_id == body.voter_id,
        )
    )
    if existing:
        existing.vote = body.vote
    else:
        db.add(ShareVote(share_code=code, product_id=body.product_id,
                         voter_id=body.voter_id, vote=body.vote))  # fmt: skip
    db.commit()
    item = next(i for i in _items(db, share) if i.id == body.product_id)
    return {"likes": item.likes, "dislikes": item.dislikes}


PAGE = """<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ma sélection ShoppingSpree</title>
<style>
body{{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#FAFAF8;color:#111}}
header{{padding:24px 20px 8px}}h1{{margin:0;font-size:26px;letter-spacing:-.5px}}
p.sub{{margin:4px 0 0;color:#8A8A8E}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:14px;padding:16px}}
.card{{background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 6px 16px rgba(17,17,17,.08)}}
.card img{{width:100%;aspect-ratio:3/4;object-fit:cover;object-position:top;display:block}}
.info{{padding:10px 12px}}.brand{{font-size:12px;font-weight:800;letter-spacing:1px;text-transform:uppercase}}
.price{{font-weight:700;margin-top:2px}}.votes{{display:flex;gap:8px;padding:0 12px 12px}}
button{{flex:1;border:0;border-radius:999px;padding:9px 0;font-weight:700;cursor:pointer}}
.yes{{background:#FF3D6E;color:#fff}}.no{{background:#ECEAE6;color:#111}}
button.on{{outline:3px solid #111}}
</style></head><body>
<header><h1>Ma sélection</h1><p class="sub">Aide-moi à choisir : vote pour chaque article.</p></header>
<div class="grid">{cards}</div>
<script>
const voter=localStorage.voter||(localStorage.voter=crypto.randomUUID());
async function vote(btn,id,v){{
  const r=await fetch("/api/v1/shares/{code}/votes",{{method:"POST",
    headers:{{"Content-Type":"application/json"}},
    body:JSON.stringify({{product_id:id,vote:v,voter_id:voter}})}});
  if(!r.ok)return;const c=await r.json();const box=btn.parentElement;
  box.querySelector(".yes").textContent="J'aime · "+c.likes;
  box.querySelector(".no").textContent="Bof · "+c.dislikes;
  box.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b===btn));
}}
</script></body></html>"""

CARD = """<div class="card"><img src="{img}" alt="{title}" loading="lazy">
<div class="info"><div class="brand">{brand}</div><div>{title}</div><div class="price">{price}</div></div>
<div class="votes"><button class="yes" onclick="vote(this,{id},'like')">J'aime · {likes}</button>
<button class="no" onclick="vote(this,{id},'dislike')">Bof · {dislikes}</button></div></div>"""


@page_router.get("/s/{code}", response_class=HTMLResponse, name="share_page")
def share_page(code: str, db: DbSession) -> str:
    """Public voting page for friends (plain HTML, every value escaped)."""
    share = _get(db, code)
    cards = "".join(
        CARD.format(
            img=html.escape(i.image_url),
            title=html.escape(i.title),
            brand=html.escape(i.brand),
            price=f"{i.price:.2f} €".replace(".", ","),
            id=i.id,
            likes=i.likes,
            dislikes=i.dislikes,
        )
        for i in _items(db, share)
    )
    return PAGE.format(cards=cards, code=html.escape(share.code))
