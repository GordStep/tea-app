from pydantic import BaseModel, ConfigDict, Field

from app.models import NonEmptyName


class AddRegion(BaseModel):
    name: NonEmptyName = Field(description="Название региона или локации")


class OutRegion(BaseModel):
    id: int = Field(description="Идентификатор региона")
    name: str = Field(description="Название региона или локации")

    model_config = ConfigDict(from_attributes=True)


class ListRegion(BaseModel):
    items: list[OutRegion] = Field(description="Список регионов")
    total: int = Field(description="Общее количество регионов")
