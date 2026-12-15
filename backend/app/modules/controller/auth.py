from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.config import ACCESS_TOKEN_EXPIRE_MINUTES
from app.db.connection import async_session_factory
from app.modules.controller.default_data import seed_default_data
from app.modules.models.user import ChangePassword, OutUser, RegisterUser, Token, UpdateUser
from app.modules.orm.user import User
from app.security import (
    authenticate_user,
    create_access_token,
    get_current_active_user,
    get_password_hash,
    verify_password,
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
            language=data.language,
            created_at=date.today(),
        )
        session.add(user)
        try:
            await session.flush()
            await seed_default_data(session, user.id)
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


@router.patch("/users/me", response_model=OutUser)
async def update_users_me(
    data: UpdateUser,
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> OutUser:
    async with async_session_factory() as session:
        user = await session.get(User, current_user.id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )

        changes = data.model_dump(mode="json", exclude_unset=True)
        for field, value in changes.items():
            setattr(user, field, value)

        await session.commit()
        return OutUser.model_validate(user)


@router.post("/users/me/password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    data: ChangePassword,
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> None:
    async with async_session_factory() as session:
        user = await session.get(User, current_user.id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not verify_password(data.current_password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect password",
            )

        user.hashed_password = get_password_hash(data.new_password)
        await session.commit()
