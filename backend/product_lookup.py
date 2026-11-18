"""Open Food Facts product lookup using the Python standard library."""

import json
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

OPEN_FOOD_FACTS_URL = "https://world.openfoodfacts.org/api/v3/product"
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
