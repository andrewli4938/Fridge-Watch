# FridgeWatch — Project Context

## What Is FridgeWatch?
FridgeWatch is a web application that helps users track food in their refrigerator, monitor expiration dates, and reduce food waste. Users can add food items, see which items are fresh, expiring soon, or expired, and manage their inventory.

## Team
- **Course**: CSE 115A — Intro to Software Engineering (UCSC)
- **Team Name**: Rush Hour
- **Members**: Rin Kaur, Andrew Li, Donovan Thomas, Jennifer Wolfe, Israel Tellez
- **Release Date**: December 1, 2026
- **Methodology**: Scrum — four two-week sprints

## Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | React + TypeScript | Vite for dev server and bundling |
| Backend | FastAPI (Python) | REST API |
| Database | PostgreSQL | Relational storage for users and food items |
| Auth | JWT tokens | Login returns a token; subsequent requests include it in Authorization header |

## Repository Structure

```text
Fridge-Watch/
├── backend/                  # FastAPI application
│   ├── main.py               # App entry point, route registration
│   ├── models.py             # SQLAlchemy / Pydantic models
│   ├── database.py           # Database connection and session
│   ├── auth.py               # Registration, login, JWT utilities
│   ├── expiration.py         # Expiration status calculation (pure function)
│   ├── routers/
│   │   ├── items.py          # /items endpoints
│   │   └── auth.py           # /auth endpoints
│   ├── tests/
│   │   ├── test_items.py     # Tests for item endpoints
│   │   ├── test_auth.py      # Tests for auth endpoints
│   │   └── test_expiration.py # Tests for expiration logic
│   └── requirements.txt
├── frontend/                 # React + TypeScript application
│   ├── src/
│   │   ├── pages/
│   │   │   ├── InventoryList.tsx   # Main inventory view (Rin)
│   │   │   ├── Login.tsx           # Login/register page
│   │   │   └── AddItem.tsx         # Add food item form
│   │   ├── components/
│   │   │   ├── Banner.tsx          # Dashboard summary banner (Jennifer)
│   │   │   └── DeleteButton.tsx    # Delete item control (Jennifer)
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── tsconfig.json
├── agent-files/              # Agent guidelines (committed to repo)
│   ├── CONSTITUTION.md
│   ├── CONTRACT.md           # API contract — source of truth
│   ├── DEFINITION_OF_DONE.md
│   └── rules/
├── .specify/                 # Speckit configuration
│   ├── memory/
│   │   ├── constitution.md
│   │   └── context.md        # This file
│   └── specs/                # Feature specifications
├── docs/                     # Sprint plans, release plan PDFs
└── README.md
```

## API Contract (Summary)

Full contract lives in `agent-files/CONTRACT.md`.

### Data Model — Food Item
```json
{
  "id": 1,
  "name": "Leftover pasta",
  "printed_expiration_date": null,
  "opened_date": "2026-10-24",
  "shelf_life_days": 5,
  "effective_expiration_date": "2026-10-29",
  "status": "expiring_soon"
}
```

Status values: `"fresh"` | `"expiring_soon"` | `"expired"` | `"unknown"`

### Endpoints
| Method | Path | Purpose |
|---|---|---|
| GET | /items | List all items for the current user |
| POST | /items | Add a new food item |
| DELETE | /items/{id} | Remove a food item |
| POST | /auth/register | Create a new account |
| POST | /auth/login | Log in, returns JWT token |

### Database Tables
- **users**: id, email, password_hash
- **food_items**: id, user_id, name, printed_expiration_date, opened_date, shelf_life_days, created_at

## Current Sprint Focus (Sprint 1 work, executing in Sprint 2)

**Goal**: MVP — "We can log in, add an item, see it with the right label, and delete it."

**Auth Strategy**: Until login is fully working, backend uses `get_current_user_id()` returning `1`. Person 2 swaps in real JWT auth later.

**Status Calculation**: Person 2 writes `expiration.py` as a standalone module. Until it's ready, GET /items returns `"status": "unknown"`.
