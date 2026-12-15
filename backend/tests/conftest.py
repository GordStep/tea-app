import asyncio
import os
import sys
from pathlib import Path

import pytest
from sqlalchemy.engine import make_url

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://tea:tea@localhost:5432/tea_test",
)
os.environ["DATABASE_URL"] = TEST_DATABASE_URL

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402

from app.main import app  # noqa: E402


def _test_db_name() -> str:
    return make_url(TEST_DATABASE_URL).database or "tea_test"


def _admin_dsn() -> str:
    admin = make_url(TEST_DATABASE_URL).set(database="postgres")
    return admin.render_as_string(hide_password=False).replace(
        "postgresql+asyncpg://", "postgresql://"
    )


async def _ensure_database() -> None:
    import asyncpg

    connection = await asyncpg.connect(_admin_dsn())
    try:
        exists = await connection.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = $1", _test_db_name()
        )
        if not exists:
            await connection.execute(f'CREATE DATABASE "{_test_db_name()}"')
    finally:
        await connection.close()


async def _drop_database() -> None:
    import asyncpg

    connection = await asyncpg.connect(_admin_dsn())
    try:
        await connection.execute(
            f'DROP DATABASE IF EXISTS "{_test_db_name()}" WITH (FORCE)'
        )
    finally:
        await connection.close()


def _run_migrations() -> None:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    command.upgrade(config, "head")


@pytest.fixture(scope="session")
def test_db():
    try:
        asyncio.run(_ensure_database())
    except Exception as exc:
        pytest.skip(f"PostgreSQL недоступен: {exc}")

    _run_migrations()

    yield TEST_DATABASE_URL

    try:
        asyncio.run(_drop_database())
    except Exception:
        pass


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client
