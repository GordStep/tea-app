from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from pydantic.alias_generators import to_camel
from pydantic_core import PydanticCustomError

Language = Literal["ru", "en"]

Username = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=50)]
Password = Annotated[str, StringConstraints(min_length=8, max_length=128)]
OptionalText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]


class RegisterUser(BaseModel):
    username: Username = Field(description="Имя пользователя для входа")
    password: Password = Field(description="Пароль, от 8 до 128 символов")
    email: OptionalText | None = Field(default=None, description="Email")
    full_name: OptionalText | None = Field(default=None, description="Отображаемое имя")
    language: Language = Field(default="ru", description="Язык интерфейса")

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class UpdateUser(BaseModel):
    email: OptionalText | None = Field(default=None, description="Email; null очищает значение")
    full_name: OptionalText | None = Field(default=None, description="Отображаемое имя; null очищает значение")
    language: Language | None = Field(default=None, description="Язык интерфейса")

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    @model_validator(mode="after")
    def reject_null_language(self):
        if "language" in self.model_fields_set and self.language is None:
            raise PydanticCustomError("null_not_allowed", "Field 'language' cannot be null")
        return self


class ChangePassword(BaseModel):
    current_password: Annotated[str, StringConstraints(min_length=1, max_length=128)] = Field(
        description="Текущий пароль"
    )
    new_password: Password = Field(description="Новый пароль, от 8 до 128 символов")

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
    language: Language
    created_at: date

    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, populate_by_name=True)
