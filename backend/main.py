from fastapi import FastAPI

from backend.database import Base, engine
import backend.models  # noqa: F401 — ensures models are registered

Base.metadata.create_all(bind=engine)
app = FastAPI()


@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "Hello World!"}
