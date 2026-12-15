from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.connection import async_session_factory
from app.models import InFilter
from app.modules.models.shop import AddShop, ListShop, OutShop
from app.modules.orm.shop import Shop
from app.modules.orm.user import User
from app.rpc.errors import RpcError
from app.rpc.registry import rpc

SHOP_SORT_FIELDS = {
    "id": Shop.id,
    "name": Shop.name,
}


async def get_or_create_shop(session: AsyncSession, name: str, user_id: int) -> Shop:
    name_key = name.lower()
    shop = await session.scalar(select(Shop).where(Shop.user_id == user_id, Shop.name_key == name_key))
    if shop is None:
        shop = Shop(user_id=user_id, name=name, name_key=name_key)
        session.add(shop)
        await session.flush()
    return shop


def _apply_order(statement: Select, order: dict[str, str] | None) -> Select:
    if not order:
        return statement.order_by(Shop.name)

    ordering = []
    for field, direction in order.items():
        column = SHOP_SORT_FIELDS.get(field)
        if column is None:
            raise RpcError(-32602, f"Invalid order field: {field}")
        ordering.append(column.asc() if direction == "asc" else column.desc())
    return statement.order_by(*ordering)


@rpc("shop.add")
async def add(data: AddShop, current_user: User) -> OutShop:
    async with async_session_factory() as session:
        shop = await get_or_create_shop(session, data.name, current_user.id)
        await session.commit()
        return OutShop.model_validate(shop)


@rpc("shop.list")
async def list(data: InFilter, current_user: User) -> ListShop:
    async with async_session_factory() as session:
        total = await session.scalar(select(func.count()).select_from(Shop).where(Shop.user_id == current_user.id))
        statement = _apply_order(select(Shop).where(Shop.user_id == current_user.id), data.order)
        statement = statement.offset(data.offset or 0)
        if data.limit is not None:
            statement = statement.limit(data.limit)
        shops = (await session.execute(statement)).scalars().all()
        return ListShop(
            items=[OutShop.model_validate(shop) for shop in shops],
            total=total or 0,
        )
