from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.config import ACCESS_TOKEN_EXPIRE_MINUTES
from app.db.connection import async_session_factory
from app.modules.models.user import OutUser, RegisterUser, Token
from app.modules.orm.user import User
from app.security import (
    authenticate_user,
    create_access_token,
    get_current_active_user,
    get_password_hash,
)

router = APIRouter(tags=["auth"])


@router.post("/auth/register", response_model=OutUser, status_code=status.HTTP_201_CREATED)
async def register(data: RegisterUser) -> OutUser:
    async with async_session_factory() as session:
        existing = await session.scalar(select(User).where(User.username == data.username))
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Username already registered",
            )

        user = User(
            username=data.username,
            email=data.email,
            full_name=data.full_name,
            hashed_password=get_password_hash(data.password),
            created_at=date.today(),
        )
        session.add(user)
        try:
            await session.commit()
        except IntegrityError:
            await session.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Username already registered",
            )

        return OutUser.model_validate(user)


@router.post("/auth/token", response_model=Token)
async def login_for_access_token(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
) -> Token:
    user = await authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username},
        expires_delta=access_token_expires,
    )
    return Token(access_token=access_token, token_type="bearer")


@router.get("/users/me", response_model=OutUser)
async def read_users_me(
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> OutUser:
    return OutUser.model_validate(current_user)
