"""Product barcode lookups via Open Food Facts and USDA FoodData Central."""

import json
import os
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

OPEN_FOOD_FACTS_URL = "https://world.openfoodfacts.org/api/v3/product"
USDA_SEARCH_URL = "https://api.nal.usda.gov/fdc/v1/foods/search"
USER_AGENT = "FridgeWatch/1.0 (https://github.com/andrewli4938/Fridge-Watch)"


class ProductLookupError(Exception):
    """Raised when Open Food Facts cannot provide a usable response."""


def fetch_open_food_facts_product(barcode: str) -> dict[str, str | None] | None:
    """Return a product name and brand, or None when the barcode is unknown."""
    encoded_barcode = quote(barcode, safe="")
    query = urlencode({"fields": "product_name,brands"})
    request = Request(
        f"{OPEN_FOOD_FACTS_URL}/{encoded_barcode}.json?{query}",
        headers={"User-Agent": USER_AGENT},
    )

    try:
        with urlopen(request, timeout=5) as response:
            payload: Any = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        if error.code == 404:
            return None
        raise ProductLookupError("Open Food Facts request failed") from error
    except (URLError, TimeoutError, json.JSONDecodeError, UnicodeDecodeError) as error:
        raise ProductLookupError("Open Food Facts request failed") from error

    if not isinstance(payload, dict):
        raise ProductLookupError("Open Food Facts returned an invalid response")
    if payload.get("status") == "failure":
        return None

    product = payload.get("product")
    if not isinstance(product, dict):
        return None

    product_name = product.get("product_name")
    brand = product.get("brands")
    name = product_name.strip() if isinstance(product_name, str) else ""
    brand_name = brand.strip() if isinstance(brand, str) else ""
    if not name and not brand_name:
        return None

    return {
        "name": name or brand_name,
        "brand": brand_name or None,
        "food_type": None,
    }


def _barcodes_match(candidate: Any, target: str) -> bool:
    """Compare barcode strings while tolerating leading-zero padding differences."""
    if not isinstance(candidate, str):
        return False
    left = candidate.strip()
    right = target.strip()
    if not left or not right:
        return False
    if left == right:
        return True
    return bool(left.lstrip("0")) and left.lstrip("0") == right.lstrip("0")


def fetch_usda_product(barcode: str) -> dict[str, str | None] | None:
    """Return a USDA FoodData Central match for a barcode, or None on miss/error."""
    api_key = os.getenv("USDA_API_KEY", "").strip()
    if not api_key:
        return None

    query = urlencode(
        {
            "api_key": api_key,
            "query": barcode,
            "dataType": "Branded",
            "pageSize": 5,
        }
    )
    request = Request(
        f"{USDA_SEARCH_URL}?{query}",
        headers={"User-Agent": USER_AGENT},
    )

    try:
        with urlopen(request, timeout=5) as response:
            payload: Any = json.loads(response.read().decode("utf-8"))
    except (HTTPError, URLError, TimeoutError, json.JSONDecodeError, UnicodeDecodeError):
        # A USDA miss, rate limit (429), or outage falls back to 404 so scanning stays blank.
        return None

    if not isinstance(payload, dict):
        return None

    foods = payload.get("foods")
    if not isinstance(foods, list):
        return None

    for food in foods:
        if not isinstance(food, dict) or not _barcodes_match(food.get("gtinUpc"), barcode):
            continue
        description = food.get("description")
        brand = food.get("brandName") or food.get("brandOwner")
        name = description.strip() if isinstance(description, str) else ""
        brand_name = brand.strip() if isinstance(brand, str) else ""
        if not name and not brand_name:
            continue
        return {
            "name": name or brand_name,
            "brand": brand_name or None,
            "food_type": None,
        }

    return None
