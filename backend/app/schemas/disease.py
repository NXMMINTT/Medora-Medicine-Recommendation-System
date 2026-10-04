from pydantic import BaseModel, Field

from .common import Localized, Urgency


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
