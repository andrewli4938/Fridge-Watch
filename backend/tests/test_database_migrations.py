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
