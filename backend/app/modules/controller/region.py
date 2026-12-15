from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.connection import async_session_factory
from app.models import InFilter
from app.modules.models.region import AddRegion, ListRegion, OutRegion
from app.modules.orm.region import Region
from app.modules.orm.user import User
from app.rpc.errors import RpcError
from app.rpc.registry import rpc

REGION_SORT_FIELDS = {
    "id": Region.id,
    "name": Region.name,
}


async def get_or_create_region(session: AsyncSession, name: str, user_id: int) -> Region:
    name_key = name.lower()
    region = await session.scalar(select(Region).where(Region.user_id == user_id, Region.name_key == name_key))
    if region is None:
        region = Region(user_id=user_id, name=name, name_key=name_key)
        session.add(region)
        await session.flush()
    return region


def _apply_order(statement: Select, order: dict[str, str] | None) -> Select:
    if not order:
        return statement.order_by(Region.name)

    ordering = []
    for field, direction in order.items():
        column = REGION_SORT_FIELDS.get(field)
        if column is None:
            raise RpcError(-32602, f"Invalid order field: {field}")
        ordering.append(column.asc() if direction == "asc" else column.desc())
    return statement.order_by(*ordering)


@rpc("region.add")
async def add(data: AddRegion, current_user: User) -> OutRegion:
    async with async_session_factory() as session:
        region = await get_or_create_region(session, data.name, current_user.id)
        await session.commit()
        return OutRegion.model_validate(region)


@rpc("region.list")
async def list(data: InFilter, current_user: User) -> ListRegion:
    async with async_session_factory() as session:
        total = await session.scalar(select(func.count()).select_from(Region).where(Region.user_id == current_user.id))
        statement = _apply_order(select(Region).where(Region.user_id == current_user.id), data.order)
        statement = statement.offset(data.offset or 0)
        if data.limit is not None:
            statement = statement.limit(data.limit)
        regions = (await session.execute(statement)).scalars().all()
        return ListRegion(
            items=[OutRegion.model_validate(region) for region in regions],
            total=total or 0,
        )
