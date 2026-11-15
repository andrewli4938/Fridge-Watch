from datetime import date

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.auth import get_current_user_id
from backend.database import Base, engine, SessionLocal, get_db
import backend.models  # noqa: F401 — ensures models are registered
from backend.models import FoodItem, User


class ItemCreate(BaseModel):
    name: str
    category: str = "unknown"
    printed_expiration_date: date | None = None
    opened_date: date | None = None
    shelf_life_days: int | None = None


class ItemPatch(BaseModel):
    opened_date: date
    shelf_life_days: int | None = None


class ItemResponse(BaseModel):
    id: int
    name: str
    category: str
    printed_expiration_date: date | None
    opened_date: date | None
    shelf_life_days: int | None
    effective_expiration_date: date | None
    status: str

    model_config = {"from_attributes": True}

Base.metadata.create_all(bind=engine)
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Creates a new user
db = SessionLocal()
if not db.query(User).filter(User.id==1).first():
    db.add(User(email="test@test.com", password_hash="fakehash"))
    db.commit()
db.close()


@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "Hello World!"}


@app.post("/items", response_model=ItemResponse, status_code=201)
def create_item(
    item: ItemCreate,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> ItemResponse:
    new_item = FoodItem(
        user_id=user_id,
        name=item.name,
        category=item.category,
        printed_expiration_date=item.printed_expiration_date,
        opened_date=item.opened_date,
        shelf_life_days=item.shelf_life_days,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    try:
        from backend.expiration import calculate_effective_expiration_date, calculate_status
    except ImportError:
        def calculate_status(_item):
            return "unknown"
        def calculate_effective_expiration_date(_item):
            return None

    return ItemResponse(
        id=new_item.id,
        name=new_item.name,
        category=new_item.category,
        printed_expiration_date=new_item.printed_expiration_date,
        opened_date=new_item.opened_date,
        shelf_life_days=new_item.shelf_life_days,
        effective_expiration_date=calculate_effective_expiration_date(new_item),
        status=calculate_status(new_item),
    )


@app.get("/items", response_model=list[ItemResponse])
def get_items(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> list[ItemResponse]:
    # Try importing expiration calculation logic if available; fallback to "unknown"
    try:
        from backend.expiration import calculate_effective_expiration_date, calculate_status
    except ImportError:
        def calculate_status(_item):
            return "unknown"
        def calculate_effective_expiration_date(_item):
            return None

    items = db.query(FoodItem).filter(FoodItem.user_id == user_id).all()
    return [
        ItemResponse(
            id=item.id,
            name=item.name,
            category=item.category,
            printed_expiration_date=item.printed_expiration_date,
            opened_date=item.opened_date,
            shelf_life_days=item.shelf_life_days,
            effective_expiration_date=calculate_effective_expiration_date(item),
            status=calculate_status(item),
        )
        for item in items
    ]


@app.patch("/items/{item_id}", response_model=ItemResponse)
def patch_item(
    item_id: int,
    payload: ItemPatch,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> ItemResponse:
    item = (
        db.query(FoodItem)
        .filter(FoodItem.id == item_id, FoodItem.user_id == user_id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found",
        )

    item.opened_date = payload.opened_date
    if payload.shelf_life_days is not None:
        item.shelf_life_days = payload.shelf_life_days

    db.commit()
    db.refresh(item)

    try:
        from backend.expiration import calculate_effective_expiration_date, calculate_status
    except ImportError:
        def calculate_status(_item):
            return "unknown"
        def calculate_effective_expiration_date(_item):
            return None

    return ItemResponse(
        id=item.id,
        name=item.name,
        category=item.category,
        printed_expiration_date=item.printed_expiration_date,
        opened_date=item.opened_date,
        shelf_life_days=item.shelf_life_days,
        effective_expiration_date=calculate_effective_expiration_date(item),
        status=calculate_status(item),
    )


@app.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> None:
    item = (
        db.query(FoodItem)
        .filter(FoodItem.id == item_id, FoodItem.user_id == user_id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found",
        )

    db.delete(item)
    db.commit()

