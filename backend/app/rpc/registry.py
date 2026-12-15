import inspect
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from pydantic import BaseModel


@dataclass
class RpcMethod:
    handler: Callable[..., Any]
    data_model: type[BaseModel]
    needs_user: bool = False


registry: dict[str, RpcMethod] = {}


def rpc(method: str):
    def decorator(func):
        params = list(inspect.signature(func).parameters.values())

        if not params or params[0].name != "data":
            raise TypeError(f"{method}: first argument must be 'data'")

        if len(params) > 2:
            raise TypeError(f"{method}: expected 'data' and optional 'current_user'")

        needs_user = len(params) == 2
        if needs_user and params[1].name != "current_user":
            raise TypeError(f"{method}: second argument must be 'current_user'")

        data_model = params[0].annotation

        if not inspect.isclass(data_model) or not issubclass(data_model, BaseModel):
            raise TypeError(f"{method}: data must be a Pydantic model")

        registry[method] = RpcMethod(
            handler=func,
            data_model=data_model,
            needs_user=needs_user,
        )

        return func

    return decorator
