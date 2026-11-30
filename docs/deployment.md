# FridgeWatch Deployment Runbook

This document details the configuration, architecture, and verification steps for deploying FridgeWatch across **Supabase**, **Render**, and **Vercel**, satisfying story **US-14** (4.5 Use FridgeWatch anywhere).

---

## Production URLs

- **Frontend (Production Domain)**: [https://fridgewatch.vercel.app](https://fridgewatch.vercel.app)
- **Backend (Render Web Service)**: [https://fridge-watch-backend.onrender.com](https://fridge-watch-backend.onrender.com)

---

## Deployment Fork & Continuous Delivery

Vercel and Render deploy automatically from the deployment fork:
- **Deployment Repository**: `rinnie010/Fridge-Watch-Deployment`
- **Upstream Repository**: `andrewli4938/Fridge-Watch`

> [!IMPORTANT]
> Because Vercel and Render connect to `rinnie010/Fridge-Watch-Deployment`, that fork **must be synced from `andrewli4938/Fridge-Watch` after each merge** to trigger production deployments.

---

## Architecture Overview

```mermaid
flowchart LR
    Browser[Client Browser / iPhone Safari]
    Vercel["Vercel: React Frontend<br/>https://fridgewatch.vercel.app"]
    Render["Render: FastAPI Backend<br/>https://fridge-watch-backend.onrender.com"]
    Supabase[("Supabase: PostgreSQL<br/>(Session Pooler)")]

    Browser -->|Direct Web & Static Assets| Vercel
    Browser -->|/api/* Requests| Vercel
    Vercel -->|Reverse Proxy /api/*| Render
    Render -->|postgresql+psycopg://| Supabase
```

- **Frontend**: React + Vite SPA hosted on **Vercel** with Root Directory set to `frontend`.
- **API Proxy**: `frontend/vercel.json` rewrites `/api/:path*` to `https://fridge-watch-backend.onrender.com/:path*`. The browser only communicates with `fridgewatch.vercel.app`, avoiding CORS errors and Safari third-party session blocking.
- **Backend**: FastAPI web service hosted on **Render** (Python 3.12.3 via `render.yaml`).
- **Database**: PostgreSQL hosted on **Supabase** via the Session Pooler.

---

## 1. Database Provisioning (Supabase)

1. **Create Project**:
   - Create a project in the [Supabase Dashboard](https://supabase.com).
   - Choose a secure database password and region.
2. **Obtain Connection String**:
   - In Project Settings → Database → Connection string, select the **Session Pooler** (port `5432` / pooler hostname).
   - Use the **`postgresql+psycopg://`** driver prefix (requires `psycopg[binary]` installed in `backend/requirements.txt`):
     ```text
     postgresql+psycopg://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
     ```
3. **Database Migrations**:
   - On application startup, `run_migrations(engine)` runs automatically, ensuring all tables (`users`, `food_items`, etc.) and columns are present and up to date.
4. **Maintenance Note**:
   - Free Supabase projects pause after 7 days of inactivity. If paused, resume from the Supabase dashboard.

---

## 2. Backend Deployment (Render)

The backend deployment is defined via [render.yaml](../render.yaml).

1. **Deploy via Render Blueprint**:
   - In [Render Dashboard](https://render.com), connect the `rinnie010/Fridge-Watch-Deployment` repository.
   - Render detects `render.yaml` to configure the `fridgewatch-backend` service.
2. **Environment Variables**:
   - `DATABASE_URL` (`sync: false`): Set to the Supabase session pooler connection string (`postgresql+psycopg://...`).
   - `SECRET_KEY` (`sync: false`): Set to a secure 32-byte secret (`python -c "import secrets; print(secrets.token_hex(32))"`).
   - `PYTHON_VERSION` (`sync: false`): `3.12.3`.
3. **Service Details**:
   - **Build Command**: `pip install -r backend/requirements.txt` (installs `fastapi`, `uvicorn`, `psycopg[binary]`, etc.)
   - **Start Command**: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
4. **Free Tier Sleep Behavior**:
   - Free Render services sleep after 15 minutes of inactivity; the initial spin-up request takes ~50 seconds.

---

## 3. Frontend Deployment & Reverse Proxy (Vercel)

The frontend SPA routing and API reverse proxy are configured in [frontend/vercel.json](../frontend/vercel.json).

1. **Create Vercel Project**:
   - Connect the `rinnie010/Fridge-Watch-Deployment` repository in [Vercel](https://vercel.com).
   - Set **Root Directory** to `frontend`.
2. **Environment Variables**:
   - `VITE_API_URL`: `/api`
3. **Proxy & Routing Mechanics**:
   - `{"source": "/api/:path*", "destination": "https://fridge-watch-backend.onrender.com/:path*"}` forwards all `/api` calls directly to Render.
   - `{"source": "/(.*)", "destination": "/index.html"}` serves the single-page application for all client routes.

---

## 4. Verification Checklist

After syncing the deployment fork and redeploying:

- [ ] **SPA Routing**: Navigate to `/`, `/scanner`, `/review`, then reload. Confirm no 404 is served.
- [ ] **Reverse Proxy**: Check network requests in browser DevTools. Calls to `/api/items` should succeed with `200` without CORS preflight failures.
- [ ] **User Registration & Login**: Register an account with a name, sign in, and ensure session proof is returned.
- [ ] **Database Persistence**: Add an item and verify the row persists in Supabase `food_items`.
- [ ] **Mobile Safari**: Open `https://fridgewatch.vercel.app` in iPhone Safari; verify responsive layout and authentication.
