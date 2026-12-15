import os

DEFAULT_DATABASE_URL = "postgresql+asyncpg://tea:tea@localhost:5433/tea"
DEFAULT_SECRET_KEY = "dev-only-secret-key-change-me"

DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_DATABASE_URL)
SECRET_KEY = os.getenv("SECRET_KEY", DEFAULT_SECRET_KEY)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
