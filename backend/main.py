from fastapi import FastAPI
from backend.database import engine, Base
import backend.models  # noqa: F401 — ensures models are registered
Base.metadata.create_all(bind=engine)
app = FastAPI()

@app.get("/")
async def root():
    return {"message": "Hello World!"}