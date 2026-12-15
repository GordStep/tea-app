import asyncio
import os
import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

TEST_DATABASE_PATH = BACKEND_DIR / ".pytest_cache" / "tea_test.sqlite3"
TEST_DATABASE_URL = f"sqlite+aiosqlite:///{TEST_DATABASE_PATH.as_posix()}"
os.environ["DATABASE_URL"] = TEST_DATABASE_URL

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402

from app.db.connection import engine  # noqa: E402
from app.main import app  # noqa: E402


def _run_migrations() -> None:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    command.upgrade(config, "head")


def _remove_database() -> None:
    for path in (
        TEST_DATABASE_PATH,
        TEST_DATABASE_PATH.with_suffix(".sqlite3-shm"),
        TEST_DATABASE_PATH.with_suffix(".sqlite3-wal"),
    ):
        path.unlink(missing_ok=True)


@pytest.fixture(scope="session")
async def test_db():
    _remove_database()
    await asyncio.to_thread(_run_migrations)

    yield TEST_DATABASE_URL

    await engine.dispose()
    _remove_database()


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
