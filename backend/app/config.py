import os

DEFAULT_DATABASE_URL = "postgresql+asyncpg://tea:tea@localhost:5432/tea"

DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)
