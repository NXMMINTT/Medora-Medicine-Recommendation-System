from pydantic import BaseModel, Field

from .common import Localized
from .disease import DiseaseDetail


class Contribution(BaseModel):
    symptom_id: str
    weight: float


class PredictionOut(DiseaseDetail):
    probability: float = Field(description="Raw model probability over all 41 diseases")
    relative_score: float = Field(description="Probability normalised over the top 3, for display")
    contributions: list[Contribution]


class FollowUpQuestion(BaseModel):
    symptom_id: str
    disease_id: str


class RedFlag(Localized):
    symptom_id: str


class PredictRequest(BaseModel):
    symptoms: list[str] = Field(min_length=1, max_length=40, examples=[["high_fever", "joint_pain", "pain_behind_the_eyes"]])
    denied: list[str] = Field(default_factory=list, max_length=131, description="Symptoms the user said they do not have")


class PredictResponse(BaseModel):
    predictions: list[PredictionOut]
    low_confidence: bool
    follow_up: list[FollowUpQuestion]
    red_flags: list[RedFlag]
    disclaimer: Localized
