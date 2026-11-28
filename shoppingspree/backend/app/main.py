from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.db import Base, engine
from app.routers import (
    chat,
    checkout,
    feed,
    likes,
    out,
    products,
    profile,
    shares,
    stats,
    stylist,
    swipes,
    users,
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
    checkout,
    users,
    profile,
    stats,
    stylist,
    shares,
    chat,
):
    app.include_router(module.router, prefix="/api/v1")
app.include_router(shares.page_router)  # /s/{code}: friends' voting page


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
