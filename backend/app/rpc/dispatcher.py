import logging

from pydantic import ValidationError

from app.modules.orm.user import User
from app.rpc.errors import RpcError
from app.rpc.registry import registry

logger = logging.getLogger(__name__)


async def dispatch(method: str, params: dict, current_user: User):
    rpc_method = registry.get(method)

    if rpc_method is None:
        return None, {
            "code": -32601,
            "message": "Method not found",
        }

    try:
        data = rpc_method.data_model.model_validate(params)
    except ValidationError as exc:
        return None, {
            "code": -32602,
            "message": "Invalid params",
            "data": exc.errors(),
        }

    try:
        if rpc_method.needs_user:
            result = await rpc_method.handler(data, current_user)
        else:
            result = await rpc_method.handler(data)
    except RpcError as exc:
        return None, exc.to_dict()
    except Exception:
        logger.exception("Unexpected error in RPC method %s", method)
        return None, {
            "code": -32603,
            "message": "Internal error",
        }

    return result, None
