from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class AddTea(BaseModel):
    name: Name = Field(description="Название чая")
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2, description="Цена чая")
    description: str | None = Field(default=None, description="Описание чая")


class EditTea(BaseModel):
    id: int = Field(description="Идентификатор чая")
    name: Name = Field(default=None, description="Название чая")
    price: Decimal = Field(default=None, gt=0, max_digits=10, decimal_places=2, description="Цена чая")
    description: str | None = Field(default=None, description="Описание чая")


class OutTea(BaseModel):
    id: int = Field(description="Идентификатор чая")
    name: str = Field(description="Название чая")
    price: Decimal = Field(description="Цена чая")
    description: str | None = Field(default=None, description="Описание чая")

    model_config = ConfigDict(from_attributes=True)


class ListTea(BaseModel):
    items: list[OutTea] = Field(description="Список чаёв")
