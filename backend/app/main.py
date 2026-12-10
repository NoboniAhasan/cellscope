"""CellScope API — Phase 2 skeleton.

Right now this only exposes a health check so the frontend's connection chip turns green and you can
verify the whole stack runs together. Implement the routes listed in docs/API_CONTRACT.md next, in this order:

  1. /auth/*                      (FastAPI + JWT)                    -> Baijid
  2. /experiments, /images        (SQLAlchemy + file storage)        -> Sabiha / Baijid
  3. /analysis/run + /measurements (OpenCV pipeline, 9 steps)        -> Umme Qulsum Afifa
  4. /analysis/{id}/corrections   (new immutable version)            -> Sabiha
  5. /reviews/*                   (permissions + comments)           -> Sabiha
  6. /analysis/{id}/export/*      (Pandas, ReportLab)                -> Sabiha
  7. /assistant/explain           (Gemini, key stays server-side)    -> Baijid
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

VERSION = "0.1.0"

app = FastAPI(title="CellScope API", version=VERSION)

# The Vite dev server proxies /api to this app, so CORS is only needed if you call it directly.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health")
def health() -> dict:
    return {"status": "ok", "service": "cellscope-api", "version": VERSION}


@app.get("/")
def root() -> dict:
    return {"name": "CellScope API", "docs": "/docs", "health": "/api/v1/health"}
