"""expand tea for frontend

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-15

"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("UPDATE tea SET description = '' WHERE description IS NULL")

    with op.batch_alter_table("tea") as batch_op:
        batch_op.alter_column(
            "price",
            new_column_name="price_g",
            existing_type=sa.Numeric(precision=10, scale=2),
            nullable=False,
        )
        batch_op.alter_column(
            "description",
            existing_type=sa.Text(),
            nullable=False,
            server_default="",
        )
        batch_op.add_column(sa.Column("type", sa.String(length=20), server_default="green", nullable=False))
        batch_op.add_column(sa.Column("rating", sa.Integer(), server_default="0", nullable=False))
        batch_op.add_column(sa.Column("teaware", sa.String(length=20), server_default="gaiwan", nullable=False))
        batch_op.add_column(sa.Column("temperature", sa.String(length=50), server_default="", nullable=False))
        batch_op.add_column(sa.Column("region", sa.String(length=200), server_default="", nullable=False))
        batch_op.add_column(sa.Column("shop", sa.String(length=200), server_default="", nullable=False))
        batch_op.add_column(sa.Column("amount", sa.Numeric(precision=10, scale=2), server_default="0", nullable=False))
        batch_op.add_column(sa.Column("created_at", sa.Date(), server_default=sa.text("CURRENT_DATE"), nullable=False))
        batch_op.add_column(sa.Column("updated_at", sa.Date(), server_default=sa.text("CURRENT_DATE"), nullable=False))
        batch_op.add_column(sa.Column("favorite", sa.Boolean(), server_default=sa.false(), nullable=False))
        batch_op.create_check_constraint(
            "ck_tea_type",
            "type IN ('green', 'white', 'yellow', 'oolong', 'red', 'puer', 'herbal')",
        )
        batch_op.create_check_constraint(
            "ck_tea_teaware",
            "teaware IN ('gaiwan', 'teapot', 'brewer', 'cup', 'other')",
        )
        batch_op.create_check_constraint("ck_tea_rating", "rating BETWEEN 0 AND 5")
        batch_op.create_check_constraint("ck_tea_amount", "amount >= 0")
        batch_op.create_check_constraint("ck_tea_price_g", "price_g > 0")


def downgrade() -> None:
    with op.batch_alter_table("tea") as batch_op:
        batch_op.drop_constraint("ck_tea_price_g", type_="check")
        batch_op.drop_constraint("ck_tea_amount", type_="check")
        batch_op.drop_constraint("ck_tea_rating", type_="check")
        batch_op.drop_constraint("ck_tea_teaware", type_="check")
        batch_op.drop_constraint("ck_tea_type", type_="check")
        batch_op.drop_column("favorite")
        batch_op.drop_column("updated_at")
        batch_op.drop_column("created_at")
        batch_op.drop_column("amount")
        batch_op.drop_column("shop")
        batch_op.drop_column("region")
        batch_op.drop_column("temperature")
        batch_op.drop_column("teaware")
        batch_op.drop_column("rating")
        batch_op.drop_column("type")
        batch_op.alter_column(
            "description",
            existing_type=sa.Text(),
            nullable=True,
            server_default=None,
        )
        batch_op.alter_column(
            "price_g",
            new_column_name="price",
            existing_type=sa.Numeric(precision=10, scale=2),
            nullable=False,
        )
