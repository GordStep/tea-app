from pydantic import BaseModel, ConfigDict, Field

from app.models import NonEmptyName


class AddShop(BaseModel):
    name: NonEmptyName = Field(description="Название магазина")


class OutShop(BaseModel):
    id: int = Field(description="Идентификатор магазина")
    name: str = Field(description="Название магазина")

    model_config = ConfigDict(from_attributes=True)


class ListShop(BaseModel):
    items: list[OutShop] = Field(description="Список магазинов")
    total: int = Field(description="Общее количество магазинов")
