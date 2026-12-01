import os
from datetime import date
import unittest

# Set in-memory SQLite before importing backend modules
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.auth import get_current_user_id
from backend.database import Base, get_db
from backend.main import app
from backend.models import Category, FoodItem, User

# SQLite in-memory engine shared across threads for testing
test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

# When backend/main.py asks for the database, use in-memory SQLite database instead of Postgres
def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


class TestPatchItemEndpoint(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        app.dependency_overrides[get_db] = override_get_db
        # These tests check patching, not auth: act as the seeded user 1.
        app.dependency_overrides[get_current_user_id] = lambda: 1
        cls.client = TestClient(app)  # Fake browser

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.clear()

    def setUp(self):  # Runs before every individual test
        Base.metadata.create_all(bind=test_engine)
        self.db = TestingSessionLocal()
        # Seed test user (id=1) and another user (id=2)
        if not self.db.query(User).filter(User.id == 1).first():
            self.db.add(User(id=1, email="test@test.com", password_hash="hash1"))
        if not self.db.query(User).filter(User.id == 2).first():
            self.db.add(User(id=2, email="other@test.com", password_hash="hash2"))
        self.db.commit()

    def tearDown(self):  # Runs after every individual test
        self.db.close()
        Base.metadata.drop_all(bind=test_engine)

    def test_US_8_T_2_AC1_patch_opened_date_updates_and_recalculates(self):
        """AC1: PATCH /items/{id} updates opened_date, recalculates effective date/status, returns 200."""
        # Put test data in database
        item = FoodItem(
            user_id=1,
            name="Greek Yogurt",
            category="fridge",
            printed_expiration_date=date(2026, 11, 30),
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)

        # Send HTTP request using client.patch()
        response = self.client.patch(
            f"/items/{item.id}",
            json={"opened_date": "2026-11-14"},
        )

        # Check that status code and return values are correct
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["id"], item.id)
        self.assertEqual(data["opened_date"], "2026-11-14")
        self.assertIsNotNone(data["effective_expiration_date"])
        self.assertIn(data["status"], ["fresh", "expiring_soon", "expired"])

    def test_US_8_T_2_AC2_patch_opened_date_and_shelf_life_days(self):
        """AC2: PATCH /items/{id} with opened_date and shelf_life_days updates both fields."""
        # Put test data in database
        item = FoodItem(
            user_id=1,
            name="Leftover Chili",
            category="fridge",
            printed_expiration_date=None,
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)

        # Send HTTP request using client.patch()
        response = self.client.patch(
            f"/items/{item.id}",
            json={"opened_date": "2026-11-14", "shelf_life_days": 3},
        )

        # Check that status code and return values are correct
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["opened_date"], "2026-11-14")
        self.assertEqual(data["shelf_life_days"], 3)
        self.assertEqual(data["effective_expiration_date"], "2026-11-17")

    def test_US_8_T_2_AC3_patch_nonexistent_item_returns_404(self):
        """AC3: PATCH /items/{id} for non-existent item returns 404 Not Found."""
        response = self.client.patch(
            "/items/99999",
            json={"opened_date": "2026-11-14"},
        )
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "Item not found")

    def test_US_8_T_2_AC4_patch_other_user_item_returns_404(self):
        """AC4: PATCH /items/{id} for item owned by another user returns 404 Not Found."""
        item = FoodItem(
            user_id=2,  # Owned by other user
            name="Private Food",
            category="fridge",
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)

        # setUpClass acts as user 1
        response = self.client.patch(
            f"/items/{item.id}",
            json={"opened_date": "2026-11-14"},
        )
        self.assertEqual(response.status_code, 404)

    def test_US_8_T_2_AC5_patch_invalid_payload_returns_422(self):
        """AC5: Missing opened_date or invalid date format returns 422 Unprocessable Entity."""
        item = FoodItem(
            user_id=1,
            name="Milk",
            category="fridge",
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)

        # Missing opened_date
        response = self.client.patch(f"/items/{item.id}", json={})
        self.assertEqual(response.status_code, 422)

        # Invalid date string
        response = self.client.patch(
            f"/items/{item.id}",
            json={"opened_date": "invalid-date-string"},
        )
        self.assertEqual(response.status_code, 422)

    def test_US_4_T_1_AC2_patch_saves_editable_fields_and_preserves_omitted_fields(self):
        custom_category = Category(user_id=1, name="Meal prep", parent="freezer")
        self.db.add(custom_category)
        self.db.commit()
        self.db.refresh(custom_category)
        item = FoodItem(
            user_id=1,
            name="Soup",
            category="fridge",
            food_type="leftovers",
            barcode="012345",
            printed_expiration_date=date(2026, 12, 10),
            opened_date=date(2026, 12, 1),
            shelf_life_days=4,
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)

        response = self.client.patch(
            f"/items/{item.id}",
            json={
                "name": "Frozen soup",
                "food_type": "other",
                "category": "freezer",
                "category_id": custom_category.id,
                "printed_expiration_date": "2027-01-10",
                "shelf_life_days": 7,
            },
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["name"], "Frozen soup")
        self.assertEqual(data["food_type"], "other")
        self.assertEqual(data["category"], "freezer")
        self.assertEqual(data["category_id"], custom_category.id)
        self.assertEqual(data["printed_expiration_date"], "2027-01-10")
        self.assertEqual(data["shelf_life_days"], 7)
        self.assertEqual(data["opened_date"], "2026-12-01")
        self.assertEqual(item.barcode, "012345")
        self.assertIn("expiration_override_date", data)

        missing = self.client.patch("/items/99999", json={"name": "Missing"})
        self.assertEqual(missing.status_code, 404)

        private_item = FoodItem(user_id=2, name="Private", category="fridge")
        self.db.add(private_item)
        self.db.commit()
        self.db.refresh(private_item)
        private = self.client.patch(
            f"/items/{private_item.id}", json={"name": "Not allowed"}
        )
        self.assertEqual(private.status_code, 404)

    def test_US_4_T_1_AC3_override_wins_and_null_restores_calculated_date(self):
        item = FoodItem(
            user_id=1,
            name="Milk",
            category="fridge",
            food_type="dairy",
            printed_expiration_date=date(2026, 12, 10),
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)

        overridden = self.client.patch(
            f"/items/{item.id}",
            json={"expiration_override_date": "2026-01-01"},
        )
        self.assertEqual(overridden.status_code, 200)
        self.assertEqual(overridden.json()["expiration_override_date"], "2026-01-01")
        self.assertEqual(overridden.json()["effective_expiration_date"], "2026-01-01")
        self.assertEqual(overridden.json()["status"], "expired")

        cleared = self.client.patch(
            f"/items/{item.id}",
            json={"expiration_override_date": None},
        )
        self.assertEqual(cleared.status_code, 200)
        self.assertIsNone(cleared.json()["expiration_override_date"])
        self.assertEqual(cleared.json()["effective_expiration_date"], "2026-12-10")


if __name__ == "__main__":
    unittest.main()
