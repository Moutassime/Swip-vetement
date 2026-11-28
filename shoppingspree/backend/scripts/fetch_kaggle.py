"""Fetch only styles.csv and images.csv from the Kaggle fashion dataset zip.

The full archive is ~25 GB; HTTP range requests let zipfile read just the two CSVs.
Dataset: https://www.kaggle.com/datasets/paramaggarwal/fashion-product-images-dataset
"""

import io
import sys
import zipfile
from pathlib import Path

import httpx

DATASET_URL = (
    "https://www.kaggle.com/api/v1/datasets/download/paramaggarwal/fashion-product-images-dataset"
)
WANTED = ("styles.csv", "images.csv")
DATA_DIR = Path(__file__).resolve().parent.parent / "data"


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


def main() -> None:
    """Download the two CSVs into backend/data/."""
    DATA_DIR.mkdir(exist_ok=True)
    with zipfile.ZipFile(HttpRangeFile(DATASET_URL)) as archive:
        names = {Path(n).name: n for n in archive.namelist() if Path(n).name in WANTED}
        for name in WANTED:
            if name not in names:
                sys.exit(f"{name} not found in archive")
            (DATA_DIR / name).write_bytes(archive.read(names[name]))
            print(f"wrote data/{name}")


if __name__ == "__main__":
    main()
