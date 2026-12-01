from datetime import date, datetime, timedelta
import unittest

from backend.expiration import (
    DEFAULT_SHELF_LIFE,
    calculate_effective_expiration_date,
    calculate_status,
)


class MockFoodItem:
    """Helper mock object mimicking the SQLAlchemy FoodItem model."""

    def __init__(
        self,
        category: str = "fridge",
        food_type: str | None = None,
        printed_expiration_date: date | None = None,
        opened_date: date | None = None,
        shelf_life_days: int | None = None,
        created_at: date | datetime | None = None,
    ):
        self.category = category
        self.food_type = food_type
        self.printed_expiration_date = printed_expiration_date
        self.opened_date = opened_date
        self.shelf_life_days = shelf_life_days
        self.created_at = created_at or date(2026, 11, 1)


class TestExpirationCalculation(unittest.TestCase):
    def test_US_4_T_1_AC3_manual_override_has_highest_priority(self):
        item = MockFoodItem(
            category="freezer",
            food_type="meat",
            printed_expiration_date=date(2026, 12, 1),
            opened_date=date(2026, 11, 1),
            shelf_life_days=2,
            created_at=date(2026, 10, 1),
        )
        item.expiration_override_date = date(2027, 1, 5)

        self.assertEqual(calculate_effective_expiration_date(item), date(2027, 1, 5))

    def test_US_8_T_1_AC1_freezer_item_uses_food_type_default(self):
        """AC1: Freezer item uses food_type freezer default from added date, ignoring printed/opened dates."""
        item = MockFoodItem(
            category="freezer",
            food_type="meat",
            printed_expiration_date=date(2026, 11, 5),
            opened_date=date(2026, 11, 2),
            created_at=date(2026, 11, 1),
        )
        freezer_days = DEFAULT_SHELF_LIFE["meat"]["freezer_days"]
        result = calculate_effective_expiration_date(item)
        self.assertEqual(result, date(2026, 11, 1) + timedelta(days=freezer_days))

    def test_US_8_T_1_AC2_fridge_earliest_date_printed_earlier(self):
        """AC2: Fridge/unknown item returns printed date when it is earlier than opened expiration."""
        item = MockFoodItem(
            category="fridge",
            food_type="dairy",
            printed_expiration_date=date(2026, 11, 10),
            opened_date=date(2026, 11, 5),
            shelf_life_days=10,  # opened expiration = 2026-11-15
        )
        result = calculate_effective_expiration_date(item)
        self.assertEqual(result, date(2026, 11, 10))

    def test_US_8_T_1_AC3_fridge_earliest_date_opened_earlier(self):
        """AC3: Fridge/unknown item returns opened date calculation when earlier than printed date."""
        item = MockFoodItem(
            category="fridge",
            food_type="dairy",
            printed_expiration_date=date(2026, 11, 20),
            opened_date=date(2026, 11, 5),
            shelf_life_days=5,  # opened expiration = 2026-11-10
        )
        result = calculate_effective_expiration_date(item)
        self.assertEqual(result, date(2026, 11, 10))

        # Sub-case: when printed_expiration_date is None
        item_no_printed = MockFoodItem(
            category="fridge",
            food_type="dairy",
            printed_expiration_date=None,
            opened_date=date(2026, 11, 5),
            shelf_life_days=3,
        )
        self.assertEqual(calculate_effective_expiration_date(item_no_printed), date(2026, 11, 8))

        # Sub-case: when shelf_life_days is None (uses food_type after_opening_days)
        item_default_after_opening = MockFoodItem(
            category="fridge",
            food_type="leftovers",
            printed_expiration_date=None,
            opened_date=date(2026, 11, 5),
            shelf_life_days=None,
        )
        after_opening = DEFAULT_SHELF_LIFE["leftovers"]["after_opening_days"]
        self.assertEqual(
            calculate_effective_expiration_date(item_default_after_opening),
            date(2026, 11, 5) + timedelta(days=after_opening),
        )

    def test_US_8_T_1_AC4_fridge_food_type_default_when_no_printed_or_opened_date(self):
        """AC4: Fridge/unknown item with no dates uses food_type fridge default from added date."""
        item = MockFoodItem(
            category="fridge",
            food_type="dairy",
            printed_expiration_date=None,
            opened_date=None,
            created_at=date(2026, 11, 1),
        )
        fridge_days = DEFAULT_SHELF_LIFE["dairy"]["fridge_days"]
        result = calculate_effective_expiration_date(item)
        self.assertEqual(result, date(2026, 11, 1) + timedelta(days=fridge_days))

    def test_US_8_T_1_AC5_no_date_fallback(self):
        """AC5: Item with no dates and no recognized food type returns None and status 'unknown'."""
        item = MockFoodItem(
            category="fridge",
            food_type=None,
            printed_expiration_date=None,
            opened_date=None,
        )
        self.assertIsNone(calculate_effective_expiration_date(item))
        self.assertEqual(calculate_status(item), "unknown")

        # Sub-case: unrecognized food type string
        item_invalid_type = MockFoodItem(
            category="fridge",
            food_type="alien_food",
            printed_expiration_date=None,
            opened_date=None,
        )
        self.assertIsNone(calculate_effective_expiration_date(item_invalid_type))
        self.assertEqual(calculate_status(item_invalid_type), "unknown")

    def test_US_8_T_1_AC6_calculate_status_thresholds(self):
        """AC6: calculate_status returns expired, expiring_soon (within 2 days), fresh (>2 days), unknown."""
        fixed_today = date(2026, 11, 14)

        # Expired: date < today
        self.assertEqual(
            calculate_status(effective_expiration_date=date(2026, 11, 13), today=fixed_today),
            "expired",
        )

        # Expiring soon: today <= date <= today + 2 days
        self.assertEqual(
            calculate_status(effective_expiration_date=date(2026, 11, 14), today=fixed_today),
            "expiring_soon",
        )
        self.assertEqual(
            calculate_status(effective_expiration_date=date(2026, 11, 15), today=fixed_today),
            "expiring_soon",
        )
        self.assertEqual(
            calculate_status(effective_expiration_date=date(2026, 11, 16), today=fixed_today),
            "expiring_soon",
        )

        # Fresh: date > today + 2 days
        self.assertEqual(
            calculate_status(effective_expiration_date=date(2026, 11, 17), today=fixed_today),
            "fresh",
        )

        # None effective date -> unknown
        self.assertEqual(
            calculate_status(effective_expiration_date=None, today=fixed_today),
            "unknown",
        )

    def test_US_8_T_1_AC7_default_shelf_life_dictionary_completeness(self):
        """AC7: DEFAULT_SHELF_LIFE contains all 9 allowed food types with positive integer days."""
        expected_types = [
            "dairy",
            "eggs",
            "meat",
            "seafood",
            "produce",
            "leftovers",
            "bread",
            "drinks",
            "other",
        ]
        for food_type in expected_types:
            self.assertIn(food_type, DEFAULT_SHELF_LIFE)
            entry = DEFAULT_SHELF_LIFE[food_type]
            self.assertIn("fridge_days", entry)
            self.assertIn("freezer_days", entry)
            self.assertIn("after_opening_days", entry)
            self.assertGreater(entry["fridge_days"], 0)
            self.assertGreater(entry["freezer_days"], 0)
            self.assertGreater(entry["after_opening_days"], 0)

    def test_US_8_T_1_edge_cases(self):
        """Edge-case tests: case-insensitive category, keyword arguments, and datetime created_at."""
        # Case-insensitive category 'FREEZER'
        result = calculate_effective_expiration_date(
            category="FREEZER",
            food_type="meat",
            created_at=datetime(2026, 11, 1, 12, 0, 0),
        )
        freezer_days = DEFAULT_SHELF_LIFE["meat"]["freezer_days"]
        self.assertEqual(result, date(2026, 11, 1) + timedelta(days=freezer_days))

        # Keyword argument call without item object
        status = calculate_status(
            effective_expiration_date=date(2026, 11, 10),
            today=date(2026, 11, 1),
        )
        self.assertEqual(status, "fresh")

    def test_US_15_T_1_AC3_fridge_and_omitted_category_rules_and_unknown_status(self):
        """US-15-T-1 AC3: Omitted category uses fridge rules and null effective date stays 'unknown' status."""
        omitted_date = calculate_effective_expiration_date(
            category=None,
            food_type="dairy",
            created_at=date(2026, 11, 1),
        )
        self.assertEqual(
            omitted_date,
            date(2026, 11, 1) + timedelta(days=DEFAULT_SHELF_LIFE["dairy"]["fridge_days"]),
        )
        self.assertEqual(
            calculate_status(effective_expiration_date=None, today=date(2026, 11, 1)),
            "unknown",
        )


if __name__ == "__main__":
    unittest.main()
