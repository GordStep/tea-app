from datetime import date

from sqlalchemy import Select, and_, func, select
from sqlalchemy.orm import selectinload

from app.db.connection import async_session_factory
from app.models import InId
from app.modules.controller.region import get_or_create_region
from app.modules.controller.shop import get_or_create_shop
from app.modules.models.tea import AddTea, EditTea, FilterTea, ListTea, OutTea
from app.modules.orm.region import Region
from app.modules.orm.shop import Shop
from app.modules.orm.tea import Tea
from app.modules.orm.user import User
from app.rpc.errors import RpcError
from app.rpc.registry import rpc

TEA_SORT_FIELDS = {
    "id": Tea.id,
    "name": Tea.name,
    "type": Tea.type,
    "teaware": Tea.teaware,
    "rating": Tea.rating,
    "amount": Tea.amount,
    "temperature": Tea.temperature,
    "favorite": Tea.favorite,
    "created_at": Tea.created_at,
    "updated_at": Tea.updated_at,
    "createdAt": Tea.created_at,
    "updatedAt": Tea.updated_at,
}

TEA_LOAD_OPTIONS = (
    selectinload(Tea.shop),
    selectinload(Tea.region),
)


def build_search_key(name: str, description: str) -> str:
    return f"{name}\n{description}".lower()


def _out_tea(tea: Tea) -> OutTea:
    return OutTea(
        id=tea.id,
        name=tea.name,
        type=tea.type,
        rating=tea.rating,
        teaware=tea.teaware,
        description=tea.description,
        temperature=tea.temperature,
        region=tea.region.name,
        shop=tea.shop.name,
        amount=tea.amount,
        created_at=tea.created_at,
        updated_at=tea.updated_at,
        favorite=tea.favorite,
    )


def _ensure_owned(tea: Tea | None, user_id: int) -> Tea:
    if tea is None or tea.user_id != user_id:
        raise RpcError(-32001, "Tea not found")
    return tea


def _apply_order(statement: Select, order: dict[str, str] | None) -> Select:
    if not order:
        return statement.order_by(Tea.id)

    ordering = []
    for field, direction in order.items():
        column = TEA_SORT_FIELDS.get(field)
        if column is None:
            raise RpcError(-32602, f"Invalid order field: {field}")
        ordering.append(column.asc() if direction == "asc" else column.desc())
    return statement.order_by(*ordering)


def _build_conditions(data: FilterTea, user_id: int) -> list:
    conditions = [Tea.user_id == user_id]

    if data.search and data.search.strip():
        query = data.search.strip().lower()
        conditions.append(Tea.search_key.icontains(query, autoescape=True))

    if data.types:
        conditions.append(Tea.type.in_([tea_type.value for tea_type in data.types]))

    if data.teawares:
        conditions.append(Tea.teaware.in_([teaware.value for teaware in data.teawares]))

    if data.favorite is not None:
        conditions.append(Tea.favorite.is_(data.favorite))

    if data.shop and data.shop.strip():
        conditions.append(Tea.shop.has(and_(Shop.user_id == user_id, Shop.name_key == data.shop.strip().lower())))

    if data.region and data.region.strip():
        conditions.append(
            Tea.region.has(and_(Region.user_id == user_id, Region.name_key == data.region.strip().lower()))
        )

    return conditions


@rpc("tea.add")
async def add(data: AddTea, current_user: User) -> OutTea:
    async with async_session_factory() as session:
        shop = await get_or_create_shop(session, data.shop, current_user.id)
        region = await get_or_create_region(session, data.region, current_user.id)
        today = date.today()
        tea = Tea(
            user_id=current_user.id,
            name=data.name,
            type=data.type.value,
            rating=data.rating,
            teaware=data.teaware.value,
            description=data.description,
            search_key=build_search_key(data.name, data.description),
            temperature=data.temperature,
            region=region,
            shop=shop,
            amount=data.amount,
            created_at=today,
            updated_at=today,
            favorite=data.favorite,
        )
        session.add(tea)
        await session.commit()
        return _out_tea(tea)


@rpc("tea.edit")
async def edit(data: EditTea, current_user: User) -> OutTea:
    async with async_session_factory() as session:
        tea = _ensure_owned(
            await session.get(Tea, data.id, options=TEA_LOAD_OPTIONS),
            current_user.id,
        )

        changes = data.model_dump(mode="json", exclude_unset=True, exclude={"id"})
        shop_name = changes.pop("shop", None)
        region_name = changes.pop("region", None)

        if shop_name is not None:
            tea.shop = await get_or_create_shop(session, shop_name, current_user.id)

        if region_name is not None:
            tea.region = await get_or_create_region(session, region_name, current_user.id)

        for field, value in changes.items():
            setattr(tea, field, value)

        tea.search_key = build_search_key(tea.name, tea.description)
        tea.updated_at = date.today()
        await session.commit()
        return _out_tea(tea)


@rpc("tea.delete")
async def delete(data: InId, current_user: User) -> None:
    async with async_session_factory() as session:
        tea = _ensure_owned(await session.get(Tea, data.id), current_user.id)
        await session.delete(tea)
        await session.commit()


@rpc("tea.get")
async def get(data: InId, current_user: User) -> OutTea:
    async with async_session_factory() as session:
        tea = _ensure_owned(
            await session.get(Tea, data.id, options=TEA_LOAD_OPTIONS),
            current_user.id,
        )
        return _out_tea(tea)


@rpc("tea.list")
async def list(data: FilterTea, current_user: User) -> ListTea:
    async with async_session_factory() as session:
        conditions = _build_conditions(data, current_user.id)
        total = await session.scalar(select(func.count()).select_from(Tea).where(*conditions))

        statement = select(Tea).options(*TEA_LOAD_OPTIONS).where(*conditions)
        statement = _apply_order(statement, data.order)
        statement = statement.offset(data.offset or 0)
        if data.limit is not None:
            statement = statement.limit(data.limit)

        teas = (await session.execute(statement)).scalars().all()
        return ListTea(
            items=[_out_tea(tea) for tea in teas],
            total=total or 0,
        )


@rpc("tea.toggle_favorite")
async def toggle_favorite(data: InId, current_user: User) -> OutTea:
    async with async_session_factory() as session:
        tea = _ensure_owned(
            await session.get(Tea, data.id, options=TEA_LOAD_OPTIONS),
            current_user.id,
        )
        tea.favorite = not tea.favorite
        await session.commit()
        return _out_tea(tea)
