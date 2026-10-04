"""Red-flag checks that run regardless of what the model predicts."""

# Symptoms that on their own warrant urgent care. Messages are shown verbatim in the UI.
RED_FLAG_SYMPTOMS = {
    "chest_pain": ("Chest pain can be a heart attack. Call 1669 if it is severe, crushing, or spreads to the arm or jaw.",
                   "เจ็บหน้าอกอาจเป็นอาการของโรคหัวใจ หากเจ็บแน่นรุนแรงหรือร้าวไปแขนหรือกราม ให้โทร 1669 ทันที"),
    "weakness_of_one_body_side": ("Sudden weakness on one side may be a stroke. Call 1669 immediately.",
                                  "อ่อนแรงครึ่งซีกทันทีอาจเป็นอาการของโรคหลอดเลือดสมอง โทร 1669 ทันที"),
    "slurred_speech": ("Sudden slurred speech may be a stroke. Call 1669 immediately.",
                       "พูดไม่ชัดทันทีอาจเป็นอาการของโรคหลอดเลือดสมอง โทร 1669 ทันที"),
    "altered_sensorium": ("Confusion or reduced consciousness needs emergency care.",
                          "สับสนหรือซึมลง ต้องได้รับการดูแลฉุกเฉิน"),
    "coma": ("Unconsciousness is an emergency. Call 1669.", "หมดสติเป็นภาวะฉุกเฉิน โทร 1669"),
    "stomach_bleeding": ("Vomiting blood or black stool needs emergency care.",
                         "อาเจียนเป็นเลือดหรือถ่ายดำ ต้องไปห้องฉุกเฉิน"),
    "blood_in_sputum": ("Coughing up blood should be checked by a doctor promptly.",
                        "ไอเป็นเลือดควรพบแพทย์โดยเร็ว"),
    "acute_liver_failure": ("Signs of liver failure need emergency care.", "อาการตับวายต้องได้รับการรักษาฉุกเฉิน"),
    "breathlessness": ("Severe shortness of breath needs urgent care.", "หายใจลำบากรุนแรงควรไปโรงพยาบาลทันที"),
    "bloody_stool": ("Blood in stool should be checked by a doctor.", "ถ่ายเป็นเลือดควรพบแพทย์"),
}

DISCLAIMER = {
    "en": "Medora is an educational tool, not a medical diagnosis. Always consult a doctor or pharmacist before taking any medication.",
    "th": "Medora เป็นเครื่องมือเพื่อการเรียนรู้ ไม่ใช่การวินิจฉัยทางการแพทย์ ควรปรึกษาแพทย์หรือเภสัชกรก่อนใช้ยาทุกครั้ง",
}


def red_flags(symptom_ids: list[str]) -> list[dict]:
    return [
        {"symptom_id": sid, "en": RED_FLAG_SYMPTOMS[sid][0], "th": RED_FLAG_SYMPTOMS[sid][1]}
        for sid in dict.fromkeys(symptom_ids)
        if sid in RED_FLAG_SYMPTOMS
    ]
