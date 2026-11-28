"""Tests run on a throwaway copy of the imported DB, so they never pollute the demo data."""

import os
import shutil
import tempfile
from pathlib import Path

SOURCE_DB = Path(__file__).resolve().parent.parent / "shoppingspree.db"
if not SOURCE_DB.exists():
    raise RuntimeError("Run `python scripts/import_kaggle.py` first: tests need the catalogue")
_copy = Path(tempfile.mkdtemp()) / "test.db"
shutil.copy(SOURCE_DB, _copy)
os.environ["DATABASE_URL"] = f"sqlite:///{_copy}"
os.environ["MEDIA_DIR"] = str(_copy.parent / "media")
