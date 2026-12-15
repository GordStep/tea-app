from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

NonEmptyName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
OrderField = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=64)]


class InId(BaseModel):
    id: int = Field(description="Идентификатор")


class InFilter(BaseModel):
    limit: int | None = Field(
        default=None,
        ge=0,
        description="Ограничение количества записей в одном ответе",
    )
    offset: int | None = Field(
        default=None,
        ge=0,
        description="Смещение",
    )
    order: dict[OrderField, Literal["asc", "desc"]] | None = Field(
        default=None,
        max_length=16,
        description="Сортировка: словарь «поле → asc или desc»",
    )
