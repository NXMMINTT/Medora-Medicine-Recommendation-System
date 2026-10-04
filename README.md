# Medora: AI symptom checker (Thai / English)

[![CI](https://github.com/NXMMINTT/Medora-AI/actions/workflows/main_symptomsprediction.yml/badge.svg)](https://github.com/NXMMINTT/Medora-AI/actions/workflows/main_symptomsprediction.yml)

Medora takes symptoms described in everyday Thai or English, ranks the three most likely conditions, explains **why**, asks follow-up questions to narrow it down, and tells the user how urgent it is and which hospital department to visit.

**Stack:** FastAPI · scikit-learn · React 19 + TypeScript · Tailwind CSS v4 · Playwright · GitHub Actions · Docker

![Medora home page](docs/screenshots/home.png)

> ⚠️ Educational project, not a medical device. Medora never recommends medication.

---

## Features

| | |
|---|---|
| **Free-text symptom input** | "ปวดหัว ตัวร้อน คลื่นไส้" → symptom chips. A local Thai/English matcher handles negation ("ไม่มีไข้"); optionally Claude for informal phrasing, with automatic fallback. |
| **Top-3 prediction with explanations** | Per-symptom contribution bars show what drove each result. |
| **Adaptive follow-up questions** | When the top results are close, Medora asks yes/no questions that best separate them, and re-ranks in place. |
| **Red-flag safety layer** | Chest pain, one-sided weakness, etc. trigger an emergency banner with tap-to-call 1669, regardless of the model output. |
| **Condition library** | All 41 conditions, searchable, filterable by urgency, each with its own URL and typical-symptom frequencies. |
| **Check history** | Stored only in the browser (localStorage), reopen any past result. |
| **Shareable results & doctor summary** | Copy a link to a result, or print a one-page summary to bring to an appointment. |
| **Find a hospital** | Opens a Maps search for the suggested department (emergency room when urgent). |
| **Bilingual UI** | Every symptom, condition and piece of advice in Thai and English. |

| Results with explanation | Follow-up questions |
|---|---|
| ![Results](docs/screenshots/results.png) | ![Follow-up](docs/screenshots/follow-up.png) |
| **Emergency warning** | **Condition library** |
| ![Emergency](docs/screenshots/emergency.png) | ![Library](docs/screenshots/library.png) |
| **Condition detail** | **History** |
| ![Detail](docs/screenshots/disease-detail.png) | ![History](docs/screenshots/history.png) |

<p align="center"><img src="docs/screenshots/mobile-results.png" width="300" alt="Mobile results"></p>

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser · React + TypeScript"]
    UI["Pages<br/>/ · /diseases · /diseases/:id<br/>/history · /model"]
    LS[("localStorage<br/>history, language")]
    UI --- LS
  end

  subgraph Server["FastAPI"]
    API["/api router<br/>Pydantic schemas → OpenAPI"]
    Parser["symptom_parser<br/>local matcher / Claude"]
    Pred["predictor<br/>top-k · explanations · follow-ups"]
    Safety["safety<br/>red flags · disclaimer"]
    KB["knowledge<br/>raw CSV + curated Thai data"]
    API --> Parser & Pred & Safety
    Pred --> KB
    Parser --> KB
  end

  Model[("model.joblib<br/>logistic regression")]
  Claude(["Claude API<br/>(optional)"])

  UI -- "JSON /api/*" --> API
  Pred --> Model
  Parser -. "if ANTHROPIC_API_KEY" .-> Claude
```

The same FastAPI process serves the API and the built React app, so a single container deploys everything. Client-side routes (`/diseases/dengue`, …) fall back to `index.html`; unknown `/api/*` paths return a real 404.

---

## Engineering decisions worth mentioning

**Found and fixed data leakage.** The original version reported 100% accuracy. The training CSV has 4,920 rows but only 304 are unique, so test rows were duplicates of training rows. Medora de-duplicates first and evaluates with stratified 5-fold CV plus a harder "partial symptoms" test that hides half of each case's symptoms, which is closer to how real users report them:

| Model | All symptoms (top-1) | Half the symptoms (top-1) | Half the symptoms (top-3) |
|---|---|---|---|
| **Logistic Regression** (shipped) | 100% | **92.8%** | **99.0%** |
| Random Forest | 100% | 87.2% | 97.7% |
| Linear SVC (original) | 82.6% | 82.9% | 98.4% |
| Bernoulli NB | 97.7% | 79.3% | 95.7% |

Logistic regression also makes explanations exact: with binary inputs, each coefficient *is* the symptom's contribution.

**Deterministic follow-up questions.** E2E tests caught questions changing between server restarts. Two symptoms that always co-occur had identical scores, and the winner depended on Python's randomised `set` order. Ties now break by clinical severity, then id, and a regression test runs the selection under different `PYTHONHASHSEED`s.

**Privacy by design.** Shared result links keep symptoms in the URL **hash**, which browsers never send to the server, so health data stays out of server and proxy logs. History never leaves the browser. The Maps link carries only the department name.

**Safety over accuracy theatre.** The source dataset's medication column was wrong for several diseases, so medication advice was removed entirely. Red flags are rule-based and independent of the model. The UI shows percentages relative to the top 3 and says so, because raw probabilities over 41 classes look misleadingly low.

**Clean data boundary.** Raw Kaggle CSVs are never edited. Misspellings ("Peptic ulcer diseae", "spotting_ urination") are normalised in one place (`knowledge.py`), and all Thai content lives in reviewable JSON under `backend/data/curated/`.

---

## Testing

| Layer | Tool | What it covers |
|---|---|---|
| Unit / API | pytest (25 tests) | data integrity, de-duplication, every endpoint, follow-up logic, red flags, demo examples, determinism |
| End-to-end | Playwright (9 scenarios × desktop + Pixel 7) | demo flow, Thai free text, follow-up answers, emergency, library → detail → check, history, language switch, 404 |
| Static | `tsc` | strict TypeScript across app and tests |

CI (GitHub Actions) runs backend tests and the frontend build in parallel, then E2E against the real server, and deploys only from `main` after everything passes.

---

## Run locally

Requirements: Python 3.11+, Node 20+.

```bash
# Backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements-dev.txt

# Frontend
cd frontend
npm install
npm run build                     # FastAPI serves frontend/dist

# Start
cd ../backend
uvicorn app.main:app --reload   # http://127.0.0.1:8000  ·  API docs: /docs
```

For frontend development with hot reload, run `npm run dev` in `frontend/` as well and open http://localhost:5173 (it proxies `/api` to port 8000).

Optional: set `ANTHROPIC_API_KEY` (see [.env.example](.env.example)) to let Claude parse free-text symptoms.

### Tests

```bash
cd backend && pytest -q
cd frontend && npm run typecheck
cd frontend && PYTHON=<path to venv python> npx playwright test
```

### Retrain the model

```bash
cd backend && python -m app.ml.train   # prints the comparison table, writes models/
```

---

## API

Interactive docs at `/docs` (generated from the Pydantic schemas).

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | status, version, whether Claude parsing is enabled |
| `GET` | `/api/symptoms` | 131 symptoms with Thai/English names, aliases, severity |
| `POST` | `/api/parse` | free text → symptom ids |
| `POST` | `/api/predict` | symptoms (+ denied) → top 3, explanations, follow-ups, red flags |
| `GET` | `/api/diseases?q=&urgency=` | searchable condition list |
| `GET` | `/api/diseases/{id}` | condition detail with typical symptoms |
| `GET` | `/api/model` | evaluation metrics |

---

## Project structure

```
backend/
  data/raw/            original Kaggle CSVs (untouched)
  data/curated/        Thai names, aliases, urgency, departments, advice translations
  models/              trained model + evaluation metrics
  app/
    main.py            FastAPI app, router wiring, serves the built frontend
    core/config.py     version, file paths, environment settings
    routers/           meta, symptoms, diseases, predict endpoints
    schemas/           Pydantic request/response models
    services/
      knowledge.py       normalises raw + curated data
      predictor.py       top-k, explanations, follow-up questions
      symptom_parser.py  local matcher + optional Claude
      safety.py          red flags and disclaimer
    utils/mappers.py   knowledge records → API responses
    ml/train.py        model comparison and training
  tests/
frontend/
  src/pages/           Home, Diseases, DiseaseDetail, History, Model, NotFound
  src/components/      Layout, SymptomInput, Results, CommonConditions, …
  e2e/                 Playwright tests
docs/screenshots/      README images (npm run screenshots)
Dockerfile             single image: build frontend, serve with FastAPI
```

## Deploy

- **Docker:** `docker build -t medora . && docker run -p 8000:8000 medora`
- **Azure App Service:** the CI workflow deploys `main` automatically (startup command `sh startup.sh`).

## Limitations

The dataset is synthetic (a public Kaggle disease–symptom set), not patient records, so real-world accuracy will be lower than the table above. It covers 41 conditions and misses several common in Thailand (influenza, COVID-19, leptospirosis, scrub typhus).

---

## สรุปภาษาไทย

Medora คือเว็บตรวจเช็กอาการเบื้องต้น รองรับภาษาไทยและอังกฤษ ผู้ใช้พิมพ์อาการเป็นภาษาพูดได้ ระบบจะแสดง 3 โรคที่เป็นไปได้พร้อมเหตุผล ถามคำถามเพิ่มเมื่อผลยังไม่ชัด เตือนเมื่อพบอาการฉุกเฉิน แนะนำแผนกที่ควรไปพบแพทย์ และพิมพ์สรุปผลไปให้แพทย์ดูได้ เป็นโปรเจกต์เพื่อการเรียนรู้ ไม่ใช่การวินิจฉัยทางการแพทย์ และไม่แนะนำยา
