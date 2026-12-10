# CellScope backend (Phase 2)

Skeleton only: a FastAPI app with a health check. The frontend is already complete against the contract in
`../docs/API_CONTRACT.md`, so the backend work is "make the real API behave like the mock".

## Run

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows   (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs for the interactive API docs and http://localhost:8000/api/v1/health for the health check.

## Connect the frontend

In `frontend/.env` set `VITE_USE_MOCK=false` and restart `npm run dev`. The Vite dev server proxies `/api` to port 8000.
The top-bar chip changes from **Demo mode** (amber) to **Live API** (green).

## Where to look

* `docs/API_CONTRACT.md` — every route, request and response shape.
* `frontend/src/services/mock/` — the reference behaviour (permissions, versioning, quality warnings, the 9-step pipeline).
* `frontend/src/services/mock/pipeline.ts` — a readable reference implementation of the CV pipeline to port to OpenCV
  (each stage lists the OpenCV call in `frontend/src/lib/pipelineInfo.ts`).
