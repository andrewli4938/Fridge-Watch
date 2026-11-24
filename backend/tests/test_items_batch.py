from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from backend.auth import get_current_user_id
from backend.main import SessionLocal, app
from backend.models import FoodItem


@pytest.fixture(autouse=True)
def signed_in_as_user_1() -> Iterator[None]:
    # These tests check batching, not auth; the token check is tested in test_auth_guard.py.
    app.dependency_overrides[get_current_user_id] = lambda: 1
    yield
    app.dependency_overrides.pop(get_current_user_id, None)


def test_US_9_T_1_batch_creates_separate_items_for_each_quantity() -> None:
    db = SessionLocal()
    db.query(FoodItem).delete()
    db.commit()
    db.close()

    with TestClient(app) as client:
        response = client.post(
            "/items/batch",
            json=[
                {"name": "Milk"},
                {
                    "name": "Yogurt",
                    "food_type": "dairy",
                    "barcode": "123",
                    "quantity": 3,
                },
            ],
        )

    assert response.status_code == 201
    created_items = response.json()
    assert len(created_items) == 4
    assert [item["name"] for item in created_items].count("Milk") == 1
    assert [item["name"] for item in created_items].count("Yogurt") == 3
    assert len({item["id"] for item in created_items}) == 4
    assert all("quantity" not in item for item in created_items)
    assert all("food_type" in item and "barcode" in item for item in created_items)
