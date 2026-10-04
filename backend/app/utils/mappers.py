"""Turn knowledge-base records into API response models."""

from .. import schemas
from ..services.knowledge import Disease, typical_symptoms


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
