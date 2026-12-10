# CellScope

**An Intelligent Microscopy Image Analysis and Research Collaboration Platform** — Team Pacifista · CSE 3422.

```
cellscope/
├── frontend/   React + TypeScript + Vite — COMPLETE (runs on an in-browser demo data layer)
├── backend/    FastAPI skeleton (health check) — implement the routes in docs/API_CONTRACT.md
├── docs/       API contract (single source of truth for frontend ⇄ backend)
├── AGENTS.md   rules for AI coding agents (Antigravity etc.)
└── package.json  one-command scripts for the whole project
```

## Run the frontend only (no backend needed)

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

## Run everything together (frontend + backend)

One-time setup (Windows PowerShell shown; use `source backend/.venv/bin/activate` on macOS/Linux):

```bash
npm run setup                                   # installs root + frontend packages
python -m venv backend/.venv
backend\.venv\Scripts\activate
pip install -r backend/requirements.txt
```

Then, with the virtual-env active:

```bash
copy frontend\.env.example frontend\.env        # then edit: VITE_USE_MOCK=false
npm run dev:all                                 # web on :5173, API on :8000
```

* The top-bar chip shows **Demo mode** (amber), **Live API** (green) or **API offline** (red).
* Vite proxies `/api` and `/files` to `http://localhost:8000`, so there are no CORS problems in development.
* Switch back to the offline demo any time with `VITE_USE_MOCK=true`.

## Scripts (from the repo root)

| Command | What it does |
|---|---|
| `npm run dev` | frontend dev server |
| `npm run dev:api` | FastAPI with auto-reload |
| `npm run dev:all` | both, side by side |
| `npm test` | frontend test suite (Vitest) |
| `npm run typecheck` / `npm run build` | TypeScript check / production build |

## Integration checklist (what's left for the backend)

See **Project hub → Architecture → Frontend ⇄ backend readiness** inside the app, or `frontend/src/data/project.ts`.
The reference behaviour for every endpoint is the mock in `frontend/src/services/mock/` — if the real API behaves like the mock,
the UI just works. `frontend/src/services/http/httpApi.ts` already speaks the contract.

## Team

Noboni Ahasan — Frontend & UI/UX · Umme Qulsum Afifa — Computer Vision · Baijid Salah Monmoy — Backend & API ·
Sabiha Akter — Database & Workflow · Shahriar Kabir — Testing, Integration & Deployment. Advisor: Mr. Ashraful Islam Paran.
