import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.encoders import jsonable_encoder
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS, LOG_LEVEL
from app.db.connection import engine
from app.health import router as health_router
from app.modules.controller import tea  # noqa: F401  # регистрация RPC-методов
from app.rpc.dispatcher import dispatch

logging.basicConfig(level=getattr(logging, LOG_LEVEL.upper(), logging.INFO))


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield

    await engine.dispose()


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

app.include_router(health_router)


@app.post("/api")
async def api(request: dict):
    method = request.get("method")
    params = request.get("params", {})
    request_id = request.get("id")

    if not isinstance(method, str):
        return {
            "jsonrpc": "2.0",
            "error": {
                "code": -32600,
                "message": "Invalid Request",
            },
            "id": request_id,
        }

    if not isinstance(params, dict):
        return {
            "jsonrpc": "2.0",
            "error": {
                "code": -32602,
                "message": "Invalid params",
            },
            "id": request_id,
        }

    result, error = await dispatch(method, params)

    if error:
        return {
            "jsonrpc": "2.0",
            "error": error,
            "id": request_id,
        }

    return {
        "jsonrpc": "2.0",
        "result": jsonable_encoder(result),
        "id": request_id,
    }
