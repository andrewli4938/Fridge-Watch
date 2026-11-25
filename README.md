# FridgeWatch

FridgeWatch tracks food in a user's fridge and flags what is expiring.

## Database Setup

Follow these steps to set up PostgreSQL, create a dedicated database user, and grant all necessary permissions.

### 1. Open the PostgreSQL shell

Connect to PostgreSQL using the interactive terminal (`psql`):

```bash
# On Linux (as postgres system user):
sudo -u postgres psql

# On macOS (Homebrew) or Windows:
psql postgres
```

### 2. Create the user and database

In the `psql` prompt, run the following SQL commands (replace `fridge` and `fridgewatch` if you prefer custom credentials):

```sql
-- Create a new user with a password
CREATE USER fridge WITH PASSWORD 'fridge';

-- Create the database owned by that user
CREATE DATABASE fridgewatch OWNER fridge;

-- Grant privileges on the database
GRANT ALL PRIVILEGES ON DATABASE fridgewatch TO fridge;

-- Connect to the newly created database to configure schema permissions (required for PostgreSQL 15+)
\c fridgewatch
GRANT ALL ON SCHEMA public TO fridge;
```

Type `\q` and press Enter to exit `psql`.

### 3. Configure the environment variables

Create the `.env` file in `backend/` using `touch`, then copy the example configuration:

```bash
touch backend/.env
cp .env.example backend/.env
```

Ensure `DATABASE_URL` matches your PostgreSQL credentials (user and password):

```text
DATABASE_URL=postgresql+psycopg2://fridge:fridge@localhost:5432/fridgewatch
```

> **Note:** When the FastAPI backend starts, it creates missing tables, applies the versioned schema update, and seeds a default test user. Existing `food_items` are preserved; new `food_type` and `barcode` columns start as `NULL` for existing rows.

---

## Running the Application (Frontend & Backend)

The frontend and backend both run development servers with auto-reloading and live log output. The recommended way to run both at the same time is to open **two terminal tabs/windows** from the repository root.

### Terminal 1: Backend (FastAPI)

From the repository root:

```bash
# Create and activate a Python virtual environment (if not already done)
python3 -m venv venv
source venv/bin/activate       # On Windows: venv\Scripts\activate

# Install backend dependencies
pip install -r backend/requirements.txt   # (or `cd backend && pip install -r requirements.txt`)

# Start the FastAPI server with auto-reload
uvicorn backend.main:app --reload
```

- **API URL:** `http://localhost:8000`
- **Interactive API Docs (Swagger UI):** `http://localhost:8000/docs`

### Terminal 2: Frontend (React + Vite)

In a separate terminal window:

```bash
cd frontend

# Set up local frontend environment (points to backend API)
cp .env.example .env.local

# Install frontend dependencies
npm ci

# Start the Vite development server
npm run dev
```

- **App URL:** `http://localhost:5173`

---

## Mark food as opened

In the Fridge and Unknown sections, choose **Mark as opened** on an item to send
that item's ID and today's local calendar date to `PATCH /items/{id}`. The row's
opened date, expiration date, status, and dashboard warnings update from the
backend response. Freezer items have no opened action because their expiration
calculation ignores the opened date. A missing effective date displays **No date**.

While a request is saving, its button is disabled. Failed requests keep the old
item data and show an error beside the button so you can retry. In frontend-only
preview mode (`VITE_API_URL` empty), this action is disabled and sample data stays
local. Run the connected frontend and backend to exercise the feature.

The current merged app still uses placeholder login. The new API utility accepts
an optional bearer token, matching the existing item utilities; connecting the
real session token remains part of the team's authentication integration. A 401
response asks the user to sign in again.

## Barcode Product Lookup and Batch Items

The backend provides two endpoints for barcode scanning:

- `GET /products/{barcode}` looks up a product in Open Food Facts and caches successful results. It returns `404` when the barcode is not found. `food_type` may be `null`.
- `POST /items/batch` accepts a list of items like `POST /items`. Each item can include an optional `quantity` (default `1`); the backend saves that many separate food item rows. Quantity is not stored on the rows.

The request and response fields are defined in the [API contract](docs/api-contract.md). You can try the endpoints at `http://localhost:8000/docs` while the backend is running.

---

## Frontend Details

The React + TypeScript frontend lives in `frontend/`. See [the frontend README](frontend/README.md) for the setup explanation, build/lint checks, and instructions for adding shadcn/ui components.

---

## Adding food

Choose **Add food**, then **Enter manually** or **Scan barcode**.
Manual entry defaults to **Unknown** storage and offers an optional food type.
With the backend connected, saving displays the expiration date and status returned by
`POST /items`; a missing date displays **No date**.
The scanner supports camera scanning and manual barcode entry. **Back to inventory**
closes the scanner and discards its unsaved scan session; reopening starts a fresh session.
Camera access requires localhost or HTTPS and browser permission. Both **Scan barcode**
and **Scan food** use the authenticated scanner and its **Review** screen.
If the server refuses the sign-in token, the app clears the session and unsaved form
and returns to login. Other save failures preserve the entered values for retry.

## Contributors
- **Rin Kaur**
- **Andrew Li**
- **Donovan Thomas**
- **Jennifer Wolfe**
- **Israel Tellez**

**Course:** CSE115A - Intro to Software Engineering

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before starting work. In short: every change starts
from an issue on the Scrum board, user stories get a spec in `specs/` first (GitHub Spec Kit),
and every pull request links its issue with `Closes #<number>`. Coding agents read
[AGENTS.md](AGENTS.md).

- **Creating / working on new issues:** [docs/workflow.md](docs/workflow.md) explains user
  stories, tasks, and how they connect to specs, with a worked example.

## Repository layout

```text
Fridge-Watch/
├── AGENTS.md                  # Instructions for every coding agent
├── CLAUDE.md                  # Imports AGENTS.md for Claude Code
├── CONTRIBUTING.md            # Issue → branch → spec → PR workflow
├── .github/
│   ├── ISSUE_TEMPLATE/        # User story, task, and bug templates
│   └── pull_request_template.md
├── .claude/skills/            # Spec Kit commands, read by Claude Code, Cursor and Copilot (generated)
├── .specify/                  # GitHub Spec Kit
│   ├── memory/constitution.md # Team constitution: rules for humans and agents
│   ├── templates/             # Spec, plan, and tasks templates
│   └── scripts/               # Scripts the Spec Kit commands run
├── specs/                     # One folder per feature: spec.md, plan.md, tasks.md
├── docs/
│   ├── api-contract.md        # Endpoints, JSON shapes, DB schema (source of truth)
│   ├── code-style.md          # Naming, typing, imports, git conventions
│   ├── testing.md             # What must be tested and how
│   ├── definition-of-done.md  # Checklist before merge
│   ├── workflow.md            # How stories, tasks, and specs fit together
│   └── planning/              # Release plan and sprint plans
├── backend/                   # FastAPI app
└── frontend/                  # React + TypeScript app
```
