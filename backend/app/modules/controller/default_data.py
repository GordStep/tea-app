from dataclasses import dataclass
from datetime import date

from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.controller.region import get_or_create_region
from app.modules.controller.shop import get_or_create_shop
from app.modules.controller.tea import build_search_key
from app.modules.orm.tea import Tea


@dataclass(frozen=True)
class DefaultTea:
    name: str
    type: str
    rating: int
    teaware: str
    description: str
    temperature: str
    region: str
    shop: str
    amount: int
    created_at: date
    updated_at: date
    favorite: bool


DEFAULT_TEAS = (
    DefaultTea(
        name="Сенча",
        type="green",
        rating=5,
        teaware="gaiwan",
        description=(
            "Японский зелёный чай со свежим травянистым вкусом и лёгкой сладостью. "
            "Лучше всего раскрывается при коротких проливах и воде до 80 °C."
        ),
        temperature="75–80 °C",
        region="Япония, Удзи",
        shop="Чайная лавка «Восток»",
        amount=35,
        created_at=date(2024, 3, 12),
        updated_at=date(2024, 4, 14),
        favorite=True,
    ),
    DefaultTea(
        name="Дарджилинг",
        type="red",
        rating=4,
        teaware="teapot",
        description="Мягкий аромат с фруктовыми и цветочными оттенками.",
        temperature="90–95 °C",
        region="Индия, Дарджилинг",
        shop="Чайная лавка «Восток»",
        amount=50,
        created_at=date(2024, 3, 18),
        updated_at=date(2024, 5, 2),
        favorite=True,
    ),
    DefaultTea(
        name="Шу Пуэр",
        type="puer",
        rating=5,
        teaware="gaiwan",
        description="Плотный, тёплый вкус с древесными нотами.",
        temperature="95–100 °C",
        region="Китай, Юньнань",
        shop="Чайный клуб «Старый город»",
        amount=42,
        created_at=date(2024, 2, 5),
        updated_at=date(2024, 6, 11),
        favorite=True,
    ),
    DefaultTea(
        name="Да Хун Пао",
        type="oolong",
        rating=5,
        teaware="gaiwan",
        description="Насыщенный улун с жареными и минеральными оттенками.",
        temperature="90–95 °C",
        region="Китай, горы Уи",
        shop="Чайная лавка «Восток»",
        amount=25,
        created_at=date(2024, 4, 1),
        updated_at=date(2024, 4, 20),
        favorite=True,
    ),
    DefaultTea(
        name="Бай Му Дань",
        type="white",
        rating=4,
        teaware="cup",
        description="Лёгкий чай с нежным цветочным ароматом.",
        temperature="70–75 °C",
        region="Китай, Фуцзянь",
        shop="Магазин «Белый журавль»",
        amount=30,
        created_at=date(2024, 5, 9),
        updated_at=date(2024, 5, 28),
        favorite=True,
    ),
    DefaultTea(
        name="Лун Цзин",
        type="green",
        rating=5,
        teaware="gaiwan",
        description="Свежий зелёный чай с ореховыми оттенками.",
        temperature="75–80 °C",
        region="Китай, Ханчжоу",
        shop="Чайная лавка «Восток»",
        amount=55,
        created_at=date(2024, 3, 25),
        updated_at=date(2024, 6, 3),
        favorite=True,
    ),
    DefaultTea(
        name="Те Гуань Инь",
        type="oolong",
        rating=5,
        teaware="gaiwan",
        description="Цветочный аромат и лёгкое сливочное послевкусие.",
        temperature="90–95 °C",
        region="Китай, Аньси",
        shop="Чайный клуб «Старый город»",
        amount=40,
        created_at=date(2024, 4, 16),
        updated_at=date(2024, 5, 19),
        favorite=False,
    ),
    DefaultTea(
        name="Шен Пуэр",
        type="puer",
        rating=4,
        teaware="teapot",
        description="Свежий, терпкий вкус с травянистыми нотами.",
        temperature="90–95 °C",
        region="Китай, Юньнань",
        shop="Магазин «Белый журавль»",
        amount=38,
        created_at=date(2024, 6, 8),
        updated_at=date(2024, 6, 30),
        favorite=False,
    ),
)


async def seed_default_data(session: AsyncSession, user_id: int) -> None:
    for item in DEFAULT_TEAS:
        shop = await get_or_create_shop(session, item.shop, user_id)
        region = await get_or_create_region(session, item.region, user_id)

        session.add(
            Tea(
                user_id=user_id,
                name=item.name,
                type=item.type,
                rating=item.rating,
                teaware=item.teaware,
                description=item.description,
                search_key=build_search_key(item.name, item.description),
                temperature=item.temperature,
                region=region,
                shop=shop,
                amount=item.amount,
                created_at=item.created_at,
                updated_at=item.updated_at,
                favorite=item.favorite,
            )
        )
