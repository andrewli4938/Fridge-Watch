import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")  # Fetching user and password for DB

engine = create_engine(DATABASE_URL)  # Engine creates connection to DB from server
SessionLocal = sessionmaker(bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()  # Creates a session in DB for an endpoint.
    try:
        yield db  # Hands session to endpoint
    finally:
        db.close()