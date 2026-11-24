import json
from collections.abc import Iterator
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from backend.auth import get_current_user_id
from backend.main import SessionLocal, app
from backend.models import Product
from backend.product_lookup import USER_AGENT, fetch_open_food_facts_product


@pytest.fixture(autouse=True)
def signed_in_as_user_1() -> Iterator[None]:
    # These tests check product lookup, not auth; the token check is tested in test_auth_guard.py.
    app.dependency_overrides[get_current_user_id] = lambda: 1
    yield
    app.dependency_overrides.pop(get_current_user_id, None)


def _remove_cached_product(barcode: str) -> None:
    db = SessionLocal()
    db.query(Product).filter(Product.barcode == barcode).delete()
    db.commit()
    db.close()


def test_US_9_T_1_returns_and_caches_open_food_facts_product() -> None:
    barcode = "test-product-cache-001"
    _remove_cached_product(barcode)
    product_data = {
        "name": "Greek Yogurt",
        "brand": "Acme",
        "food_type": None,
    }

    with patch(
        "backend.main.fetch_open_food_facts_product",
        return_value=product_data,
    ) as lookup:
        with TestClient(app) as client:
            first_response = client.get(f"/products/{barcode}")
            second_response = client.get(f"/products/{barcode}")

    expected = {
        "barcode": barcode,
        "name": "Acme Greek Yogurt",
        "food_type": None,
    }
    assert first_response.status_code == 200
    assert first_response.json() == expected
    assert second_response.status_code == 200
    assert second_response.json() == expected
    lookup.assert_called_once_with(barcode)


def test_US_9_T_1_reads_name_and_brand_from_open_food_facts_response() -> None:
    response = MagicMock()
    response.read.return_value = json.dumps(
        {
            "status": "success",
            "product": {"product_name": "Greek Yogurt", "brands": "Acme"},
        }
    ).encode("utf-8")
    response.__enter__.return_value = response

    with patch("backend.product_lookup.urlopen", return_value=response) as request_product:
        product_data = fetch_open_food_facts_product("12345")

    request = request_product.call_args.args[0]
    assert product_data == {
        "name": "Greek Yogurt",
        "brand": "Acme",
        "food_type": None,
    }
    assert "/api/v3/product/12345.json" in request.full_url
    assert request.get_header("User-agent") == USER_AGENT


def test_US_9_T_1_unknown_product_returns_404_without_cache_entry() -> None:
    barcode = "test-product-missing-001"
    _remove_cached_product(barcode)

    with patch("backend.main.fetch_open_food_facts_product", return_value=None):
        with TestClient(app) as client:
            response = client.get(f"/products/{barcode}")

    db = SessionLocal()
    cached_product = db.query(Product).filter(Product.barcode == barcode).first()
    db.close()

    assert response.status_code == 404
    assert cached_product is None
