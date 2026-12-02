"""Apply small, versioned schema updates without an additional dependency."""

from sqlalchemy import (
    Column,
    DateTime,
    Integer,
    MetaData,
    String,
    Table,
    inspect,
    select,
    text,
)
from sqlalchemy.engine import Connection, Engine

MIGRATION_VERSION = "0001_add_product_barcode_schema"
USER_NAME_MIGRATION_VERSION = "0002_add_user_name"
REMOVE_UNKNOWN_MIGRATION_VERSION = "0003_remove_unknown_category"
EXPIRATION_OVERRIDE_MIGRATION_VERSION = "0004_add_expiration_override_date"
CUSTOM_CATEGORIES_MIGRATION_VERSION = "0005_add_custom_categories"
PASSWORD_OPTIONAL_MIGRATION_VERSION = "0006_password_hash_nullable"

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
_categories = Table(
    "categories",
    _migration_metadata,
    Column("id", Integer, primary_key=True),
    Column("user_id", Integer, nullable=False),
    Column("name", String, nullable=False),
    Column("parent", String, nullable=False),
    Column("created_at", DateTime, nullable=False, server_default=text("CURRENT_TIMESTAMP")),
)


def _apply_product_barcode_migration(
    connection: Connection, applied_versions: set[str]
) -> None:
    """Add food_type and barcode columns to food_items and create products table."""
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


def _apply_user_name_migration(
    connection: Connection, applied_versions: set[str]
) -> None:
    """Add nullable name column to existing users table."""
    if USER_NAME_MIGRATION_VERSION in applied_versions:
        return

    inspector = inspect(connection)
    if not inspector.has_table("users"):
        return

    existing_columns = {
        column["name"] for column in inspector.get_columns("users")
    }
    if "name" not in existing_columns:
        connection.execute(text("ALTER TABLE users ADD COLUMN name VARCHAR"))

    connection.execute(
        _schema_migrations.insert().values(version=USER_NAME_MIGRATION_VERSION)
    )


def _apply_remove_unknown_category_migration(
    connection: Connection, applied_versions: set[str]
) -> None:
    """Move any existing 'unknown' food items to 'fridge'."""
    if REMOVE_UNKNOWN_MIGRATION_VERSION in applied_versions:
        return

    inspector = inspect(connection)
    if not inspector.has_table("food_items"):
        return

    existing_columns = {
        column["name"] for column in inspector.get_columns("food_items")
    }
    if "category" in existing_columns:
        connection.execute(
            text("UPDATE food_items SET category = 'fridge' WHERE LOWER(category) = 'unknown'")
        )

    connection.execute(
        _schema_migrations.insert().values(version=REMOVE_UNKNOWN_MIGRATION_VERSION)
    )


def _apply_expiration_override_migration(
    connection: Connection, applied_versions: set[str]
) -> None:
    """Add the nullable manual expiration override to existing food items."""
    if EXPIRATION_OVERRIDE_MIGRATION_VERSION in applied_versions:
        return

    inspector = inspect(connection)
    if not inspector.has_table("food_items"):
        return

    existing_columns = {
        column["name"] for column in inspector.get_columns("food_items")
    }
    if "expiration_override_date" not in existing_columns:
        connection.execute(
            text(
                "ALTER TABLE food_items "
                "ADD COLUMN expiration_override_date DATE"
            )
        )

    connection.execute(
        _schema_migrations.insert().values(
            version=EXPIRATION_OVERRIDE_MIGRATION_VERSION
        )
    )


def _apply_custom_categories_migration(
    connection: Connection, applied_versions: set[str]
) -> None:
    """Create the categories table and add nullable category_id to food_items."""
    if CUSTOM_CATEGORIES_MIGRATION_VERSION in applied_versions:
        return

    inspector = inspect(connection)
    if not inspector.has_table("food_items"):
        return

    _categories.create(connection, checkfirst=True)
    existing_columns = {
        column["name"] for column in inspector.get_columns("food_items")
    }
    if "category_id" not in existing_columns:
        connection.execute(
            text("ALTER TABLE food_items ADD COLUMN category_id INTEGER")
        )

    connection.execute(
        _schema_migrations.insert().values(version=CUSTOM_CATEGORIES_MIGRATION_VERSION)
    )


def _apply_password_optional_migration(
    connection: Connection, applied_versions: set[str]
) -> None:
    """Let users.password_hash be NULL, for Google-only accounts (US-1-T-15).

    Only PostgreSQL (the shared Supabase database) is altered. SQLite cannot drop NOT NULL
    without rebuilding the table, so an existing local SQLite database keeps it; new databases
    are created nullable from the model. The ALTER changes no rows.
    """
    if PASSWORD_OPTIONAL_MIGRATION_VERSION in applied_versions:
        return

    if connection.dialect.name == "postgresql" and inspect(connection).has_table("users"):
        connection.execute(text("ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL"))

    connection.execute(
        _schema_migrations.insert().values(version=PASSWORD_OPTIONAL_MIGRATION_VERSION)
    )


def run_migrations(engine: Engine) -> None:
    """Apply pending versioned schema updates once."""
    with engine.begin() as connection:
        _schema_migrations.create(connection, checkfirst=True)
        applied_versions = set(
            connection.execute(select(_schema_migrations.c.version)).scalars()
        )
        _apply_product_barcode_migration(connection, applied_versions)
        _apply_user_name_migration(connection, applied_versions)
        _apply_remove_unknown_category_migration(connection, applied_versions)
        _apply_expiration_override_migration(connection, applied_versions)
        _apply_custom_categories_migration(connection, applied_versions)
        _apply_password_optional_migration(connection, applied_versions)
