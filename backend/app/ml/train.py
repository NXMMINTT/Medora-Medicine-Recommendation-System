"""Train and evaluate the disease model.

    python -m medora.train

Compares a few classifiers with stratified 5-fold CV on the de-duplicated data, then fits
logistic regression on all rows and writes models/model.joblib + models/metrics.json.

Two scores per model:
  * full     - test rows exactly as in the dataset
  * partial  - each test row keeps a random ~50% of its symptoms, closer to a real user
               who only reports some of what they feel
"""

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import sklearn
from sklearn.base import clone
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold
from sklearn.naive_bayes import BernoulliNB
from sklearn.svm import SVC

from .knowledge import load_training_frame

MODEL_DIR = Path(__file__).resolve().parent.parent / "models"
MODEL_PATH = MODEL_DIR / "model.joblib"
METRICS_PATH = MODEL_DIR / "metrics.json"
SEED = 42

CANDIDATES = {
    "logistic_regression": LogisticRegression(C=1.0, max_iter=5000),
    "linear_svc": CalibratedClassifierCV(SVC(kernel="linear", random_state=SEED), cv=3, ensemble=False),
    "bernoulli_nb": BernoulliNB(),
    "random_forest": RandomForestClassifier(n_estimators=300, random_state=SEED),
}
PRODUCTION_MODEL = "logistic_regression"  # per-symptom coefficients make predictions explainable


def drop_symptoms(X: np.ndarray, rng: np.random.Generator, keep: float = 0.5) -> np.ndarray:
    """Randomly keep ~`keep` of each row's symptoms (at least one)."""
    X = X.copy()
    for row in X:
        present = np.flatnonzero(row)
        n_keep = max(1, int(round(len(present) * keep)))
        row[rng.choice(present, size=len(present) - n_keep, replace=False)] = 0
    return X


def topk_accuracy(model, X: np.ndarray, y: np.ndarray, k: int) -> float:
    proba = model.predict_proba(X)
    topk = model.classes_[np.argsort(proba, axis=1)[:, ::-1][:, :k]]
    return float(np.mean([label in row for label, row in zip(y, topk)]))


def evaluate(estimator, X: np.ndarray, y: np.ndarray) -> dict:
    rng = np.random.default_rng(SEED)
    scores = {"full_top1": [], "full_top3": [], "partial_top1": [], "partial_top3": []}
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    for train_idx, test_idx in cv.split(X, y):
        model = clone(estimator).fit(X[train_idx], y[train_idx])
        X_partial = drop_symptoms(X[test_idx], rng)
        for name, X_eval in (("full", X[test_idx]), ("partial", X_partial)):
            scores[f"{name}_top1"].append(topk_accuracy(model, X_eval, y[test_idx], 1))
            scores[f"{name}_top3"].append(topk_accuracy(model, X_eval, y[test_idx], 3))
    return {k: round(float(np.mean(v)), 4) for k, v in scores.items()}


def fit_production_model():
    """Fit the production model on all de-duplicated rows. Returns (model, feature_names)."""
    X_df, y_s = load_training_frame()
    return clone(CANDIDATES[PRODUCTION_MODEL]).fit(X_df.to_numpy(), y_s.to_numpy()), list(X_df.columns)


def save_model(model, features: list[str]) -> None:
    MODEL_DIR.mkdir(exist_ok=True)
    joblib.dump({"model": model, "features": features, "sklearn_version": sklearn.__version__}, MODEL_PATH)


def main() -> None:
    X_df, y_s = load_training_frame()
    X, y = X_df.to_numpy(), y_s.to_numpy()
    print(f"Training rows after de-duplication: {len(X)} (features={X.shape[1]}, classes={len(set(y))})")

    results = {}
    for name, estimator in CANDIDATES.items():
        results[name] = evaluate(estimator, X, y)
        print(f"  {name:<20} {results[name]}")

    save_model(*fit_production_model())

    metrics = {
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "sklearn_version": sklearn.__version__,
        "production_model": PRODUCTION_MODEL,
        "dataset": {"raw_rows": 4920, "unique_rows": int(len(X)), "symptoms": int(X.shape[1]), "diseases": int(len(set(y)))},
        "cv": "Stratified 5-fold on de-duplicated rows",
        "results": results,
        "notes": [
            "The raw Training.csv repeats each row ~16 times; the original 100% accuracy came from duplicates leaking into the test split.",
            "Rows are synthetic subsets of a fixed symptom list per disease, so even de-duplicated scores are optimistic for real patients.",
        ],
    }
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"Saved {MODEL_PATH.name} and {METRICS_PATH.name}")


if __name__ == "__main__":
    main()
