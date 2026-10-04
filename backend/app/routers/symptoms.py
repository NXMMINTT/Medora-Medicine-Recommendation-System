from fastapi import APIRouter

from .. import schemas
from ..services.knowledge import load_knowledge
from ..services.symptom_parser import get_parser
from ..utils.mappers import localized

router = APIRouter(prefix="/api", tags=["symptoms"])


@router.get("/symptoms", response_model=list[schemas.SymptomOut])
def list_symptoms():
    kb = load_knowledge()
    return [
        schemas.SymptomOut(id=s.id, name=localized(s.en, s.th), aliases=list(s.aliases_th), severity=s.severity)
        for s in kb.symptoms.values()
    ]


@router.post("/parse", response_model=schemas.ParseResponse)
def parse(req: schemas.ParseRequest):
    """Turn free text (Thai or English) into symptom ids."""
    result = get_parser().parse(req.text)
    return {"symptoms": result.symptom_ids, "method": result.method}
