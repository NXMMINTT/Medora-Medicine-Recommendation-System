"""FastAPI app: JSON API under /api, plus the built React frontend at / when present.

Run locally:  uvicorn medora.api:app --reload   (from the backend/ directory)
"""

import json
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .knowledge import Disease, load_knowledge
from .predictor import is_low_confidence, load_predictor
from .safety import DISCLAIMER, red_flags
from .symptom_parser import SymptomParser
from .train import METRICS_PATH

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"

app = FastAPI(title="Medora API", version="2.0.0")


@lru_cache(maxsize=1)
def get_parser() -> SymptomParser:
    return SymptomParser(load_knowledge())


class PredictRequest(BaseModel):
    symptoms: list[str] = Field(min_length=1, max_length=40)
    # Symptoms the user said they do NOT have; never asked about again.
    denied: list[str] = Field(default_factory=list, max_length=131)


class ParseRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


def advice_list(items) -> list[dict]:
    return [{"en": a.en, "th": a.th} for a in items]


def disease_payload(d: Disease) -> dict:
    return {
        "id": d.id,
        "name": {"en": d.en, "th": d.th},
        "description": {"en": d.description_en, "th": d.description_th},
        "urgency": d.urgency,
        "department": {"en": d.department_en, "th": d.department_th},
        "precautions": advice_list(d.precautions),
        "diet": advice_list(d.diet),
        "lifestyle": advice_list(d.lifestyle),
    }


@app.get("/api/health")
def health():
    return {"status": "ok", "llm_parser": get_parser().claude is not None}


@app.get("/api/symptoms")
def symptoms():
    kb = load_knowledge()
    return [
        {"id": s.id, "name": {"en": s.en, "th": s.th}, "aliases": list(s.aliases_th), "severity": s.severity}
        for s in kb.symptoms.values()
    ]


@app.get("/api/diseases/{disease_id}")
def disease(disease_id: str):
    kb = load_knowledge()
    if disease_id not in kb.diseases:
        raise HTTPException(404, f"Unknown disease '{disease_id}'")
    return disease_payload(kb.diseases[disease_id])


@app.post("/api/parse")
def parse(req: ParseRequest):
    result = get_parser().parse(req.text)
    return {"symptoms": result.symptom_ids, "method": result.method}


@app.post("/api/predict")
def predict(req: PredictRequest):
    kb = load_knowledge()
    unknown = [s for s in req.symptoms + req.denied if s not in kb.symptoms]
    if unknown:
        raise HTTPException(422, f"Unknown symptom ids: {unknown}")

    predictor = load_predictor()
    predictions = predictor.predict(req.symptoms, top_k=3)
    follow_up = predictor.follow_up(req.symptoms, req.denied, [p.disease_id for p in predictions])
    top_total = sum(p.probability for p in predictions)
    return {
        "predictions": [
            {
                **disease_payload(kb.diseases[p.disease_id]),
                "probability": p.probability,
                "relative_score": round(p.probability / top_total, 4),
                "contributions": [{"symptom_id": c.symptom_id, "weight": c.weight} for c in p.contributions],
            }
            for p in predictions
        ],
        "low_confidence": is_low_confidence(predictions),
        "follow_up": [{"symptom_id": q.symptom_id, "disease_id": q.disease_id} for q in follow_up],
        "red_flags": red_flags(req.symptoms),
        "disclaimer": DISCLAIMER,
    }


@app.get("/api/model")
def model_info():
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))


if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        file = FRONTEND_DIST / path
        if path and file.is_file() and FRONTEND_DIST in file.resolve().parents:
            return FileResponse(file)
        return FileResponse(FRONTEND_DIST / "index.html")
