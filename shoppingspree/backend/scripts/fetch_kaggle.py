"""Fetch the H&M catalogue from Kaggle without downloading the full archives.

- Product sheets: articles.csv from a public mirror of the H&M competition data.
- Photos: a public mirror with 533x800 JPEGs (~25 KB). The archive is ~3 GB; HTTP range
  requests pull only the photos of the sampled products.
"""

import io
import struct
import sys
import zipfile
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import settings  # noqa: E402

URL = "https://www.kaggle.com/api/v1/datasets/download/{}"
ARTICLES = "chauvvan/h-and-m-personalized-fashion"
IMAGES = "kerrit/hm-rescale-images-104orig"
BACKEND = Path(__file__).resolve().parent.parent
DATA_DIR = BACKEND / "data"
IMAGE_DIR = BACKEND / settings.media_dir / "products"  # served by the API under /media


class HttpRangeFile(io.RawIOBase):
    """Read-only seekable file backed by HTTP range requests."""

    def __init__(self, url: str) -> None:
        self.client = httpx.Client(follow_redirects=True, timeout=60)
        r = self.client.get(url, headers={"Range": "bytes=0-0"})
        r.raise_for_status()
        self.url = str(r.url)  # signed storage URL after redirect
        self.size = int(r.headers["Content-Range"].split("/")[1])
        self.pos = 0

    def seekable(self) -> bool:
        return True

    def readable(self) -> bool:
        return True

    def tell(self) -> int:
        return self.pos

    def seek(self, offset: int, whence: int = 0) -> int:
        self.pos = {0: 0, 1: self.pos, 2: self.size}[whence] + offset
        return self.pos

    def read(self, size: int | None = -1) -> bytes:
        if size is None or size < 0:
            size = self.size - self.pos
        if size == 0 or self.pos >= self.size:
            return b""
        end = min(self.pos + size, self.size) - 1
        r = self.client.get(self.url, headers={"Range": f"bytes={self.pos}-{end}"})
        r.raise_for_status()
        self.pos += len(r.content)
        return r.content


def fetch_articles() -> None:
    """Download articles.csv into backend/data/."""
    DATA_DIR.mkdir(exist_ok=True)
    with zipfile.ZipFile(HttpRangeFile(URL.format(ARTICLES))) as archive:
        if "articles.csv" not in archive.namelist():
            sys.exit("articles.csv not found in archive")
        (DATA_DIR / "articles.csv").write_bytes(archive.read("articles.csv"))
    print("wrote data/articles.csv")


def fetch_images(article_ids: list[str]) -> None:
    """Download the photos of these articles into media/products/ (skips existing ones)."""
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    todo = {i for i in article_ids if not (IMAGE_DIR / f"{i}.jpg").exists()}
    if not todo:
        return
    source = HttpRangeFile(URL.format(IMAGES))
    with zipfile.ZipFile(source) as archive:  # reads only the central directory
        infos = [i for i in archive.infolist() if Path(i.filename).stem in todo]

    def get(info: zipfile.ZipInfo) -> None:
        # Raw range read of one member: local header (30 bytes + name + extra) then the data.
        start = info.header_offset
        end = start + 30 + len(info.filename.encode()) + 1024 + info.compress_size
        raw = source.client.get(source.url, headers={"Range": f"bytes={start}-{end}"}).content
        name_len, extra_len = struct.unpack("<HH", raw[26:30])
        data = raw[30 + name_len + extra_len :][: info.compress_size]
        if info.compress_type == zipfile.ZIP_DEFLATED:
            data = zlib.decompress(data, -15)
        (IMAGE_DIR / f"{Path(info.filename).stem}.jpg").write_bytes(data)

    with ThreadPoolExecutor(16) as pool:
        list(pool.map(get, infos))
    print(f"downloaded {len(infos)} photos into {IMAGE_DIR}")
