from datetime import date
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

Username = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=50)]
Password = Annotated[str, StringConstraints(min_length=8, max_length=128)]
OptionalText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]


class RegisterUser(BaseModel):
    username: Username = Field(description="Имя пользователя для входа")
    password: Password = Field(description="Пароль, от 8 до 128 символов")
    email: OptionalText | None = Field(default=None, description="Email")
    full_name: OptionalText | None = Field(default=None, description="Отображаемое имя")

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: str | None = None


class OutUser(BaseModel):
    id: int
    username: str
    email: str | None = None
    full_name: str | None = None
    disabled: bool
    created_at: date

    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, populate_by_name=True)
