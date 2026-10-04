"""FastAPI app: JSON API under /api, plus the built React frontend for every other path.

Run locally:  uvicorn medora.api:app --reload   (from the backend/ directory)
Interactive API docs: /docs
"""

import json
from contextlib import asynccontextmanager
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, FastAPI, HTTPException, Query
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from . import schemas
from .knowledge import Disease, load_knowledge, typical_symptoms
from .predictor import is_low_confidence, load_predictor
from .safety import DISCLAIMER, red_flags
from .symptom_parser import SymptomParser
from .train import METRICS_PATH

VERSION = "2.1.0"
FOLLOW_UP_UNTIL = 0.8  # stop asking once the top result has this share of the top-3 score
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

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
api = APIRouter(prefix="/api")


@lru_cache(maxsize=1)
def get_parser() -> SymptomParser:
    return SymptomParser(load_knowledge())


def localized(en: str, th: str) -> schemas.Localized:
    return schemas.Localized(en=en, th=th)


def disease_summary(d: Disease) -> schemas.DiseaseSummary:
    return schemas.DiseaseSummary(
        id=d.id,
        name=localized(d.en, d.th),
        urgency=d.urgency,
        department=localized(d.department_en, d.department_th),
    )


def disease_detail(d: Disease) -> schemas.DiseaseDetail:
    return schemas.DiseaseDetail(
        **disease_summary(d).model_dump(),
        description=localized(d.description_en, d.description_th),
        precautions=[localized(a.en, a.th) for a in d.precautions],
        diet=[localized(a.en, a.th) for a in d.diet],
        lifestyle=[localized(a.en, a.th) for a in d.lifestyle],
        typical_symptoms=[schemas.TypicalSymptom(symptom_id=s, frequency=f) for s, f in typical_symptoms()[d.id]],
    )


@api.get("/health", response_model=schemas.Health, tags=["meta"])
def health():
    return {"status": "ok", "version": VERSION, "llm_parser": get_parser().claude is not None}


@api.get("/symptoms", response_model=list[schemas.SymptomOut], tags=["symptoms"])
def list_symptoms():
    kb = load_knowledge()
    return [
        schemas.SymptomOut(id=s.id, name=localized(s.en, s.th), aliases=list(s.aliases_th), severity=s.severity)
        for s in kb.symptoms.values()
    ]


@api.post("/parse", response_model=schemas.ParseResponse, tags=["symptoms"])
def parse(req: schemas.ParseRequest):
    """Turn free text (Thai or English) into symptom ids."""
    result = get_parser().parse(req.text)
    return {"symptoms": result.symptom_ids, "method": result.method}


@api.get("/diseases", response_model=list[schemas.DiseaseSummary], tags=["diseases"])
def list_diseases(
    q: str | None = Query(None, max_length=100, description="Search Thai or English name"),
    urgency: schemas.Urgency | None = None,
):
    kb = load_knowledge()
    needle = (q or "").strip().lower()
    items = [
        d
        for d in kb.diseases.values()
        if (not urgency or d.urgency == urgency) and (not needle or needle in d.en.lower() or needle in d.th)
    ]
    return [disease_summary(d) for d in sorted(items, key=lambda d: d.en.lower())]


@api.get("/diseases/{disease_id}", response_model=schemas.DiseaseDetail, tags=["diseases"])
def get_disease(disease_id: str):
    kb = load_knowledge()
    if disease_id not in kb.diseases:
        raise HTTPException(404, f"Unknown disease '{disease_id}'")
    return disease_detail(kb.diseases[disease_id])


@api.post("/predict", response_model=schemas.PredictResponse, tags=["prediction"])
def predict(req: schemas.PredictRequest):
    """Top-3 likely diseases with per-symptom explanations, follow-up questions and red flags."""
    kb = load_knowledge()
    unknown = [s for s in req.symptoms + req.denied if s not in kb.symptoms]
    if unknown:
        raise HTTPException(422, f"Unknown symptom ids: {unknown}")

    predictor = load_predictor()
    predictions = predictor.predict(req.symptoms, top_k=3)
    top_total = sum(p.probability for p in predictions)
    # Only ask follow-up questions while the answer is still open; once the top result clearly
    # dominates, extra questions are noise.
    settled = predictions[0].probability / top_total >= FOLLOW_UP_UNTIL
    follow_up = [] if settled else predictor.follow_up(req.symptoms, req.denied, [p.disease_id for p in predictions])
    return schemas.PredictResponse(
        predictions=[
            schemas.PredictionOut(
                **disease_detail(kb.diseases[p.disease_id]).model_dump(),
                probability=p.probability,
                relative_score=round(p.probability / top_total, 4),
                contributions=[schemas.Contribution(symptom_id=c.symptom_id, weight=c.weight) for c in p.contributions],
            )
            for p in predictions
        ],
        low_confidence=is_low_confidence(predictions),
        follow_up=[schemas.FollowUpQuestion(symptom_id=q.symptom_id, disease_id=q.disease_id) for q in follow_up],
        red_flags=[schemas.RedFlag(**f) for f in red_flags(req.symptoms)],
        disclaimer=schemas.Localized(**DISCLAIMER),
    )


@api.get("/model", tags=["meta"])
def model_info():
    """Evaluation results written by `python -m medora.train`."""
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))


app.include_router(api)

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
