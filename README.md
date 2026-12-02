# FridgeWatch

FridgeWatch tracks the food in your fridge and freezer and warns you before it expires, so less
of it gets thrown away. Add food by hand or by scanning barcodes, and FridgeWatch works out an
expiration date for each item and sorts your fridge into fresh, expiring soon and expired.

**Live app:** [fridgewatch.vercel.app](https://fridgewatch.vercel.app) (works on phones too; on
iPhone Safari you can add it to your Home Screen).

> The free backend sleeps after 15 minutes without use, so the first request after a break can
> take about 50 seconds.

Built by team **Rush Hour** for **CSE 115A: Introduction to Software Engineering**
(UC Santa Cruz), Fall 2026.

## Course deliverables (for graders)

| What | Where |
|---|---|
| Final submission documents | [docs/](docs/) |
| Release plan and sprint plans | [docs/planning/](docs/planning/) |
| Graded task files | [docs/tasks/](docs/tasks/), one folder per sprint (`sprint-2/` to `sprint-4/`) |
| Each task's git history | Branch `task/<task ID>`. Tag `<task ID>-base` marks the task file committed alone, before any code; tag `<task ID>-done` marks the merge. |
| Tests for each acceptance criterion | Named after the task ID: `test_US_N_T_M_*` in `backend/tests/`, `US-N-T-M …` in frontend `*.test.tsx` files |
| Feature specs (GitHub Spec Kit) | [specs/](specs/), one folder per feature |
| Team rules and process | [constitution](.specify/memory/constitution.md), [CONTRIBUTING.md](CONTRIBUTING.md), [docs/workflow.md](docs/workflow.md) |
| Scrum board | This repository's GitHub Issues: user stories, tasks and bugs, each closed by a linked pull request |

To see a task's history, list its tags and compare them, for example:

```bash
git tag -l 'US-*'
git log --oneline US-1-T-9-base^..US-1-T-9-done
```

## Contents

- [Features](#features)
- [How expiration dates are worked out](#how-expiration-dates-are-worked-out)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Running it locally](#running-it-locally)
- [Running the tests](#running-the-tests)
- [Deployment](#deployment)
- [API](#api)
- [Known limitations](#known-limitations)
- [Team](#team)
- [Contributing](#contributing)
- [Repository layout](#repository-layout)
- [Acknowledgements](#acknowledgements)

## Features

**Accounts**
- Create an account with an email, a password and an optional name, then sign in and out.
- Each person sees only their own food. Sign-in lasts until the browser tab or app is closed.

**Adding food**
- **Enter manually:** name, storage (fridge, freezer or one of your own categories), food type,
  and optional printed expiration date, opened date and shelf life.
- **Scan barcode:** scan several products in a row with the phone or laptop camera, or type the
  barcode in. Products are looked up in Open Food Facts, then USDA FoodData Central.
- **Review before saving:** scanned items land on a review screen where you can fix names, types,
  storage and quantities before they are added.

**Your fridge**
- Items are grouped into Fridge, Freezer and your own custom categories (for example
  "Crisper drawer" inside the fridge). Deleting a category moves its food back to its parent.
- Each item shows its expiration date and a status badge: **Fresh**, **Expiring soon**,
  **Expired** or **No date**.
- Warnings at the top list what is expired or expiring soon.
- Edit any item, set your own expiration date to override the calculated one, mark food as
  opened, and delete one item or several at once.

**Preview mode**
- With no backend configured (`VITE_API_URL` empty), the frontend runs on sample data, so the
  interface can be tried without a server. Nothing is saved.

## How expiration dates are worked out

The backend calculates an **effective expiration date** for every item (`backend/expiration.py`),
using the first rule that applies:

1. A date you set yourself (the override) always wins.
2. Freezer items: the day they were added plus the freezer shelf life for their food type.
3. Otherwise, the earlier of the printed expiration date and the opened date plus the
   after-opening shelf life.
4. Otherwise, the day they were added plus the fridge shelf life for their food type.

Default shelf lives come from the USDA FoodKeeper guidelines. The status is **Expired** when the
date has passed, **Expiring soon** from today through the next 2 days, **Fresh** after that, and
**No date** when there is nothing to go on. Changing an item recalculates its date.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui (Base UI), html5-qrcode |
| Backend | Python, FastAPI, SQLAlchemy, Uvicorn |
| Database | PostgreSQL (Supabase in production) |
| Auth | Argon2 password hashing (pwdlib), JWT access tokens (PyJWT) |
| Tests and checks | pytest, Vitest, React Testing Library, Oxlint, TypeScript |
| Hosting | Vercel (frontend), Render (backend), Supabase (database) |

## Architecture

```text
Browser / iPhone Safari
        │
        ▼
Vercel ── React app (static files)
        │  /api/* is forwarded by frontend/vercel.json
        ▼
Render ── FastAPI backend ── Open Food Facts / USDA FoodData Central (barcode lookup)
        │
        ▼
Supabase ── PostgreSQL
```

The browser only talks to `fridgewatch.vercel.app`, and Vercel forwards `/api/*` to the backend,
which avoids cross-site problems in Safari. The backend creates missing tables and applies
versioned schema migrations (`backend/migrations/`) every time it starts.

## Running it locally

### Prerequisites

- Python 3.11 or newer
- Node.js 22.12 or newer, and npm
- PostgreSQL (or use SQLite for a quick start, see below)

### 1. Database

Create a PostgreSQL user and database. In `psql` (`sudo -u postgres psql` on Linux,
`psql postgres` on macOS or Windows):

```sql
CREATE USER fridge WITH PASSWORD 'fridge';
CREATE DATABASE fridgewatch OWNER fridge;
GRANT ALL PRIVILEGES ON DATABASE fridgewatch TO fridge;
\c fridgewatch
GRANT ALL ON SCHEMA public TO fridge;  -- needed on PostgreSQL 15+
```

**Quick start without PostgreSQL:** SQLAlchemy also runs on SQLite, which needs no server. Set
`DATABASE_URL=sqlite:///./fridgewatch.db` in the next step. Production uses PostgreSQL, so test
database changes there.

### 2. Backend environment

```bash
cp .env.example backend/.env
```

Then edit `backend/.env`:

| Variable | Required | What it is |
|---|---|---|
| `DATABASE_URL` | Yes | For the database above: `postgresql+psycopg2://fridge:fridge@localhost:5432/fridgewatch` |
| `SECRET_KEY` | Yes | Signs sign-in tokens. Generate one with `python -c "import secrets; print(secrets.token_hex(32))"` |
| `USDA_API_KEY` | No | Lets barcode lookup fall back to [USDA FoodData Central](https://fdc.nal.usda.gov/api-key-signup/) |

`.env` files are git-ignored. Never commit real values.

### 3. Start the backend (terminal 1)

From the repository root:

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

The API runs at `http://localhost:8000`, with interactive docs at `http://localhost:8000/docs`.

### 4. Start the frontend (terminal 2)

```bash
cd frontend
npm ci
echo "VITE_API_URL=http://localhost:8000" > .env.local
npm run dev
```

Open `http://localhost:5173`. Use that address (or `127.0.0.1:5173`) because those are the
origins the backend accepts. Leave `VITE_API_URL` empty to run in preview mode with sample data.

The camera scanner needs `localhost` or HTTPS, plus camera permission in the browser.

## Running the tests

```bash
# Backend, from the repository root (pytest and httpx are test-only tools)
pip install pytest httpx
python -m pytest backend/tests -v

# Frontend
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
```

Tests for graded tasks are named after their task ID (for example `test_US_1_T_9_...` or
`US-1-T-9 ...`), so each acceptance criterion can be traced to its test. See
[docs/testing.md](docs/testing.md).

## Deployment

Production runs on Vercel (frontend), Render (backend, configured by [render.yaml](render.yaml))
and Supabase (PostgreSQL). Both hosts deploy from the deployment fork
`rinnie010/Fridge-Watch-Deployment`, which must be synced from this repository after each merge.
[docs/deployment.md](docs/deployment.md) has the full setup, environment variables and a
checklist for verifying a deploy.

## API

[docs/api-contract.md](docs/api-contract.md) is the source of truth for every endpoint, JSON
shape and database table. The frontend and backend were built in parallel against it. Summary:

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Sign in and get an access token |
| GET | `/me` | The signed-in user's email and name |
| GET, POST | `/items` | List or add food |
| POST | `/items/batch` | Add several items at once (from the scanner) |
| PATCH, DELETE | `/items/{id}` | Edit or delete an item |
| GET | `/products/{barcode}` | Look up a product by barcode |
| GET, POST | `/categories` | List or create custom categories |
| DELETE | `/categories/{id}` | Delete a custom category |

All endpoints except register and login need an `Authorization: Bearer <token>` header.

## Known limitations

- **Shared fridges are not built.** The release plan's household features (creating a fridge,
  invite links, leaving a fridge) were not finished; each account has its own inventory.
- **No search box.** Items are grouped by category but cannot be searched by name.
- **Cold starts:** the free Render backend sleeps after 15 minutes idle, and free Supabase
  projects pause after 7 days without use (resume them from the Supabase dashboard).
- **Barcode data:** products missing from Open Food Facts and USDA FoodData Central must be
  named by hand on the review screen.

## Team

| Name |
|---|
| Rin Kaur |
| Andrew Li |
| Donovan Thomas |
| Jennifer Wolfe |
| Israel Tellez |

We worked in four two-week Scrum sprints (October 6 – November 30, 2026). The release plan and
sprint plans are in [docs/planning/](docs/planning/).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before starting work. In short: every change starts
from an issue on the Scrum board, user stories get a spec in `specs/` first (GitHub Spec Kit),
and every pull request links its issue with `Closes #<number>`. The team's rules are in the
[constitution](.specify/memory/constitution.md), and coding agents read [AGENTS.md](AGENTS.md).

- [docs/workflow.md](docs/workflow.md): user stories, graded tasks, and how they connect to specs
- [docs/code-style.md](docs/code-style.md): naming, typing and error handling
- [docs/definition-of-done.md](docs/definition-of-done.md): the checklist before merging

## Repository layout

```text
Fridge-Watch/
├── README.md
├── AGENTS.md                  # Instructions for every coding agent
├── CLAUDE.md                  # Imports AGENTS.md for Claude Code
├── CONTRIBUTING.md            # Issue → branch → spec → PR workflow
├── render.yaml                # Render backend service
├── .env.example               # Backend environment variables (copy to backend/.env)
├── .github/                   # Issue templates and pull request template
├── .claude/skills/            # Spec Kit commands for coding agents (generated)
├── .specify/                  # GitHub Spec Kit: constitution, templates, scripts
├── specs/                     # One folder per feature: spec.md, plan.md, tasks.md
├── docs/
│   ├── api-contract.md        # Endpoints, JSON shapes, DB schema (source of truth)
│   ├── deployment.md          # Supabase, Render and Vercel setup
│   ├── code-style.md          # Naming, typing, imports, git conventions
│   ├── testing.md             # What must be tested and how
│   ├── definition-of-done.md  # Checklist before merge
│   ├── workflow.md            # How stories, tasks and specs fit together
│   ├── task-template.md       # Shape of a graded task file
│   ├── tasks/                 # Graded task files, by sprint
│   └── planning/              # Release plan and sprint plans
├── backend/                   # FastAPI app
│   ├── main.py                # Endpoints
│   ├── models.py              # Database tables (SQLAlchemy)
│   ├── auth.py                # Passwords and access tokens
│   ├── expiration.py          # Expiration date and status rules
│   ├── product_lookup.py      # Open Food Facts and USDA lookup
│   ├── migrations/            # Versioned schema updates, run at startup
│   └── tests/                 # pytest tests
└── frontend/                  # React + TypeScript app
    ├── vercel.json            # SPA routing and the /api proxy
    └── src/
        ├── App.tsx            # Screens, sign-in state and data loading
        ├── api.ts             # Calls to the backend
        ├── pages/             # Welcome, sign-in, inventory, scanner and review screens
        ├── components/        # Dialogs, rows, badges and other pieces
        └── components/ui/     # Generated shadcn/ui components
```

## Acknowledgements

- [Open Food Facts](https://world.openfoodfacts.org/) and
  [USDA FoodData Central](https://fdc.nal.usda.gov/) for barcode product data
- [USDA FoodKeeper](https://www.foodsafety.gov/keep-food-safe/foodkeeper-app) for default
  shelf lives
- [shadcn/ui](https://ui.shadcn.com/) for interface components
