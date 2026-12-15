import os
from pathlib import Path

from sqlalchemy.engine import make_url

DEFAULT_DATABASE_URL = "sqlite+aiosqlite:///./data/tea.db"
DEFAULT_LOG_LEVEL = "INFO"

DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)
LOG_LEVEL = os.getenv("LOG_LEVEL", DEFAULT_LOG_LEVEL)


def ensure_database_directory(database_url: str = DATABASE_URL) -> None:
    url = make_url(database_url)
    if url.get_backend_name() != "sqlite" or not url.database or url.database == ":memory:":
        return

    Path(url.database).expanduser().parent.mkdir(parents=True, exist_ok=True)
