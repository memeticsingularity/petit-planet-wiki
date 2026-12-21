"""测试使用独立的临时 SQLite，避免污染开发数据库。"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

TEST_DB = Path(tempfile.mkdtemp(prefix="ppw-test-")) / "wiki.db"
os.environ["PPW_DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["PPW_SEED_ON_START"] = "true"
os.environ["PPW_MEMORY_DIR"] = str(TEST_DB.parent / "memory")

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client
