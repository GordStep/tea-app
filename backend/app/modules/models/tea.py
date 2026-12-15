from datetime import date
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from pydantic.alias_generators import to_camel
from pydantic_core import PydanticCustomError

from app.models import InFilter, NonEmptyName


class TeaType(str, Enum):
    green = "green"
    white = "white"
    yellow = "yellow"
    oolong = "oolong"
    red = "red"
    puer = "puer"
    herbal = "herbal"


class Teaware(str, Enum):
    gaiwan = "gaiwan"
    teapot = "teapot"
    brewer = "brewer"
    cup = "cup"
    other = "other"


Rating = Annotated[int, Field(ge=0, le=5)]
Amount = Annotated[int, Field(ge=0)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10000)]
Temperature = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class AddTea(BaseModel):
    name: NonEmptyName = Field(description="Название чая")
    type: TeaType = Field(description="Тип чая")
    rating: Rating = Field(default=0, description="Оценка от 0 до 5")
    teaware: Teaware = Field(description="Посуда")
    description: Description = Field(description="Описание и вкусовые заметки")
    temperature: Temperature = Field(description="Рекомендуемая температура заваривания")
    region: NonEmptyName = Field(description="Регион или локация")
    shop: NonEmptyName = Field(description="Магазин")
    amount: Amount = Field(description="Остаток чая в граммах")
    favorite: bool = Field(default=False, description="Признак избранного")


class EditTea(BaseModel):
    id: int = Field(description="Идентификатор чая")
    name: NonEmptyName | None = Field(default=None, description="Название чая")
    type: TeaType | None = Field(default=None, description="Тип чая")
    rating: Rating | None = Field(default=None, description="Оценка от 0 до 5")
    teaware: Teaware | None = Field(default=None, description="Посуда")
    description: Description | None = Field(default=None, description="Описание и вкусовые заметки")
    temperature: Temperature | None = Field(default=None, description="Рекомендуемая температура заваривания")
    region: NonEmptyName | None = Field(default=None, description="Регион или локация")
    shop: NonEmptyName | None = Field(default=None, description="Магазин")
    amount: Amount | None = Field(default=None, description="Остаток чая в граммах")
    favorite: bool | None = Field(default=None, description="Признак избранного")

    @model_validator(mode="after")
    def reject_explicit_nulls(self):
        for field in self.model_fields_set:
            if field != "id" and getattr(self, field) is None:
                raise PydanticCustomError(
                    "null_not_allowed",
                    "Field '{field}' cannot be null",
                    {"field": field},
                )
        return self


class OutTea(BaseModel):
    id: int = Field(description="Идентификатор чая")
    name: str = Field(description="Название чая")
    type: TeaType = Field(description="Тип чая")
    rating: int = Field(description="Оценка от 0 до 5")
    teaware: Teaware = Field(description="Посуда")
    description: str = Field(description="Описание и вкусовые заметки")
    temperature: str = Field(description="Рекомендуемая температура заваривания")
    region: str = Field(description="Регион или локация")
    shop: str = Field(description="Магазин")
    amount: int = Field(description="Остаток чая в граммах")
    created_at: date = Field(description="Дата создания")
    updated_at: date = Field(description="Дата обновления")
    favorite: bool = Field(description="Признак избранного")

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class FilterTea(InFilter):
    search: str | None = Field(default=None, max_length=200, description="Поиск по названию и описанию")
    types: list[TeaType] | None = Field(default=None, description="Фильтр по типам чая")
    teawares: list[Teaware] | None = Field(default=None, description="Фильтр по посуде")
    favorite: bool | None = Field(default=None, description="Фильтр по избранному")
    shop: str | None = Field(default=None, max_length=200, description="Фильтр по магазину")
    region: str | None = Field(default=None, max_length=200, description="Фильтр по региону")


class ListTea(BaseModel):
    items: list[OutTea] = Field(description="Список чаёв")
    total: int = Field(description="Общее количество чаёв с учётом фильтров")
