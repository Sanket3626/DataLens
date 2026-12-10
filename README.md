# DataLens

**Analyze. Validate. Understand. Improve.**

DataLens is an intelligent dataset quality and monitoring platform. It profiles CSV and Excel files, detects quality issues, explains an interpretable score, compares schemas, and provides grounded AI assistance.

## Architecture

- `backend/` — Python and FastAPI data quality API
- `frontend/` — React dashboard
- `sample_datasets/` — safe, synthetic demo datasets

The Python analysis engine remains authoritative for findings and quality scores. The optional AI Copilot will explain bounded analysis summaries; uploaded rows are not sent to the AI provider.

## Project status

Phase 1 scaffold is in progress. Backend and frontend dependencies will be added in later phases after their purpose is explained.

## Local setup

See the phase guides in `docs/` as they are added. Backend virtual environment: `backend/.venv`.
