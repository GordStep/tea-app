import os

DEFAULT_DATABASE_URL = "postgresql+asyncpg://tea:tea@localhost:5432/tea"
DEFAULT_LOG_LEVEL = "INFO"

DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)
LOG_LEVEL = os.getenv("LOG_LEVEL", DEFAULT_LOG_LEVEL)
