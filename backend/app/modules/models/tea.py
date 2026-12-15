from datetime import date
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
Region = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
TeaType = Literal["green", "white", "yellow", "oolong", "red", "puer", "herbal"]
Teaware = Literal["gaiwan", "teapot", "brewer", "cup", "other"]


class AddTea(BaseModel):
    name: Name = Field(description="Название чая")
    type: TeaType = Field(description="Тип чая")
    rating: int = Field(default=0, ge=0, le=5, description="Оценка от 0 до 5")
    teaware: Teaware = Field(description="Посуда для заваривания")
    description: Description = Field(description="Описание и вкусовые заметки")
    temperature: ShortText = Field(description="Рекомендуемая температура заваривания")
    region: Region = Field(description="Регион или локация")
    shop: Region = Field(description="Магазин")
    amount: Decimal = Field(ge=0, max_digits=10, decimal_places=2, description="Остаток в граммах")
    price_g: Decimal = Field(gt=0, max_digits=10, decimal_places=2, description="Цена за грамм")
    favorite: bool = Field(default=False, description="Признак избранного")


class EditTea(BaseModel):
    id: int = Field(description="Идентификатор чая")
    name: Name = Field(default=None, description="Название чая")
    type: TeaType = Field(default=None, description="Тип чая")
    rating: int = Field(default=None, ge=0, le=5, description="Оценка от 0 до 5")
    teaware: Teaware = Field(default=None, description="Посуда для заваривания")
    description: Description = Field(default=None, description="Описание и вкусовые заметки")
    temperature: ShortText = Field(default=None, description="Рекомендуемая температура заваривания")
    region: Region = Field(default=None, description="Регион или локация")
    shop: Region = Field(default=None, description="Магазин")
    amount: Decimal = Field(default=None, ge=0, max_digits=10, decimal_places=2, description="Остаток в граммах")
    price_g: Decimal = Field(default=None, gt=0, max_digits=10, decimal_places=2, description="Цена за грамм")
    favorite: bool = Field(default=None, description="Признак избранного")


class OutTea(BaseModel):
    id: int = Field(description="Идентификатор чая")
    name: str = Field(description="Название чая")
    type: TeaType = Field(description="Тип чая")
    rating: int = Field(description="Оценка от 0 до 5")
    teaware: Teaware = Field(description="Посуда для заваривания")
    description: str = Field(description="Описание и вкусовые заметки")
    temperature: str = Field(description="Рекомендуемая температура заваривания")
    region: str = Field(description="Регион или локация")
    shop: str = Field(description="Магазин")
    amount: Decimal = Field(description="Остаток в граммах")
    price_g: Decimal = Field(description="Цена за грамм")
    created_at: date = Field(alias="createdAt", description="Дата создания")
    updated_at: date = Field(alias="updatedAt", description="Дата последнего изменения")
    favorite: bool = Field(description="Признак избранного")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class ListTea(BaseModel):
    items: list[OutTea] = Field(description="Список чаёв")
