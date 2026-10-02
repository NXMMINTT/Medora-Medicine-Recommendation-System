"""Top-k disease prediction with per-symptom explanations."""

from dataclasses import dataclass
from functools import lru_cache

import joblib
import numpy as np
import sklearn

from .train import MODEL_PATH, fit_production_model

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
class Prediction:
    disease_id: str
    probability: float
    contributions: tuple[Contribution, ...]


class Predictor:
    def __init__(self, model, features: list[str]):
        self.model = model
        self.features = features
        self.index = {f: i for i, f in enumerate(features)}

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
