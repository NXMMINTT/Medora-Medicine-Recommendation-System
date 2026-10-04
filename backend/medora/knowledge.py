"""Loads the raw Kaggle CSVs plus the curated Thai/English data into one clean knowledge base.

The raw CSVs have inconsistent spellings ("spotting_ urination", "Diabetes ", "Peptic ulcer diseae", ...).
Everything is normalised here to stable ids, so the rest of the app never touches raw names.
"""

import ast
import json
import re
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
RAW_DIR = DATA_DIR / "raw"
CURATED_DIR = DATA_DIR / "curated"

# Raw Training.csv column -> canonical symptom id.
# "fluid_overload" exists twice in the raw data; the first copy is all zeros, the ".1" copy is the real one.
RAW_SYMPTOM_FIXES = {
    "spotting_ urination": "spotting_urination",
    "foul_smell_of urine": "foul_smell_of_urine",
    "dischromic _patches": "dischromic_patches",
    "toxic_look_(typhos)": "toxic_look_typhos",
    "fluid_overload.1": "fluid_overload",
}
DROPPED_RAW_COLUMNS = {"fluid_overload", "prognosis"}


def _loose_key(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())


@dataclass(frozen=True)
class Symptom:
    id: str
    en: str
    th: str
    aliases_th: tuple[str, ...]
    severity: int


@dataclass(frozen=True)
class Advice:
    en: str
    th: str


@dataclass(frozen=True)
class Disease:
    id: str
    en: str
    th: str
    description_en: str
    description_th: str
    urgency: str
    department_en: str
    department_th: str
    precautions: tuple[Advice, ...]
    diet: tuple[Advice, ...]
    lifestyle: tuple[Advice, ...]


@dataclass
class Knowledge:
    symptoms: dict[str, Symptom]
    diseases: dict[str, Disease]
    raw_disease_to_id: dict[str, str] = field(repr=False)

    @property
    def symptom_ids(self) -> list[str]:
        return list(self.symptoms)

    def disease_id(self, raw_name: str) -> str:
        return self.raw_disease_to_id[raw_name.strip()]


def canonical_symptom_columns(raw_columns) -> dict[str, str]:
    """Map raw Training.csv columns to canonical symptom ids (skipping label / duplicate columns)."""
    return {
        col: RAW_SYMPTOM_FIXES.get(col, col)
        for col in raw_columns
        if col not in DROPPED_RAW_COLUMNS
    }


def _read_json(name: str) -> dict:
    data = json.loads((CURATED_DIR / name).read_text(encoding="utf-8"))
    data.pop("_comment", None)
    return data


def _translate(items, table: dict, kind: str) -> tuple[Advice, ...]:
    """Translate raw advice phrases via the curated table, dropping nulls and duplicates."""
    out: list[Advice] = []
    seen = set()
    for item in items:
        key = str(item).strip().lower()
        if not key or key == "nan":
            continue
        if key not in table:
            raise KeyError(f"No curated {kind} entry for raw phrase {item!r}")
        entry = table[key]
        if entry is None or entry[1] in seen:
            continue
        seen.add(entry[1])
        out.append(Advice(en=entry[0], th=entry[1]))
    return tuple(out)


@lru_cache(maxsize=1)
def load_knowledge() -> Knowledge:
    symptoms_th = _read_json("symptoms_th.json")
    curated_diseases = _read_json("diseases.json")
    phrases = _read_json("phrases.json")

    # --- symptoms -------------------------------------------------------
    raw_columns = pd.read_csv(RAW_DIR / "Training.csv", nrows=0).columns
    symptom_ids = list(canonical_symptom_columns(raw_columns).values())

    severity_raw = pd.read_csv(RAW_DIR / "Symptom-severity.csv")
    severity = {}
    for row in severity_raw.itertuples():
        key = _loose_key(row.Symptom)
        severity[key] = max(severity.get(key, 0), int(row.weight))

    missing = set(symptom_ids) - set(symptoms_th)
    if missing:
        raise KeyError(f"Missing Thai translation for symptoms: {sorted(missing)}")

    symptoms = {
        sid: Symptom(
            id=sid,
            en=sid.replace("_", " ").strip().capitalize(),
            th=symptoms_th[sid]["th"],
            aliases_th=tuple(symptoms_th[sid].get("aliases", [])),
            severity=severity.get(_loose_key(sid), 3),
        )
        for sid in symptom_ids
    }

    # --- diseases -------------------------------------------------------
    raw_to_id = {}
    for did, meta in curated_diseases.items():
        for raw in meta["raw_names"]:
            raw_to_id[raw.strip()] = did

    def by_disease(df: pd.DataFrame, col: str) -> dict[str, pd.DataFrame]:
        df = df.copy()
        df["_id"] = df[col].map(lambda n: raw_to_id[str(n).strip()])
        return {did: g for did, g in df.groupby("_id")}

    descriptions = by_disease(pd.read_csv(RAW_DIR / "description.csv"), "Disease")
    precautions = by_disease(pd.read_csv(RAW_DIR / "precautions_df.csv"), "Disease")
    diets = by_disease(pd.read_csv(RAW_DIR / "diets.csv"), "Disease")
    workouts = by_disease(pd.read_csv(RAW_DIR / "workout_df.csv"), "disease")

    diseases = {}
    for did, meta in curated_diseases.items():
        prec_cols = [c for c in precautions[did].columns if c.startswith("Precaution_")]
        diet_items = [x for v in diets[did]["Diet"] for x in ast.literal_eval(v)]
        diseases[did] = Disease(
            id=did,
            en=meta["en"],
            th=meta["th"],
            description_en=descriptions[did]["Description"].iloc[0].strip(),
            description_th=meta["description_th"],
            urgency=meta["urgency"],
            department_en=meta["department"]["en"],
            department_th=meta["department"]["th"],
            precautions=_translate(precautions[did][prec_cols].values.ravel(), phrases["precautions"], "precaution"),
            diet=_translate(diet_items, phrases["diets"], "diet"),
            lifestyle=_translate(workouts[did]["workout"], phrases["lifestyle"], "lifestyle"),
        )

    return Knowledge(symptoms=symptoms, diseases=diseases, raw_disease_to_id=raw_to_id)


@lru_cache(maxsize=1)
def typical_symptoms(min_share: float = 0.3) -> dict[str, list[tuple[str, float]]]:
    """For each disease, symptoms present in at least `min_share` of its training rows, most common first."""
    X, y = load_training_frame()
    out = {}
    for disease, rows in X.groupby(y):
        share = rows.mean()
        share = share[share >= min_share].sort_values(ascending=False)
        out[str(disease)] = [(sid, round(float(v), 2)) for sid, v in share.items()]
    return out


def load_training_frame() -> tuple[pd.DataFrame, pd.Series]:
    """Training.csv with canonical symptom columns and disease ids, exact duplicate rows removed.

    The raw file has 4,920 rows but only 304 are unique. Evaluating on the duplicated
    file leaks test rows into training, which is why the original notebook reported 100%.
    """
    kb = load_knowledge()
    raw = pd.read_csv(RAW_DIR / "Training.csv")
    mapping = canonical_symptom_columns(raw.columns)
    X = raw[list(mapping)].rename(columns=mapping)[kb.symptom_ids].astype("int8").copy()
    y = raw["prognosis"].map(kb.disease_id)
    frame = X.assign(_label=y).drop_duplicates().reset_index(drop=True)
    return frame.drop(columns="_label"), frame["_label"]
