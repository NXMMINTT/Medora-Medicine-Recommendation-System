import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.knowledge import load_knowledge, load_training_frame
from app.services.symptom_parser import LocalMatcher

client = TestClient(app)


def test_knowledge_is_complete():
    kb = load_knowledge()
    assert len(kb.symptoms) == 131
    assert len(kb.diseases) == 41
    for d in kb.diseases.values():
        assert d.th and d.description_th
        assert d.precautions, d.id


def test_training_data_is_deduplicated():
    X, y = load_training_frame()
    assert len(X) == 304
    assert not X.assign(y=y).duplicated().any()


def test_symptoms_endpoint():
    res = client.get("/api/symptoms")
    assert res.status_code == 200
    assert {"id", "name", "severity"} <= res.json()[0].keys()


def test_predict_returns_top3_with_explanations():
    res = client.post("/api/predict", json={"symptoms": ["itching", "skin_rash", "nodal_skin_eruptions", "dischromic_patches"]})
    body = res.json()
    assert res.status_code == 200
    assert body["predictions"][0]["id"] == "fungal_infection"
    assert len(body["predictions"]) == 3
    assert body["predictions"][0]["contributions"]
    assert body["disclaimer"]["th"]


def test_predict_flags_emergencies():
    res = client.post("/api/predict", json={"symptoms": ["chest_pain", "breathlessness", "sweating", "vomiting"]})
    body = res.json()
    assert body["predictions"][0]["id"] == "heart_attack"
    assert body["predictions"][0]["urgency"] == "emergency"
    assert {f["symptom_id"] for f in body["red_flags"]} == {"chest_pain", "breathlessness"}


@pytest.mark.parametrize("payload", [{"symptoms": []}, {"symptoms": ["not_a_symptom"]}])
def test_predict_rejects_bad_input(payload):
    assert client.post("/api/predict", json=payload).status_code == 422


@pytest.mark.parametrize(
    "text,expected",
    [
        ("ปวดหัว ตัวร้อนมาก คลื่นไส้", ["headache", "high_fever", "nausea"]),
        ("ไอ มีเสมหะ ไม่มีไข้", ["cough", "phlegm"]),
        ("itching and skin rash", ["itching", "skin_rash"]),
    ],
)
def test_local_matcher(text, expected):
    assert LocalMatcher(load_knowledge()).parse(text) == expected


def test_predict_returns_follow_up_questions():
    symptoms = ["headache", "nausea"]
    body = client.post("/api/predict", json={"symptoms": symptoms}).json()
    questions = body["follow_up"]
    top_ids = {p["id"] for p in body["predictions"]}
    assert 1 <= len(questions) <= 3
    assert {q["disease_id"] for q in questions} <= top_ids
    assert not {q["symptom_id"] for q in questions} & set(symptoms)


def test_follow_up_skips_denied_symptoms():
    first = client.post("/api/predict", json={"symptoms": ["headache", "nausea"]}).json()["follow_up"]
    denied = [q["symptom_id"] for q in first]
    again = client.post("/api/predict", json={"symptoms": ["headache", "nausea"], "denied": denied}).json()["follow_up"]
    assert not {q["symptom_id"] for q in again} & set(denied)


def test_answering_follow_up_yes_sharpens_prediction():
    base = client.post("/api/predict", json={"symptoms": ["headache", "nausea"]}).json()
    question = base["follow_up"][0]
    after = client.post("/api/predict", json={"symptoms": ["headache", "nausea", question["symptom_id"]]}).json()
    assert after["predictions"][0]["id"] == question["disease_id"]
    assert after["predictions"][0]["probability"] > base["predictions"][0]["probability"]


def test_health_reports_version():
    body = client.get("/api/health").json()
    assert body["status"] == "ok" and body["version"]


def test_list_diseases_supports_search_and_filter():
    all_items = client.get("/api/diseases").json()
    assert len(all_items) == 41
    assert [d["id"] for d in client.get("/api/diseases", params={"q": "ไข้เลือด"}).json()] == ["dengue"]
    emergencies = client.get("/api/diseases", params={"urgency": "emergency"}).json()
    assert emergencies and all(d["urgency"] == "emergency" for d in emergencies)
    assert client.get("/api/diseases", params={"urgency": "nope"}).status_code == 422


def test_disease_detail_has_typical_symptoms():
    body = client.get("/api/diseases/dengue").json()
    ids = [s["symptom_id"] for s in body["typical_symptoms"]]
    assert "high_fever" in ids
    assert client.get("/api/diseases/not_real").status_code == 404


def test_unknown_api_path_is_404_not_spa():
    assert client.get("/api/does-not-exist").status_code == 404


# Keep in sync with EXAMPLES in frontend/src/pages/HomePage.tsx: each demo must land on its disease.
DEMO_EXAMPLES = {
    "dengue": ["high_fever", "pain_behind_the_eyes", "joint_pain", "red_spots_over_body", "nausea"],
    "allergy": ["continuous_sneezing", "shivering", "chills", "watering_from_eyes"],
    "migraine": ["headache", "blurred_and_distorted_vision", "acidity", "indigestion"],
    "urinary_tract_infection": ["burning_micturition", "bladder_discomfort", "foul_smell_of_urine", "continuous_feel_of_urine"],
    "gerd": ["stomach_pain", "acidity", "ulcers_on_tongue", "vomiting", "cough"],
    "heart_attack": ["vomiting", "breathlessness", "sweating", "chest_pain"],
}


@pytest.mark.parametrize("disease,symptoms", DEMO_EXAMPLES.items())
def test_demo_examples_predict_their_disease(disease, symptoms):
    body = client.post("/api/predict", json={"symptoms": symptoms}).json()
    assert body["predictions"][0]["id"] == disease


def test_follow_up_is_deterministic_across_processes():
    import os
    import subprocess
    import sys

    code = (
        "from app.services.predictor import load_predictor;"
        "p=load_predictor();"
        "print([q.symptom_id for q in p.follow_up(['headache','nausea'],[],"
        "['vertigo_bppv','paralysis_brain_hemorrhage','hypertension'])])"
    )
    outputs = {
        subprocess.run(
            [sys.executable, "-c", code], capture_output=True, text=True, check=True,
            env={**os.environ, "PYTHONHASHSEED": str(seed)},
        ).stdout
        for seed in (1, 2, 3)
    }
    assert len(outputs) == 1, outputs


def test_no_follow_up_once_result_is_clear():
    body = client.post("/api/predict", json={"symptoms": DEMO_EXAMPLES["allergy"]}).json()
    assert body["predictions"][0]["relative_score"] >= 0.8
    assert body["follow_up"] == []
