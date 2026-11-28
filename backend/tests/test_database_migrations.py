from sqlalchemy import (
    Column,
    Integer,
    MetaData,
    String,
    Table,
    create_engine,
    inspect,
    text,
)

from backend.migrations import run_migrations


def test_US_9_T_1_migrates_existing_food_items_without_data_loss() -> None:
    engine = create_engine("sqlite://")
    old_metadata = MetaData()
    food_items = Table(
        "food_items",
        old_metadata,
        Column("id", Integer, primary_key=True),
        Column("name", String, nullable=False),
    )
    old_metadata.create_all(engine)

    with engine.begin() as connection:
        connection.execute(food_items.insert().values(id=1, name="Saved soup"))

    run_migrations(engine)
    run_migrations(engine)

    inspector = inspect(engine)
    food_item_columns = {column["name"] for column in inspector.get_columns("food_items")}
    assert {"food_type", "barcode"}.issubset(food_item_columns)

    product_columns = {column["name"] for column in inspector.get_columns("products")}
    assert {"barcode", "name", "brand", "food_type", "fetched_at"}.issubset(
        product_columns
    )

    with engine.connect() as connection:
        saved_item = connection.execute(
            text("SELECT id, name, food_type, barcode FROM food_items WHERE id = 1")
        ).one()

    assert saved_item.id == 1
    assert saved_item.name == "Saved soup"
    assert saved_item.food_type is None
    assert saved_item.barcode is None

    engine.dispose()


def test_US_1_T_13_AC1_migrates_existing_users_with_nullable_name() -> None:
    engine = create_engine("sqlite://")
    old_metadata = MetaData()
    users = Table(
        "users",
        old_metadata,
        Column("id", Integer, primary_key=True),
        Column("email", String, nullable=False),
        Column("password_hash", String, nullable=False),
    )
    Table(
        "food_items",
        old_metadata,
        Column("id", Integer, primary_key=True),
        Column("name", String, nullable=False),
    )
    old_metadata.create_all(engine)

    with engine.begin() as connection:
        connection.execute(
            users.insert().values(
                id=1, email="sam@example.com", password_hash="existing-hash"
            )
        )

    run_migrations(engine)
    run_migrations(engine)

    inspector = inspect(engine)
    user_columns = {
        column["name"]: column for column in inspector.get_columns("users")
    }
    assert "name" in user_columns
    assert user_columns["name"]["nullable"] is True

    with engine.connect() as connection:
        saved_user = connection.execute(
            text("SELECT id, email, password_hash, name FROM users WHERE id = 1")
        ).one()

    assert saved_user.id == 1
    assert saved_user.email == "sam@example.com"
    assert saved_user.password_hash == "existing-hash"
    assert saved_user.name is None

    engine.dispose()


def test_US_15_T_1_AC1_migrates_unknown_items_to_fridge() -> None:
    engine = create_engine("sqlite://")
    old_metadata = MetaData()
    food_items = Table(
        "food_items",
        old_metadata,
        Column("id", Integer, primary_key=True),
        Column("name", String, nullable=False),
        Column("category", String, nullable=False),
        Column("food_type", String, nullable=True),
        Column("barcode", String, nullable=True),
    )
    old_metadata.create_all(engine)

    with engine.begin() as connection:
        connection.execute(
            food_items.insert(),
            [
                {"id": 1, "name": "Soup", "category": "unknown", "food_type": "leftovers", "barcode": None},
                {"id": 2, "name": "Milk", "category": "UNKNOWN", "food_type": "dairy", "barcode": "111"},
                {"id": 3, "name": "Peas", "category": "freezer", "food_type": "produce", "barcode": None},
                {"id": 4, "name": "Eggs", "category": "fridge", "food_type": "eggs", "barcode": None},
            ],
        )

    run_migrations(engine)
    run_migrations(engine)

    with engine.connect() as connection:
        rows = connection.execute(
            text("SELECT id, name, category, food_type, barcode FROM food_items ORDER BY id")
        ).all()

    assert [(row.id, row.name, row.category, row.food_type, row.barcode) for row in rows] == [
        (1, "Soup", "fridge", "leftovers", None),
        (2, "Milk", "fridge", "dairy", "111"),
        (3, "Peas", "freezer", "produce", None),
        (4, "Eggs", "fridge", "eggs", None),
    ]

    engine.dispose()
