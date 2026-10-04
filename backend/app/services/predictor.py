"""Top-k disease prediction with per-symptom explanations."""

from dataclasses import dataclass
from functools import lru_cache

import joblib
import numpy as np
import sklearn

from ..core.config import MODEL_PATH
from ..ml.train import fit_production_model
from .knowledge import load_knowledge, load_training_frame

# With 41 classes and few training rows, raw probabilities are spread thin (a textbook dengue case
# scores ~12%), so confidence is judged by how clearly the top answer beats the runner-up.
MIN_MARGIN_RATIO = 1.3


def is_low_confidence(predictions: list["Prediction"]) -> bool:
    if len(predictions) < 2:
        return False
    return predictions[0].probability < MIN_MARGIN_RATIO * predictions[1].probability


@dataclass(frozen=True)
class Contribution:
    symptom_id: str
    weight: float


@dataclass(frozen=True)
class FollowUp:
    symptom_id: str
    disease_id: str


@dataclass(frozen=True)
class Prediction:
    disease_id: str
    probability: float
    contributions: tuple[Contribution, ...]


class Predictor:
    def __init__(self, model, features: list[str]):
        self.model = model
        self.features = features
        self.index = {f: i for i, f in enumerate(features)}
        # Which symptoms ever appear with each disease in the training data. Follow-up questions
        # are only drawn from these, so we never ask about a symptom unrelated to a candidate.
        X, y = load_training_frame()
        present = X.groupby(y).max().astype(bool)
        self.disease_symptoms = {str(d): set(present.columns[present.loc[d]]) for d in present.index}
        self.severity = {sid: s.severity for sid, s in load_knowledge().symptoms.items()}

    def vectorize(self, symptom_ids: list[str]) -> np.ndarray:
        x = np.zeros(len(self.features))
        for sid in symptom_ids:
            x[self.index[sid]] = 1
        return x

    def predict(self, symptom_ids: list[str], top_k: int = 3) -> list[Prediction]:
        x = self.vectorize(symptom_ids)
        proba = self.model.predict_proba([x])[0]
        order = np.argsort(proba)[::-1][:top_k]
        present = [self.index[s] for s in dict.fromkeys(symptom_ids)]

        results = []
        for ci in order:
            # For a linear model with binary inputs, coef[class, symptom] is exactly how much
            # that reported symptom pushed the score towards this disease.
            coefs = self.model.coef_[ci]
            contribs = sorted(
                (Contribution(self.features[i], round(float(coefs[i]), 3)) for i in present),
                key=lambda c: c.weight,
                reverse=True,
            )
            results.append(Prediction(str(self.model.classes_[ci]), round(float(proba[ci]), 4), tuple(contribs)))
        return results

    def follow_up(self, symptom_ids: list[str], exclude: list[str], candidates: list[str], limit: int = 3) -> list[FollowUp]:
        """Pick yes/no questions that best separate the candidate diseases.

        For each candidate disease we ask about the not-yet-reported symptom that is most specific
        to it: high coefficient for that disease, low for the other candidates. A "yes" then
        pushes that disease clearly ahead; a "no" rules the question out.
        """
        skip = set(symptom_ids) | set(exclude)
        class_index = {str(c): i for i, c in enumerate(self.model.classes_)}
        rows = [class_index[d] for d in candidates]
        questions: list[FollowUp] = []
        for disease in candidates:
            others = [r for r in rows if r != class_index[disease]]
            scored = []
            for sid in self.disease_symptoms[disease] - skip - {q.symptom_id for q in questions}:
                i = self.index[sid]
                own = self.model.coef_[class_index[disease], i]
                rival = max((self.model.coef_[r, i] for r in others), default=0.0)
                if own - rival > 0:
                    scored.append((round(own - rival, 6), self.severity.get(sid, 0), sid))
            if scored:
                # Symptoms that always co-occur in the data tie exactly; break ties by clinical
                # severity, then by id, so the same input always gets the same questions.
                best = min(scored, key=lambda t: (-t[0], -t[1], t[2]))[2]
                questions.append(FollowUp(best, disease))
            if len(questions) == limit:
                break
        return questions


@lru_cache(maxsize=1)
def load_predictor() -> Predictor:
    # Pickles are only reliable on the scikit-learn version that wrote them. If the saved model is
    # missing or from another version (e.g. the server runs a different Python), refit in memory;
    # it takes well under a second on this dataset.
    if MODEL_PATH.exists():
        bundle = joblib.load(MODEL_PATH)
        if bundle.get("sklearn_version") == sklearn.__version__:
            return Predictor(bundle["model"], bundle["features"])
    return Predictor(*fit_production_model())
