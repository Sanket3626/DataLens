# DataLens — Dataset Quality & Schema Monitoring Platform

**Turn Raw Data into Reliable Data.**

DataLens is a full-stack web application that automates dataset profiling, quality validation, scoring, schema drift detection, and one-click cleaning for CSV and Excel files.

**Live App:** [https://datalens-ui-rt6k.vercel.app](https://datalens-ui-rt6k.vercel.app)

> *Note: The backend is hosted on Render's free tier, so the first request after inactivity may take ~40–50 seconds to wake up.*

---

## Step-by-Step: How DataLens Works

1. **Upload Dataset:** Drop any `.csv` or `.xlsx` file (up to 150 MB). The backend validates the file format, handles UTF-8/Latin-1 encodings, and loads it in memory.
2. **Data Profiling:** Extracts row/column counts, memory footprint, missing value percentages, unique counts, summary statistics (`min`, `max`, `mean`, `median`, `std`), and top categorical values.
3. **Quality Checks:**
   - **Duplicate Detection:** Finds exact duplicate rows and sample row indices.
   - **Outlier Detection:** Flags extreme numeric values using the Interquartile Range (IQR) rule (`[Q1 - 1.5*IQR, Q3 + 1.5*IQR]`).
   - **Type & Format Validation:** Catches invalid dates or stray text values inside numeric-like text columns.
4. **Quality Score (0–100):** Computes an explainable score with capped penalties across missingness, duplicates, outliers, and type mismatches, paired with plain-English recommendations.
5. **Auto-Clean & Export:** Click **Download Cleaned CSV** to drop duplicates, impute missing values (median for numbers, `"Unknown"` for text), and clip outliers—or export reports in **JSON**, **CSV**, or **Markdown**.
6. **Schema Drift & History:** Compare a baseline dataset against a new version to spot added, removed, or type-changed columns, and track past scans in SQLite.
7. **AI Data Assistant:** Ask follow-up questions or get Pandas cleanup snippets over bounded summary metrics (raw rows stay private).

---

## Tech Stack & Why We Used Each Tool

| Layer | Technology | Why It Was Chosen |
| --- | --- | --- |
| **Frontend** | React, Vite, Recharts, Lucide Icons | Fast component-based UI and responsive charts for missing values and score penalties. |
| **Backend** | Python, FastAPI, Uvicorn | High-performance REST APIs with automatic request validation and interactive `/docs`. |
| **Data Engine** | Pandas, NumPy, openpyxl | Reliable tabular profiling, IQR outlier math, and `.csv`/`.xlsx` parsing. |
| **Database** | SQLite + SQLAlchemy | Lightweight persistent scan history out of the box, ready to switch to PostgreSQL via `DATABASE_URL`. |
| **AI Assistant** | OpenAI-compatible REST (Groq / OpenRouter / Ollama) | Optional conversational Q&A over dataset summaries, with a built-in rule-based fallback. |

---

## Who Benefits & How Companies Use It

- **Data Analysts & BI Teams:** Catch missing values, duplicates, and broken dates in vendor or client spreadsheets before building dashboards.
- **Data & ML Engineers:** Validate training/ingestion datasets quickly and detect **schema drift** (removed columns or changed types) before an ETL pipeline or model fails in production.
- **Startups & Operations Teams:** Give non-technical teammates a self-serve tool to audit and auto-clean exports in seconds without writing Python scripts.

---

## Quality Score Formula

Every dataset starts at **100**, with capped deductions across four dimensions:

- **Missing Values:** `missing_percentage × 1.5` (max `-35`)
- **Duplicate Rows:** `duplicate_percentage × 1.2` (max `-25`)
- **Numeric Outliers:** `(total_outliers / total_rows) × 100 × 0.5` (max `-20`)
- **Type Issues:** `(total_type_issues / total_rows) × 100 × 0.8` (max `-20`)

**Grades:** `90–100` Excellent · `75–89` Good · `50–74` Needs Attention · `0–49` Poor

---

## Future Improvements

- **PostgreSQL & Cloud Storage:** Migrate scan history to managed PostgreSQL and support direct S3/GCS bucket imports.
- **Scheduled Pipeline Monitoring:** Add cron/webhook checks to alert teams on Slack or email when schema drift or quality drops occur.
- **Custom Validation Rules:** Let teams define domain-specific constraints (e.g., allowed ranges, regex patterns, non-null required columns).
- **Large-Scale Processing:** Integrate Polars or DuckDB for multi-gigabyte datasets beyond in-memory Pandas limits.
- **Authentication & Workspaces:** Add user accounts so teams can manage shared baselines and private audit logs.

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

*(Optional)* Copy `backend/.env.example` to `backend/.env` to set `AI_API_KEY` (Groq/OpenRouter) or `MAX_FILE_SIZE_MB`.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Sample datasets for testing are included in `sample_datasets/`.
