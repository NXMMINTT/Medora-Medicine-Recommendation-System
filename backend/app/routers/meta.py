import json

from fastapi import APIRouter

from .. import schemas
from ..core.config import METRICS_PATH, VERSION
from ..services.symptom_parser import get_parser

router = APIRouter(prefix="/api", tags=["meta"])


@router.get("/health", response_model=schemas.Health)
def health():
    return {"status": "ok", "version": VERSION, "llm_parser": get_parser().claude is not None}


@router.get("/model")
def model_info():
    """Evaluation results written by `python -m app.ml.train`."""
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))
