from datetime import date

from sqlalchemy import Boolean, CheckConstraint, Date, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.modules.orm.region import Region
from app.modules.orm.shop import Shop


class Tea(Base):
    __tablename__ = "tea"
    __table_args__ = (
        CheckConstraint("rating >= 0 AND rating <= 5", name="ck_tea_rating"),
        CheckConstraint("amount >= 0", name="ck_tea_amount"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    type: Mapped[str] = mapped_column(String(20), nullable=False)
    rating: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    teaware: Mapped[str] = mapped_column(String(20), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    search_key: Mapped[str] = mapped_column(Text, nullable=False)
    temperature: Mapped[str] = mapped_column(String(100), nullable=False)
    region_id: Mapped[int] = mapped_column(ForeignKey("region.id"), nullable=False)
    shop_id: Mapped[int] = mapped_column(ForeignKey("shop.id"), nullable=False)
    amount: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[date] = mapped_column(Date, nullable=False, default=date.today)
    updated_at: Mapped[date] = mapped_column(Date, nullable=False, default=date.today)
    favorite: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    region: Mapped[Region] = relationship()
    shop: Mapped[Shop] = relationship()
