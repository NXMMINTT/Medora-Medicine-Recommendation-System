"""FastAPI app: JSON API under /api, plus the built React frontend for every other path.

Run locally:  uvicorn app.main:app --reload   (from the backend/ directory)
Interactive API docs: /docs
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .core.config import FRONTEND_DIST, VERSION
from .routers import diseases, meta, predict, symptoms
from .services.knowledge import load_knowledge, typical_symptoms
from .services.predictor import load_predictor


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Warm the caches at startup so the first user doesn't wait for the model and data to load.
    load_knowledge()
    typical_symptoms()
    load_predictor()
    yield


app = FastAPI(
    lifespan=lifespan,
    title="Medora API",
    version=VERSION,
    description="Symptom checker API: Thai/English symptom parsing, top-3 disease prediction with explanations, "
    "follow-up questions and red-flag warnings. Educational use only, not a medical diagnosis.",
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

for module in (meta, symptoms, diseases, predict):
    app.include_router(module.router)

if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    # Client-side routes (/diseases/dengue, /history, ...) all serve index.html.
    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        if path.startswith("api/"):
            raise HTTPException(404, "Not found")
        file = FRONTEND_DIST / path
        if path and file.is_file() and FRONTEND_DIST in file.resolve().parents:
            return FileResponse(file)
        return FileResponse(FRONTEND_DIST / "index.html")
