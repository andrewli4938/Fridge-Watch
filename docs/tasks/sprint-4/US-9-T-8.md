---
id: US-9-T-8
story: US-9
sprint: 4
assignee: Jennifer W.
estimate_hours: 2
---

# Fall back to USDA FoodData Central when Open Food Facts has no match

## Description
Serves US-9 (Scan multiple products), tracked by issue #121. Extends `GET /products/{barcode}` so that when Open Food Facts has no match, the backend checks USDA FoodData Central using `USDA_API_KEY` before returning `404`, and caches successful USDA matches in the `products` table. Out of scope: Open Food Facts lookup and batch item creation (US-9-T-1), scanner UI (US-9-T-3 through US-9-T-7), and custom categories (US-15-T-2).

## Specs
- `fetch_usda_product(barcode: str) -> dict[str, str | None] | None` in `backend/product_lookup.py`:
  - Reads `USDA_API_KEY` from the environment (`.env` / process env). If `USDA_API_KEY` is missing or blank, returns `None` without making an HTTP request.
  - Queries USDA FoodData Central (`https://api.nal.usda.gov/fdc/v1/foods/search`) with `api_key`, `query=barcode`, `dataType="Branded"`, and `pageSize=5`.
  - Finds a food entry whose `gtinUpc` matches `barcode` (comparing trimmed strings, or ignoring leading zeros when both non-empty) and extracts `description` (name) and `brandName` / `brandOwner` (brand), returning `{"name": <str>, "brand": <str | None>, "food_type": None}`.
  - If no matching entry exists or USDA returns an HTTP error (including `429` rate limit), network error, timeout, or invalid JSON, returns `None` instead of failing the scan.
- `GET /products/{barcode}` in `backend/main.py`:
  - Continues checking the `products` cache first, then `fetch_open_food_facts_product(barcode)`.
  - If Open Food Facts succeeds, caches and returns the result without calling `fetch_usda_product`.
  - If Open Food Facts raises `ProductLookupError`, continues returning `502` without calling `fetch_usda_product`.
  - If Open Food Facts returns `None`, calls `fetch_usda_product(barcode)`. If USDA returns product data, stores it in `products` and returns `200` `ProductResponse`. If USDA returns `None`, returns `404` `{"detail": "Product not found"}` and creates no `products` row.
- Configuration: `.env.example` documents `USDA_API_KEY=` for local and Render environment setup.
- Automated tests live in `backend/tests/test_product_lookup.py` with test names starting with `test_US_9_T_8` and no live network calls.

## Requirements
- Match `docs/api-contract.md` (`GET /products/{barcode}` and `products` table).
- Never hardcode `USDA_API_KEY` in source code; read it from the environment.
- Keep existing `US-9-T-1` product lookup, caching, and Open Food Facts behavior intact.
- Tests must mock external HTTP calls and not depend on live USDA or Open Food Facts services.
- No new runtime dependencies (use Python standard library `urllib` / `json` / `os`).
- Existing tests keep passing.

## Acceptance criteria
1. When Open Food Facts returns `None` and `fetch_usda_product` returns a product, `GET /products/{barcode}` returns `200` with `barcode`, `name`, and `food_type`, and caches the product in `products` so a second request uses the cache without another external lookup.
2. `fetch_usda_product` sends `USDA_API_KEY` to USDA FoodData Central, extracts product `name` and `brand` for a matching `gtinUpc`, and returns `None` without network calls when `USDA_API_KEY` is unset.
3. When Open Food Facts returns `None` and USDA has no matching `gtinUpc`, returns an HTTP error/`429`, or hits a network failure, `GET /products/{barcode}` returns `404` and inserts no row into `products`.
4. When Open Food Facts finds a product or raises `ProductLookupError`, `fetch_usda_product` is not called.
