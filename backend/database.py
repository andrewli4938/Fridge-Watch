import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL") #fetching user and password for DB

engine = create_engine(DATABASE_URL) # engine creates connection to DB from server
SessionLocal = sessionmaker(bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal() #creates a session in DB for an endpoint.
    try:
        yield db # hands session to endpoint
    finally:
        db.close()