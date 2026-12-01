from datetime import date, datetime, timedelta
from typing import Any

# Default shelf-life in days based on USDA FoodKeeper guidelines.
# Keyed by the 9 food types defined in docs/api-contract.md.
DEFAULT_SHELF_LIFE: dict[str, dict[str, int]] = {
    "dairy": {
        "fridge_days": 7,
        "freezer_days": 30,
        "after_opening_days": 7,
    },
    "eggs": {
        "fridge_days": 21,
        "freezer_days": 365,
        "after_opening_days": 21,
    },
    "meat": {
        "fridge_days": 3,
        "freezer_days": 120,
        "after_opening_days": 3,
    },
    "seafood": {
        "fridge_days": 2,
        "freezer_days": 90,
        "after_opening_days": 2,
    },
    "produce": {
        "fridge_days": 5,
        "freezer_days": 240,
        "after_opening_days": 5,
    },
    "leftovers": {
        "fridge_days": 4,
        "freezer_days": 90,
        "after_opening_days": 4,
    },
    "bread": {
        "fridge_days": 7,
        "freezer_days": 90,
        "after_opening_days": 7,
    },
    "drinks": {
        "fridge_days": 7,
        "freezer_days": 60,
        "after_opening_days": 7,
    },
    "other": {
        "fridge_days": 14,
        "freezer_days": 90,
        "after_opening_days": 7,
    },
}


def calculate_effective_expiration_date(
    item: Any = None,
    *,
    expiration_override_date: date | None = None,
    category: str | None = None,
    food_type: str | None = None,
    printed_expiration_date: date | None = None,
    opened_date: date | None = None,
    shelf_life_days: int | None = None,
    created_at: date | datetime | None = None,
    today: date | None = None,
) -> date | None:
    """Calculate the effective expiration date following the Sprint 3 priority rules."""
    # Extract attributes if an item object (e.g. SQLAlchemy model) is passed
    if item is not None:
        expiration_override_date = getattr(
            item, "expiration_override_date", expiration_override_date
        )
        category = getattr(item, "category", category)
        food_type = getattr(item, "food_type", food_type)
        printed_expiration_date = getattr(item, "printed_expiration_date", printed_expiration_date)
        opened_date = getattr(item, "opened_date", opened_date)
        shelf_life_days = getattr(item, "shelf_life_days", shelf_life_days)
        created_at = getattr(item, "created_at", created_at)

    if expiration_override_date is not None:
        return expiration_override_date

    current_date = today or date.today()
    category_str = (category or "fridge").lower().strip()
    food_type_str = food_type.lower().strip() if food_type else None

    # Determine the date the item entered inventory
    if isinstance(created_at, datetime):
        added_date = created_at.date()
    elif isinstance(created_at, date):
        added_date = created_at
    else:
        added_date = current_date

    # Rule 1: Freezer items ignore printed/opened dates and use freezer default shelf life
    if category_str == "freezer" and food_type_str in DEFAULT_SHELF_LIFE:
        freezer_days = DEFAULT_SHELF_LIFE[food_type_str]["freezer_days"]
        return added_date + timedelta(days=freezer_days)

    # Rule 2: For Fridge items, take the earliest of known dates
    opened_expiration: date | None = None
    if opened_date is not None:
        days_after_opening = (
            shelf_life_days
            if shelf_life_days is not None
            else (
                DEFAULT_SHELF_LIFE[food_type_str]["after_opening_days"]
                if food_type_str in DEFAULT_SHELF_LIFE
                else None
            )
        )
        if days_after_opening is not None:
            opened_expiration = opened_date + timedelta(days=days_after_opening)

    if printed_expiration_date is not None and opened_expiration is not None:
        return min(printed_expiration_date, opened_expiration)
    if printed_expiration_date is not None:
        return printed_expiration_date
    if opened_expiration is not None:
        return opened_expiration

    # Rule 3: Food type fridge default shelf life from added date
    if food_type_str in DEFAULT_SHELF_LIFE:
        fridge_days = DEFAULT_SHELF_LIFE[food_type_str]["fridge_days"]
        return added_date + timedelta(days=fridge_days)

    # Rule 4: No date could be determined
    return None


def calculate_status(
    item: Any = None,
    *,
    effective_expiration_date: date | None = None,
    today: date | None = None,
) -> str:
    """Determine expiration status ('fresh' | 'expiring_soon' | 'expired' | 'unknown')."""
    current_date = today or date.today()

    if effective_expiration_date is None and item is not None:
        effective_expiration_date = getattr(item, "effective_expiration_date", None)
        if effective_expiration_date is None:
            effective_expiration_date = calculate_effective_expiration_date(item, today=current_date)

    if effective_expiration_date is None:
        return "unknown"

    if effective_expiration_date < current_date:
        return "expired"
    if effective_expiration_date <= current_date + timedelta(days=2):
        return "expiring_soon"
    return "fresh"
