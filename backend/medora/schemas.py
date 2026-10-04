"""Request and response models for the HTTP API (these also drive the OpenAPI docs at /docs)."""

from typing import Literal

from pydantic import BaseModel, Field

Urgency = Literal["emergency", "urgent", "routine"]


class Localized(BaseModel):
    en: str
    th: str


class SymptomOut(BaseModel):
    id: str
    name: Localized
    aliases: list[str]
    severity: int = Field(description="Severity weight 1-7 from the source dataset")


class DiseaseSummary(BaseModel):
    id: str
    name: Localized
    urgency: Urgency
    department: Localized


class TypicalSymptom(BaseModel):
    symptom_id: str
    frequency: float = Field(description="Share of training cases for this disease that list the symptom")


class DiseaseDetail(DiseaseSummary):
    description: Localized
    precautions: list[Localized]
    diet: list[Localized]
    lifestyle: list[Localized]
    typical_symptoms: list[TypicalSymptom]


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


class ParseRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000, examples=["ปวดหัว ตัวร้อน คลื่นไส้"])


class ParseResponse(BaseModel):
    symptoms: list[str]
    method: Literal["local", "claude"]


class Health(BaseModel):
    status: Literal["ok"]
    version: str
    llm_parser: bool
