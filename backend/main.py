from fastapi import FastAPI

from backend.database import Base, engine, SessionLocal
import backend.models  # noqa: F401 — ensures models are registered
from backend.models import User

Base.metadata.create_all(bind=engine)
app = FastAPI()

# Creates a new user
db = SessionLocal()
if not db.query(User).filter(User.id==1).first():
    db.add(User(email="test@test.com", password_hash="fakehash"))
    db.commit()
db.close()


@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "Hello World!"}
