from sqlalchemy import (
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)

from backend.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=True)
    # NULL means a Google-only account with no password (US-1-T-15).
    password_hash = Column(String, nullable=True)


class Category(Base):
    __tablename__ = "categories"
    __table_args__ = (
        UniqueConstraint("user_id", "name", name="uq_categories_user_name"),
    )

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    parent = Column(String, nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())


class FoodItem(Base):
    __tablename__ = "food_items"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False, default="fridge")
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    printed_expiration_date = Column(Date, nullable=True)
    opened_date = Column(Date, nullable=True)
    shelf_life_days = Column(Integer, nullable=True)
    expiration_override_date = Column(Date, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    food_type = Column(String, nullable=True)
    barcode = Column(String, nullable=True)


class Product(Base):
    __tablename__ = "products"

    barcode = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    brand = Column(String, nullable=True)
    food_type = Column(String, nullable=True)
    fetched_at = Column(DateTime, nullable=False, server_default=func.now())
