from backend.database import Base
from sqlalchemy import Column, Integer, String, ForeignKey, Date, DateTime, func




class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key = True)
    email = Column(String, unique = True, nullable = False)
    password_hash = Column(String, nullable = False)

class FoodItem(Base):
    __tablename__ = "food_items"
    id = Column(Integer, primary_key = True)  # Each item gets unique ID
    user_id = Column(Integer, ForeignKey("users.id"), nullable = False)
    name = Column(String, nullable = False)
    category = Column(String, nullable = False, default = "unknown")
    printed_expiration_date = Column(Date, nullable = True)
    opened_date = Column(Date, nullable = True)
    shelf_life_days = Column(Integer, nullable = True)
    created_at = Column(DateTime, server_default = func.now())

