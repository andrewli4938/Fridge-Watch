from datetime import date

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.auth import (
    DUMMY_PASSWORD_HASH,
    DUPLICATE_EMAIL_MESSAGE,
    GOOGLE_SIGN_IN_FAILED_MESSAGE,
    INCORRECT_LOGIN_MESSAGE,
    NOT_AUTHENTICATED_MESSAGE,
    create_access_token,
    get_current_user_id,
    google_owns_email,
    hash_password,
    normalize_email,
    validate_registration,
    verify_google_credential,
    verify_password,
)
from backend.database import Base, engine, SessionLocal, get_db
from backend.expiration import calculate_effective_expiration_date, calculate_status
from backend.migrations import run_migrations
from backend.product_lookup import (
    ProductLookupError,
    fetch_open_food_facts_product,
    fetch_usda_product,
)
import backend.models  # noqa: F401 — ensures models are registered
from backend.models import Category, FoodItem, Product, User


ALLOWED_CATEGORIES = {"fridge", "freezer"}
ALLOWED_FOOD_TYPES = {
    "dairy", "eggs", "meat", "seafood", "produce",
    "leftovers", "bread", "drinks", "other",
}
INVALID_CATEGORY_MESSAGE = "Category must be fridge or freezer."
MAX_CATEGORY_NAME_LENGTH = 30
INVALID_CATEGORY_NAME_MESSAGE = "Category name must be 1 to 30 characters."
INVALID_PARENT_CATEGORY_MESSAGE = "Parent category must be fridge or freezer."
DUPLICATE_CATEGORY_MESSAGE = "A category with this name already exists."
CATEGORY_NOT_FOUND_MESSAGE = "Category not found"


class CategoryCreate(BaseModel):
    name: str
    parent: str


class CategoryResponse(BaseModel):
    id: int
    name: str
    parent: str


class ItemCreate(BaseModel):
    name: str
    category: str = "fridge"
    category_id: int | None = None
    food_type: str | None = None
    barcode: str | None = None
    printed_expiration_date: date | None = None
    opened_date: date | None = None
    shelf_life_days: int | None = None


class BatchItemCreate(ItemCreate):
    quantity: int = Field(default=1, ge=1)


class ItemPatch(BaseModel):
    name: str | None = None
    food_type: str | None = None
    category: str | None = None
    category_id: int | None = None
    printed_expiration_date: date | None = None
    opened_date: date | None = None
    shelf_life_days: int | None = None
    expiration_override_date: date | None = None

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> "ItemPatch":
        if not self.model_fields_set:
            raise ValueError("At least one editable field is required.")
        return self


class ItemResponse(BaseModel):
    id: int
    name: str
    category: str
    category_id: int | None = None
    food_type: str | None
    barcode: str | None
    printed_expiration_date: date | None
    opened_date: date | None
    shelf_life_days: int | None
    expiration_override_date: date | None
    effective_expiration_date: date | None
    status: str

    model_config = {"from_attributes": True}


class ProductResponse(BaseModel):
    barcode: str
    name: str
    food_type: str | None


# No Field constraints here: bad input must get the contract's 400 message, not FastAPI's 422.
class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str | None = None


class RegisterResponse(BaseModel):
    id: int
    email: str


class MeResponse(BaseModel):
    id: int
    email: str
    name: str | None


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str


# The default keeps a missing credential on the contract's 401 instead of FastAPI's 422.
class GoogleSignInRequest(BaseModel):
    credential: str = ""


def _to_item_response(item: FoodItem) -> ItemResponse:
    effective_date = calculate_effective_expiration_date(item)
    return ItemResponse(
        id=item.id,
        name=item.name,
        category=item.category,
        category_id=item.category_id,
        food_type=item.food_type,
        barcode=item.barcode,
        printed_expiration_date=item.printed_expiration_date,
        opened_date=item.opened_date,
        shelf_life_days=item.shelf_life_days,
        expiration_override_date=item.expiration_override_date,
        effective_expiration_date=effective_date,
        status=calculate_status(effective_expiration_date=effective_date),
    )


def _to_product_response(product: Product) -> ProductResponse:
    name = product.name
    if product.brand and not name.casefold().startswith(product.brand.casefold()):
        name = f"{product.brand} {name}"
    return ProductResponse(
        barcode=product.barcode,
        name=name,
        food_type=product.food_type,
    )

Base.metadata.create_all(bind=engine)
run_migrations(engine)
app = FastAPI()

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://fridgewatch.vercel.app",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"^https:\/\/.*\.vercel\.app$",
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


def _find_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()


def _normalize_name(name: str | None) -> str | None:
    """Trim a provided display name, returning None when omitted or blank."""
    if name is None:
        return None
    trimmed = name.strip()
    return trimmed or None


@app.post("/auth/register", response_model=RegisterResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> RegisterResponse:
    email = normalize_email(payload.email)
    message = validate_registration(email, payload.password)
    if message:
        raise HTTPException(status_code=400, detail=message)

    # Emails are stored lowercased, so this exact match also catches other letter cases.
    if _find_user_by_email(db, email):
        raise HTTPException(status_code=409, detail=DUPLICATE_EMAIL_MESSAGE)

    user = User(
        email=email,
        name=_normalize_name(payload.name),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        # Two requests for the same email at once: the unique constraint lets only one through.
        db.rollback()
        raise HTTPException(status_code=409, detail=DUPLICATE_EMAIL_MESSAGE)
    db.refresh(user)
    return RegisterResponse(id=user.id, email=user.email)


@app.get("/me", response_model=MeResponse)
def get_me(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> MeResponse:
    """Return the signed-in user's id, email, and optional name."""
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=NOT_AUTHENTICATED_MESSAGE,
            headers={"WWW-Authenticate": "Bearer"},
        )
    return MeResponse(id=user.id, email=user.email, name=user.name)


@app.post("/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    user = _find_user_by_email(db, normalize_email(payload.email))
    if user is None:
        # Still check a password, so an unknown email answers as slowly as a wrong password.
        verify_password(payload.password, DUMMY_PASSWORD_HASH)
        raise HTTPException(status_code=401, detail=INCORRECT_LOGIN_MESSAGE)
    if user.password_hash is None:
        # A Google-only account has no password; answer exactly like an unknown email (US-1-T-15).
        verify_password(payload.password, DUMMY_PASSWORD_HASH)
        raise HTTPException(status_code=401, detail=INCORRECT_LOGIN_MESSAGE)
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail=INCORRECT_LOGIN_MESSAGE)
    return LoginResponse(access_token=create_access_token(user.id), token_type="bearer")


@app.post("/auth/google", response_model=LoginResponse)
def google_sign_in(payload: GoogleSignInRequest, db: Session = Depends(get_db)) -> LoginResponse:
    """Sign in with a Google ID token, creating the account the first time (US-1-T-15)."""
    claims = verify_google_credential(payload.credential)
    if claims is None:
        raise HTTPException(status_code=401, detail=GOOGLE_SIGN_IN_FAILED_MESSAGE)

    email = normalize_email(claims["email"])
    user = _find_user_by_email(db, email)
    if user is None:
        # A Google-only account: no password, so email sign-in can never reach it.
        user = User(email=email, name=_normalize_name(claims.get("name")), password_hash=None)
        db.add(user)
        try:
            db.commit()
        except IntegrityError:
            # Another first sign-in for this email won the race; use the account it created.
            db.rollback()
            user = _find_user_by_email(db, email)
            if user is None:
                # Still no account (e.g. an old SQLite database where password_hash is NOT NULL).
                raise HTTPException(status_code=401, detail=GOOGLE_SIGN_IN_FAILED_MESSAGE)
    elif user.password_hash is not None and not google_owns_email(claims):
        # A password account is reached only when Google is authoritative for its email.
        raise HTTPException(status_code=401, detail=GOOGLE_SIGN_IN_FAILED_MESSAGE)
    elif user.name is None:
        # An existing account keeps its own name; Google only fills in a missing one.
        # Its password_hash is never touched, so password sign-in keeps working.
        user.name = _normalize_name(claims.get("name"))
        db.commit()
    return LoginResponse(access_token=create_access_token(user.id), token_type="bearer")


def _normalize_category(category: str, detail: str = INVALID_CATEGORY_MESSAGE) -> str:
    """Validate and normalize storage category to 'fridge' or 'freezer'."""
    normalized = category.strip().lower()
    if normalized not in ALLOWED_CATEGORIES:
        raise HTTPException(status_code=400, detail=detail)
    return normalized


def _normalize_category_name(name: str) -> str:
    """Trim and validate a user-created category name (1 to 30 characters)."""
    trimmed = name.strip()
    if not trimmed or len(trimmed) > MAX_CATEGORY_NAME_LENGTH:
        raise HTTPException(status_code=400, detail=INVALID_CATEGORY_NAME_MESSAGE)
    return trimmed


def _resolve_item_location(
    db: Session, user_id: int, category: str, category_id: int | None
) -> tuple[str, int | None]:
    """Return (storage_category, category_id), inheriting parent for custom categories."""
    if category_id is None:
        return _normalize_category(category), None

    custom = (
        db.query(Category)
        .filter(Category.id == category_id, Category.user_id == user_id)
        .first()
    )
    if custom is None:
        raise HTTPException(status_code=404, detail=CATEGORY_NOT_FOUND_MESSAGE)
    return custom.parent, custom.id


@app.get("/categories", response_model=list[CategoryResponse])
def get_categories(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> list[CategoryResponse]:
    """Return the signed-in user's custom categories ordered by creation id."""
    categories = (
        db.query(Category)
        .filter(Category.user_id == user_id)
        .order_by(Category.id)
        .all()
    )
    return [
        CategoryResponse(id=cat.id, name=cat.name, parent=cat.parent)
        for cat in categories
    ]


@app.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    payload: CategoryCreate,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> CategoryResponse:
    """Create a custom category under Fridge or Freezer for the signed-in user."""
    name = _normalize_category_name(payload.name)
    parent = _normalize_category(payload.parent, INVALID_PARENT_CATEGORY_MESSAGE)

    duplicate = (
        db.query(Category)
        .filter(
            Category.user_id == user_id,
            func.lower(Category.name) == name.lower(),
        )
        .first()
    )
    if duplicate is not None:
        raise HTTPException(status_code=409, detail=DUPLICATE_CATEGORY_MESSAGE)

    category = Category(user_id=user_id, name=name, parent=parent)
    db.add(category)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=DUPLICATE_CATEGORY_MESSAGE)
    db.refresh(category)
    return CategoryResponse(id=category.id, name=category.name, parent=category.parent)


@app.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> None:
    """Delete a custom category and move its items back to its parent location."""
    category = (
        db.query(Category)
        .filter(Category.id == category_id, Category.user_id == user_id)
        .first()
    )
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=CATEGORY_NOT_FOUND_MESSAGE,
        )

    db.query(FoodItem).filter(
        FoodItem.user_id == user_id,
        FoodItem.category_id == category_id,
    ).update({"category": category.parent, "category_id": None})
    db.delete(category)
    db.commit()


@app.post("/items", response_model=ItemResponse, status_code=201)
def create_item(
    item: ItemCreate,
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> ItemResponse:
    category, category_id = _resolve_item_location(
        db, user_id, item.category, item.category_id
    )
    new_item = FoodItem(
        user_id=user_id,
        name=item.name,
        category=category,
        category_id=category_id,
        food_type=item.food_type,
        barcode=item.barcode,
        printed_expiration_date=item.printed_expiration_date,
        opened_date=item.opened_date,
        shelf_life_days=item.shelf_life_days,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return _to_item_response(new_item)


@app.post("/items/batch", response_model=list[ItemResponse], status_code=201)
def create_items_batch(
    items: list[BatchItemCreate],
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> list[ItemResponse]:
    resolved_locations = [
        _resolve_item_location(db, user_id, item.category, item.category_id)
        for item in items
    ]
    new_items = [
        FoodItem(
            user_id=user_id,
            name=item.name,
            category=category,
            category_id=category_id,
            food_type=item.food_type,
            barcode=item.barcode,
            printed_expiration_date=item.printed_expiration_date,
            opened_date=item.opened_date,
            shelf_life_days=item.shelf_life_days,
        )
        for item, (category, category_id) in zip(items, resolved_locations)
        for _ in range(item.quantity)
    ]
    db.add_all(new_items)
    db.commit()
    for new_item in new_items:
        db.refresh(new_item)
    return [_to_item_response(item) for item in new_items]


# Needs a valid token like /items, though product data is shared and not per user.
@app.get(
    "/products/{barcode}",
    response_model=ProductResponse,
    dependencies=[Depends(get_current_user_id)],
)
def get_product(
    barcode: str,
    db: Session = Depends(get_db),
) -> ProductResponse:
    cached_product = db.query(Product).filter(Product.barcode == barcode).first()
    if cached_product:
        return _to_product_response(cached_product)

    try:
        product_data = fetch_open_food_facts_product(barcode)
    except ProductLookupError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Product lookup service is unavailable",
        ) from error

    if product_data is None:
        product_data = fetch_usda_product(barcode)

    if product_data is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    product = Product(barcode=barcode, **product_data)
    db.add(product)
    db.commit()
    db.refresh(product)
    return _to_product_response(product)


@app.get("/items", response_model=list[ItemResponse])
def get_items(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
) -> list[ItemResponse]:
    items = db.query(FoodItem).filter(FoodItem.user_id == user_id).all()
    return [_to_item_response(item) for item in items]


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

    fields = payload.model_fields_set
    if "name" in fields:
        if payload.name is None or not payload.name.strip():
            raise HTTPException(status_code=422, detail="Name cannot be blank")
        item.name = payload.name.strip()

    if "food_type" in fields:
        if payload.food_type is not None and payload.food_type not in ALLOWED_FOOD_TYPES:
            raise HTTPException(status_code=422, detail="Invalid food type")
        item.food_type = payload.food_type

    if "category" in fields or "category_id" in fields:
        if "category" in fields and payload.category is None:
            raise HTTPException(status_code=422, detail="Category cannot be null")
        category = payload.category if "category" in fields else item.category
        category_id = payload.category_id if "category_id" in fields else item.category_id
        item.category, item.category_id = _resolve_item_location(
            db, user_id, category, category_id
        )

    for field_name in (
        "printed_expiration_date",
        "opened_date",
        "shelf_life_days",
        "expiration_override_date",
    ):
        if field_name in fields:
            setattr(item, field_name, getattr(payload, field_name))

    db.commit()
    db.refresh(item)
    return _to_item_response(item)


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
