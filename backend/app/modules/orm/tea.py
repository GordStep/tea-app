from datetime import date
from decimal import Decimal

from sqlalchemy import Boolean, CheckConstraint, Date, Numeric, String, Text, false, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Tea(Base):
    __tablename__ = "tea"
    __table_args__ = (
        CheckConstraint(
            "type IN ('green', 'white', 'yellow', 'oolong', 'red', 'puer', 'herbal')",
            name="ck_tea_type",
        ),
        CheckConstraint(
            "teaware IN ('gaiwan', 'teapot', 'brewer', 'cup', 'other')",
            name="ck_tea_teaware",
        ),
        CheckConstraint("rating BETWEEN 0 AND 5", name="ck_tea_rating"),
        CheckConstraint("amount >= 0", name="ck_tea_amount"),
        CheckConstraint("price_g > 0", name="ck_tea_price_g"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    type: Mapped[str] = mapped_column(String(20), nullable=False, default="green", server_default="green")
    rating: Mapped[int] = mapped_column(nullable=False, default=0, server_default="0")
    teaware: Mapped[str] = mapped_column(String(20), nullable=False, default="gaiwan", server_default="gaiwan")
    description: Mapped[str] = mapped_column(Text, nullable=False, server_default="")
    temperature: Mapped[str] = mapped_column(String(50), nullable=False, server_default="")
    region: Mapped[str] = mapped_column(String(200), nullable=False, server_default="")
    shop: Mapped[str] = mapped_column(String(200), nullable=False, server_default="")
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0"), server_default="0")
    price_g: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    created_at: Mapped[date] = mapped_column(
        Date, nullable=False, default=date.today, server_default=func.current_date()
    )
    updated_at: Mapped[date] = mapped_column(
        Date, nullable=False, default=date.today, onupdate=date.today, server_default=func.current_date()
    )
    favorite: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default=false())
