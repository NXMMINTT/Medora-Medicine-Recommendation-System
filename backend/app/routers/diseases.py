from fastapi import APIRouter, HTTPException, Query

from .. import schemas
from ..services.knowledge import load_knowledge
from ..utils.mappers import disease_detail, disease_summary

router = APIRouter(prefix="/api", tags=["diseases"])


@router.get("/diseases", response_model=list[schemas.DiseaseSummary])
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


@router.get("/diseases/{disease_id}", response_model=schemas.DiseaseDetail)
def get_disease(disease_id: str):
    kb = load_knowledge()
    if disease_id not in kb.diseases:
        raise HTTPException(404, f"Unknown disease '{disease_id}'")
    return disease_detail(kb.diseases[disease_id])
