# DataLens — Intelligent Dataset Quality & Monitoring Platform

**Turn Raw Data into Reliable Data.**

DataLens is a full-stack data quality, profiling, and schema monitoring platform built with **FastAPI**, **Pandas/NumPy**, **SQLite**, and **React + Recharts**. Instead of manually writing exploratory scripts for every new CSV or Excel file, teams can upload a dataset (up to 150 MB) and instantly get an interactive quality audit, an explainable **0–100 Quality Score**, schema drift checks, and downloadable reports.

---

## Live Demo

- **Web App (Vercel):** [https://datalens-ui-rt6k.vercel.app](https://datalens-ui-rt6k.vercel.app)
- **Backend API & Swagger Docs (Render):** [https://datalens-i708.onrender.com/docs](https://datalens-i708.onrender.com/docs)

> *Note: The backend runs on Render's free tier, so the very first request after inactivity may take ~40–50 seconds to wake up.*

---

## Why DataLens?

Real-world datasets often arrive with silent issues—missing values, duplicate rows, stray strings in date/numeric columns, extreme outliers, or unexpected schema changes between pipeline runs. DataLens automates these checks in one clean workflow:

1. **Upload & Validate** (`.csv` / `.xlsx`, UTF-8 & Latin-1 fallback, up to 150 MB).
2. **Profile Every Column** (row/column counts, memory usage, missing %, unique counts, `min`/`max`/`mean`/`median`/`std`, and top categorical values).
3. **Run Automated Quality Checks**:
   - **Duplicate Detection:** Exact duplicate row count and sample row indices.
   - **Outlier Detection:** Interquartile Range (IQR) rule (`[Q1 - 1.5*IQR, Q3 + 1.5*IQR]`) across numeric columns.
   - **Type & Format Validation:** Flags stray non-numeric values or invalid dates (e.g., `"invalid_date"`) inside text columns.
4. **Compute an Explainable Quality Score (0–100)** with plain-English cleanup recommendations.
5. **Detect Schema Drift:** Compare a baseline dataset against a newer dataset to catch added columns, removed columns, and data type changes (`None` / `Low` / `High` severity).
6. **AI Data Assistant (Privacy-First):** Ask follow-up questions or request Pandas cleanup snippets. Only bounded summary metrics are sent—raw rows never leave your session. Works out of the box with a local rule-based fallback, or connect any OpenAI-compatible API (**Groq**, **OpenRouter**, or local **Ollama**).
7. **Export & Track History:** Download reports in **JSON**, **CSV**, or **Markdown**, and review past scans stored in **SQLite**.

---

## How the Quality Score (0–100) Works

Every dataset starts at **100 points**, with capped penalties deducted across four dimensions:

| Dimension | Formula | Max Penalty |
| --- | --- | --- |
| Missing Values | `missing_percentage * 1.5` | `-35` pts |
| Duplicate Rows | `duplicate_percentage * 1.2` | `-25` pts |
| Numeric Outliers | `(total_outliers / total_rows) * 100 * 0.5` | `-20` pts |
| Type / Format Issues | `(total_type_issues / total_rows) * 100 * 0.8` | `-20` pts |

**Grades:** `90–100` Excellent · `75–89` Good · `50–74` Needs Attention · `0–49` Poor

---

## Architecture

```text
React + Vite Frontend (Recharts Dashboard, Schema Drift, AI Chat, Exports)
        │  REST (HTTPS / JSON)
        ▼
FastAPI Backend (Uvicorn)
  ├── utils/file_handler.py      → CSV / Excel validation & parsing
  ├── services/profiler.py       → Dataset & column statistics
  ├── services/quality_checker.py→ Duplicates, IQR outliers, type checks, score
  ├── services/schema_comparator.py → Baseline vs New schema drift
  ├── services/ai_assistant.py   → Groq / OpenRouter / Ollama / local fallback
  └── database.py + models.py    → SQLite (SQLAlchemy) scan history
```

---

## Tech Stack

- **Frontend:** React, Vite, Recharts, Lucide Icons
- **Backend:** Python, FastAPI, Uvicorn, Pydantic
- **Data Processing:** Pandas, NumPy, openpyxl
- **Database:** SQLite + SQLAlchemy (PostgreSQL-ready via `DATABASE_URL`)

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Service health check |
| `POST` | `/api/upload` | Validate file and return 5-row preview |
| `POST` | `/api/analyze` | Full profiling, quality checks, score, and SQLite logging |
| `POST` | `/api/compare` | Compare `baseline_file` and `new_file` for schema drift |
| `GET` | `/api/history` | Fetch recent dataset scans from SQLite |
| `POST` | `/api/chat` | Ask the AI Data Assistant about a dataset summary |

---

## Local Setup

### 1. Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend runs at `http://127.0.0.1:8000` (Swagger UI at `/docs`).

*(Optional)* Copy `backend/.env.example` to `backend/.env` to configure `MAX_FILE_SIZE_MB` or an open-source/free LLM key (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`).

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## Sample Datasets

Try the synthetic files in `sample_datasets/` to see all features in action:
- `sample_datasets/sample_sales.csv` — Contains intentional missing values, a duplicate row, an invalid date, and a numeric outlier (`units_sold = 150`).
- `sample_datasets/sample_sales_v2.csv` — Compare against `sample_sales.csv` in the **Schema Drift** tab to see added, removed, and type-changed columns.
