# Medora: ตรวจเช็กอาการเบื้องต้นด้วย AI

Medora รับอาการที่ผู้ใช้เล่า (ภาษาไทยหรืออังกฤษ) แล้วบอก **3 โรคที่เป็นไปได้มากที่สุด** พร้อม:

- **เหตุผล**: อาการไหนทำให้โมเดลคิดว่าเป็นโรคนี้
- **ระดับความเร่งด่วน** และ **แผนกที่ควรไปพบแพทย์**
- **ข้อควรปฏิบัติ อาหาร และการใช้ชีวิต** เป็นภาษาไทยและอังกฤษ
- **ระบบเตือนอาการฉุกเฉิน** เช่น เจ็บหน้าอก หรืออ่อนแรงครึ่งซีก แนะนำให้โทร 1669 ทันที ไม่ว่าโมเดลจะทายว่าเป็นโรคอะไร

> ⚠️ Medora เป็นเครื่องมือเพื่อการเรียนรู้ ไม่ใช่การวินิจฉัยทางการแพทย์ และตั้งใจไม่แนะนำยา

## สิ่งที่เปลี่ยนจากเวอร์ชันแรก

| | v1 | v2 |
|---|---|---|
| ความแม่นยำที่รายงาน | 100% (ทดสอบด้วยแถวซ้ำ) | 92.8% top-1 / 99.0% top-3 เมื่อบอกอาการแค่ครึ่งเดียว (5-fold CV หลังลบแถวซ้ำ) |
| โมเดล | SVC ทายโรคเดียว | Logistic Regression ทาย top 3 พร้อมเหตุผล |
| ภาษา | อังกฤษ | ไทย + อังกฤษ |
| การป้อนอาการ | เลือกจากรายการ | พิมพ์เป็นภาษาพูดได้ หรือค้นหาจากรายการ |
| การแนะนำยา | มี (บางโรคข้อมูลผิด) | ไม่มี ให้คำแนะนำในการดูแลตัวเองและแผนกที่ควรไปแทน |
| Stack | Flask + Jinja | FastAPI + React (Vite, TypeScript, Tailwind) |

ไฟล์ `Training.csv` มี 4,920 แถว แต่ไม่ซ้ำกันแค่ 304 แถว v1 เลยทดสอบกับข้อมูลที่โมเดลเคยเห็นแล้ว ตอนนี้ลบแถวซ้ำก่อนประเมิน และวัดผลอีกแบบด้วยการซ่อนอาการไปครึ่งหนึ่ง เพื่อให้ใกล้เคียงผู้ใช้จริงที่มักบอกอาการไม่ครบ ตัวเลขทั้งหมดดูได้ที่หน้า "เกี่ยวกับโมเดล" หรือ [backend/models/metrics.json](backend/models/metrics.json)

## โครงสร้างโปรเจกต์

```
backend/
  data/raw/          CSV ต้นฉบับจาก Kaggle (ไม่แก้ไข)
  data/curated/      ข้อมูลที่เขียนเอง: ชื่อไทย คำพ้อง ความเร่งด่วน แผนก คำแปลคำแนะนำ
  medora/
    knowledge.py     รวม raw + curated เป็นข้อมูลที่สะอาด (แก้ชื่อที่สะกดผิด/ซ้ำ)
    train.py         เปรียบเทียบโมเดล + เทรน -> models/
    predictor.py     ทาย top-k พร้อมคะแนนของแต่ละอาการ
    symptom_parser.py  แปลงข้อความเป็นรายการอาการ (ตัวจับคู่ในเครื่อง หรือ Claude)
    safety.py        อาการฉุกเฉิน + ข้อความ disclaimer
    api.py           FastAPI
  tests/
frontend/            React + Vite + Tailwind
notebooks/           notebook เดิมจาก v1 (เก็บไว้อ้างอิง)
```

## รันบนเครื่อง

```bash
# Backend
python -m venv .venv
.venv/Scripts/activate          # macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements-dev.txt
cd backend
python -m medora.train          # เทรนใหม่และพิมพ์ตารางเปรียบเทียบโมเดล
pytest -q
uvicorn medora.api:app --reload # http://127.0.0.1:8000/docs

# Frontend (อีก terminal)
cd frontend
npm install
npm run dev                     # http://localhost:5173 (proxy /api ไปที่ :8000)
```

ถ้ารัน `npm run build` แล้ว FastAPI จะเสิร์ฟหน้าเว็บที่ `/` ให้เอง ไม่ต้องรัน Vite แยก

### ใช้ Claude ช่วยแปลงข้อความ (ไม่บังคับ)

ตั้งค่า `ANTHROPIC_API_KEY` (ดู [.env.example](.env.example)) แล้ว `/api/parse` จะใช้ Claude แปลงข้อความภาษาพูดเป็นรายการอาการ ซึ่งเข้าใจสำนวนที่ไม่อยู่ในพจนานุกรมได้ดีกว่า ถ้าไม่ตั้งค่า หรือเรียก Claude ไม่สำเร็จ ระบบจะกลับไปใช้ตัวจับคู่ในเครื่องเอง

## Deploy

- **Azure App Service:** GitHub Actions ([workflow](.github/workflows/main_symptomsprediction.yml)) จะเทรนโมเดล รัน test และ build frontend ทุกครั้งที่ push แล้ว deploy เมื่อ push ขึ้น `main` โดยตั้ง startup command เป็น `sh startup.sh`
- **Docker:** `docker build -t medora . && docker run -p 8000:8000 medora`

## API

| Method | Path | ใช้ทำอะไร |
|---|---|---|
| GET | `/api/symptoms` | รายการอาการทั้งหมด (ไทย/อังกฤษ/คำพ้อง) |
| POST | `/api/parse` | `{"text": "ปวดหัว ตัวร้อน"}` -> รหัสอาการ |
| POST | `/api/predict` | `{"symptoms": ["headache", "high_fever"]}` -> 3 โรค + เหตุผล + อาการฉุกเฉิน |
| GET | `/api/diseases/{id}` | ข้อมูลของโรค |
| GET | `/api/model` | ผลการประเมินโมเดล |

## ข้อมูล

ชุดข้อมูลมาจากชุดข้อมูลสาธารณะ disease-symptom บน Kaggle เป็นข้อมูลสังเคราะห์ ไม่ใช่เวชระเบียนผู้ป่วยจริง คำแปลภาษาไทย ความเร่งด่วน และแผนกที่แนะนำ อยู่ใน `backend/data/curated/` ส่วนคำแนะนำด้านยาจากชุดข้อมูลเดิมถูกตัดออกโดยตั้งใจ
