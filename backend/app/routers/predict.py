from fastapi import APIRouter, HTTPException

from .. import schemas
from ..services.knowledge import load_knowledge
from ..services.predictor import is_low_confidence, load_predictor
from ..services.safety import DISCLAIMER, red_flags
from ..utils.mappers import disease_detail

FOLLOW_UP_UNTIL = 0.8  # stop asking once the top result has this share of the top-3 score

router = APIRouter(prefix="/api", tags=["prediction"])


@router.post("/predict", response_model=schemas.PredictResponse)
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
