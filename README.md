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

> **Note:** SQLAlchemy automatically creates the database tables (`users`, `food_items`) and seeds a default test user when the FastAPI backend starts up.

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

## Frontend Details

The React + TypeScript frontend lives in `frontend/`. See [the frontend README](frontend/README.md) for the setup explanation, build/lint checks, and instructions for adding shadcn/ui components.

---

## Scanner

FridgeWatch includes a mobile barcode scanner to scan grocery items and track inventory expiration dates.

### Opening the Scanner
1. On the inventory list, tap **Add item**.
2. A choice appears with two options:
   - **Scan barcode**: Opens the camera scanner to continuously scan grocery items.
   - **Enter manually**: Opens the food entry form to type in item details directly.
3. When selecting **Scan barcode** (or navigating directly to `/scan`), grant camera permissions when prompted by your browser to start continuous scanning.

### Testing on a Mobile Phone (HTTPS Tunnel)
Mobile browsers (such as Safari on iOS) require a secure HTTPS connection to access camera hardware:
1. Start your local frontend development server on port 5173 (`npm run dev` in `frontend/`).
2. In a separate terminal, expose port 5173 over an HTTPS tunnel:
   ```bash
   ssh -p 443 -R 0:localhost:5173 a.pinggy.io
   ```
3. Open the generated `https://...` link on your phone (or scan the terminal QR code) and select **Add item** → **Scan barcode** (or navigate to `/scan`) to test with your physical device camera.
   - *Tip*: If the terminal QR code is not visible or distorted, open the `https://...` link in Google Chrome on your computer, right-click anywhere on the page, and select **Create QR Code for this page** (located directly under "Cast...") to scan it from your phone screen.

### Manual Barcode Fallback
If camera access is denied, unsupported, or unavailable:
- Use the **Manual Barcode Fallback** form located directly on the scanner screen.
- Type in the numeric barcode (e.g., UPC or EAN digits) and tap **Submit** to look up and add the item.
- You can also tap **Add item manually** in the session list to add an unbarcoded grocery item.

### Unknown or Missing Products
When a scanned barcode does not match an item in the database:
- The item is still added to your session list with its barcode preserved.
- The item name field will appear blank and focused so you can type the product name directly.
- Tapping **Review** passes the item forward so you can confirm or edit details before saving to your inventory.

---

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
