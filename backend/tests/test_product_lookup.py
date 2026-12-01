import json
from collections.abc import Iterator
from unittest.mock import MagicMock, patch
from urllib.error import HTTPError

import pytest
from fastapi.testclient import TestClient

from backend.auth import get_current_user_id
from backend.main import SessionLocal, app
from backend.models import Product
from backend.product_lookup import (
    USER_AGENT,
    ProductLookupError,
    fetch_open_food_facts_product,
)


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


def test_US_9_T_8_AC1_falls_back_to_usda_and_caches_result() -> None:
    barcode = "test-usda-cache-001"
    _remove_cached_product(barcode)
    usda_product = {
        "name": "Organic Whole Milk",
        "brand": "Horizon",
        "food_type": None,
    }

    with (
        patch("backend.main.fetch_open_food_facts_product", return_value=None) as off_lookup,
        patch("backend.main.fetch_usda_product", return_value=usda_product) as usda_lookup,
    ):
        with TestClient(app) as client:
            first_response = client.get(f"/products/{barcode}")
            second_response = client.get(f"/products/{barcode}")

    expected = {
        "barcode": barcode,
        "name": "Horizon Organic Whole Milk",
        "food_type": None,
    }
    assert first_response.status_code == 200
    assert first_response.json() == expected
    assert second_response.status_code == 200
    assert second_response.json() == expected
    off_lookup.assert_called_once_with(barcode)
    usda_lookup.assert_called_once_with(barcode)


def test_US_9_T_8_AC2_fetch_usda_product_parses_matching_gtin_and_requires_api_key(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from backend.product_lookup import fetch_usda_product

    monkeypatch.delenv("USDA_API_KEY", raising=False)
    with patch("backend.product_lookup.urlopen") as urlopen_mock:
        assert fetch_usda_product("012345678905") is None
    urlopen_mock.assert_not_called()

    monkeypatch.setenv("USDA_API_KEY", "test-usda-key")
    response = MagicMock()
    response.read.return_value = json.dumps(
        {
            "foods": [
                {
                    "gtinUpc": "999999999999",
                    "description": "Wrong Item",
                    "brandName": "Other",
                },
                {
                    "gtinUpc": "0012345678905",
                    "description": "Cheddar Cheese",
                    "brandOwner": "Tillamook",
                },
            ]
        }
    ).encode("utf-8")
    response.__enter__.return_value = response

    with patch("backend.product_lookup.urlopen", return_value=response) as request_usda:
        product_data = fetch_usda_product("012345678905")

    request = request_usda.call_args.args[0]
    assert "api_key=test-usda-key" in request.full_url
    assert "query=012345678905" in request.full_url
    assert product_data == {
        "name": "Cheddar Cheese",
        "brand": "Tillamook",
        "food_type": None,
    }


def test_US_9_T_8_AC3_usda_miss_or_rate_limit_returns_404_without_cache(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from backend.product_lookup import fetch_usda_product

    monkeypatch.setenv("USDA_API_KEY", "test-usda-key")
    rate_limited = HTTPError(
        url="https://api.nal.usda.gov/fdc/v1/foods/search",
        code=429,
        msg="Too Many Requests",
        hdrs=None,
        fp=None,
    )
    with patch("backend.product_lookup.urlopen", side_effect=rate_limited):
        assert fetch_usda_product("012345678905") is None

    barcode = "test-usda-missing-001"
    _remove_cached_product(barcode)
    with (
        patch("backend.main.fetch_open_food_facts_product", return_value=None),
        patch("backend.main.fetch_usda_product", return_value=None),
    ):
        with TestClient(app) as client:
            response = client.get(f"/products/{barcode}")

    db = SessionLocal()
    cached_product = db.query(Product).filter(Product.barcode == barcode).first()
    db.close()

    assert response.status_code == 404
    assert cached_product is None


def test_US_9_T_8_AC4_open_food_facts_hit_or_error_skips_usda() -> None:
    barcode = "test-off-skips-usda-001"
    _remove_cached_product(barcode)
    off_product = {"name": "Oat Milk", "brand": "Oatly", "food_type": None}

    with (
        patch("backend.main.fetch_open_food_facts_product", return_value=off_product),
        patch("backend.main.fetch_usda_product") as usda_lookup,
    ):
        with TestClient(app) as client:
            ok_response = client.get(f"/products/{barcode}")

    assert ok_response.status_code == 200
    usda_lookup.assert_not_called()

    _remove_cached_product("test-off-error-001")
    with (
        patch(
            "backend.main.fetch_open_food_facts_product",
            side_effect=ProductLookupError("down"),
        ),
        patch("backend.main.fetch_usda_product") as usda_lookup,
    ):
        with TestClient(app) as client:
            err_response = client.get("/products/test-off-error-001")

    assert err_response.status_code == 502
    usda_lookup.assert_not_called()
