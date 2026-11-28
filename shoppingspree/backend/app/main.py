from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.db import Base, engine
from app.routers import (
    cart,
    checkout,
    feed,
    likes,
    out,
    products,
    profile,
    shares,
    social,
    stats,
    stylist,
    swipes,
    users,
    wardrobe,
)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    Base.metadata.create_all(engine)  # hackathon: no migrations
    yield


app = FastAPI(title="ShoppingSpree API", lifespan=lifespan)

for module in (
    feed,
    swipes,
    likes,
    products,
    out,
    cart,
    checkout,
    users,
    profile,
    stats,
    stylist,
    shares,
    wardrobe,
    social,
):
    app.include_router(module.router, prefix="/api/v1")
app.include_router(shares.page_router)  # /s/{code}: friends' voting page
Path(settings.media_dir).mkdir(parents=True, exist_ok=True)
app.mount("/media", StaticFiles(directory=settings.media_dir), name="media")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
