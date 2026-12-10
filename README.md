# DataLens

**Turn Raw Data into Reliable Data.**

DataLens is an intelligent dataset quality and monitoring platform built with **FastAPI**, **Pandas/NumPy**, **SQLite**, and **React + Recharts**. Upload any CSV or Excel (`.xlsx`) dataset to profile columns, catch missing values, duplicates, outliers, and type mismatches, compute an explainable 0–100 Quality Score, compare schemas for drift, chat with an AI Data Assistant, and export reports.

## Key Features

- **CSV & Excel Upload**: Validates and parses `.csv` and `.xlsx` files (up to 150 MB by default, configurable via `MAX_FILE_SIZE_MB`).
- **Data Profiling**: Row/column counts, memory usage, per-column missing percentages, unique counts, numeric stats (`min`, `max`, `mean`, `median`, `std`), and top categorical values.
- **Quality Analysis**:
  - Exact duplicate row detection
  - IQR-based numeric outlier detection
  - Data type / format mismatch detection (e.g., invalid dates or stray text in numeric columns)
- **Dataset Quality Score (0–100)**: Transparent weighted penalty breakdown with grades and plain-English cleanup recommendations.
- **Schema Drift Detection**: Compare a baseline dataset against a newer dataset to catch added columns, removed columns, and data type changes.
- **AI Data Assistant**: Ask questions about your dataset's quality or get Pandas cleanup snippets. Works offline with a built-in rule-based fallback, or connect any free/open-source OpenAI-compatible API (Groq, OpenRouter, or local Ollama). Only bounded summary metrics are shared—raw rows stay private.
- **Interactive Dashboard & Exports**: Recharts visualizations, SQLite-backed scan history, and downloadable **JSON**, **CSV**, and **Markdown** reports.

## Tech Stack

- **Backend**: Python, FastAPI, Uvicorn, Pandas, NumPy, openpyxl, SQLAlchemy, SQLite
- **Frontend**: React, Vite, Recharts, Lucide Icons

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

*(Optional)* Copy `backend/.env.example` to `backend/.env` and add a free Groq/OpenRouter/Ollama config for full conversational AI answers.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## API Endpoints

- `GET /health` — Service health check
- `POST /api/upload` — Quick file validation and 5-row preview
- `POST /api/analyze` — Full profiling, quality checks, score, and SQLite logging
- `POST /api/compare` — Compare `baseline_file` and `new_file` for schema drift
- `GET /api/history` — Recent dataset quality scans stored in SQLite
- `POST /api/chat` — AI Data Assistant Q&A over bounded analysis summaries

## Deployment Overview

- **Backend (Render / Railway)**:
  - Root directory: `backend`
  - Build command: `pip install -r requirements.txt`
  - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
  - Env vars: `ALLOWED_ORIGINS=https://your-frontend-url.vercel.app`, optional `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`
- **Frontend (Vercel / Netlify)**:
  - Root directory: `frontend`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Env var: `VITE_API_URL=https://your-backend-url.onrender.com`
