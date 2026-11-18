"""Apply small, versioned schema updates without an additional dependency."""

from sqlalchemy import (
    Column,
    DateTime,
    MetaData,
    String,
    Table,
    inspect,
    select,
    text,
)
from sqlalchemy.engine import Engine

MIGRATION_VERSION = "0001_add_product_barcode_schema"

_migration_metadata = MetaData()
_schema_migrations = Table(
    "schema_migrations",
    _migration_metadata,
    Column("version", String, primary_key=True),
)
_products = Table(
    "products",
    _migration_metadata,
    Column("barcode", String, primary_key=True),
    Column("name", String, nullable=False),
    Column("brand", String, nullable=True),
    Column("food_type", String, nullable=True),
    Column("fetched_at", DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")),
)


def run_migrations(engine: Engine) -> None:
    """Add barcode-related columns and the products cache table once."""
    with engine.begin() as connection:
        _schema_migrations.create(connection, checkfirst=True)
        applied_versions = connection.execute(select(_schema_migrations.c.version)).scalars()
        if MIGRATION_VERSION in applied_versions:
            return

        inspector = inspect(connection)
        if not inspector.has_table("food_items"):
            raise RuntimeError("Cannot migrate database: food_items table does not exist")

        existing_columns = {
            column["name"] for column in inspector.get_columns("food_items")
        }
        if "food_type" not in existing_columns:
            connection.execute(text("ALTER TABLE food_items ADD COLUMN food_type VARCHAR"))
        if "barcode" not in existing_columns:
            connection.execute(text("ALTER TABLE food_items ADD COLUMN barcode VARCHAR"))

        _products.create(connection, checkfirst=True)
        connection.execute(
            _schema_migrations.insert().values(version=MIGRATION_VERSION)
        )
