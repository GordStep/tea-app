import asyncio

from fastapi import APIRouter, Response
from sqlalchemy import text

from app.db.connection import engine

router = APIRouter()

DB_CHECK_TIMEOUT = 2.0


async def _check_database() -> None:
    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))


@router.get("/health/live")
async def live() -> dict:
    return {"status": "ok"}


@router.get("/health/ready")
async def ready(response: Response) -> dict:
    try:
        await asyncio.wait_for(_check_database(), timeout=DB_CHECK_TIMEOUT)
    except Exception:
        response.status_code = 503
        return {"status": "unavailable"}

    return {"status": "ok"}
