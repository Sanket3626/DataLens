# DataLens Design

## Intent
Build a resume-ready dataset quality and monitoring web application that helps analysts and small teams find common CSV/Excel data issues quickly, understand dataset health, compare schemas, and export a useful report.

## Goals
- Upload CSV and Excel files and profile row/column counts, missing values, duplicates, types, and numerical outliers.
- Explain a repeatable 0–100 quality score and show the metrics in an interactive dashboard.
- Compare two dataset schemas and report added, removed, and changed columns.
- Add an optional AI Data Quality Copilot that explains deterministic analysis results and suggests next steps.
- Provide a downloadable data quality report and maintain upload history.
- Publish the source on GitHub and deploy a usable public version.

## Non-goals
- Automatic correction or rewriting of the uploaded dataset in the first release.
- User accounts, team permissions, or enterprise-scale storage.
- Production guarantees for arbitrarily large files or sensitive data.
- Retrieval-augmented generation, LangChain orchestration, or AI-generated quality scores.

## Constraints
- Frontend: React, JavaScript, HTML, CSS, Recharts.
- Backend: Python, FastAPI, Pandas, NumPy.
- Persistence: SQLAlchemy with SQLite initially; PostgreSQL migration can follow later.
- Workspace started empty. Local prerequisites found: Python 3.13.2, Node 22.23.2, npm 10.9.8, Git 2.53.0.
- Deployment providers and GitHub account/repository details are not yet known; choose a deployment route compatible with separately hosted frontend and API, and configure secrets only through provider settings.
- Files are user-supplied input: enforce supported extensions and size limits, avoid executing uploaded content, and do not expose local file paths.

## Approaches
1. **React + FastAPI monorepo (selected):** Keep frontend and backend in one repository, deploy them as separate services. This follows the requested stack and demonstrates full-stack/API skills; it needs two deployment targets and CORS configuration.
2. **Single Streamlit application:** Faster to build and deploy, but replaces the requested React interface and provides less evidence of frontend/API integration.
3. **React with a hosted serverless backend:** Can simplify hosting, but moves away from the requested Python/FastAPI data-processing stack.

## Chosen direction
Use the React + FastAPI monorepo, SQLite persistence, and the requested product modules. Build the work in phases: repository scaffold; API and upload; profiling and quality checks; score; schema drift; dashboard and reports; then database polish, AI Copilot integration, verification, GitHub push, and deployment.

## AI Copilot
- Provide dataset summary, quality-score explanation, and prioritized improvement suggestions grounded in the actual analysis output.
- The Python engine remains authoritative for profiling, validation, outliers, schema drift, and score calculations.
- Use a direct provider API through a small adapter; omit RAG and LangChain until there is a need to retrieve user policy documents or orchestrate more complex workflows.
- Add the Copilot after core analysis and dashboard work so DataLens remains useful without an AI key.

## Builder decisions
- Preserve original uploaded files only as long as needed for analysis; persist report metadata and summaries rather than raw datasets by default.
- Define and document how each quality metric and score is calculated.
- Use a configurable upload size limit and reject unsupported or malformed files with clear errors.
- Data type validation is automatic inference with mixed or unparseable values flagged; users do not provide a schema in the first release.
- The AI Copilot receives only bounded, structured analysis summaries and issue metadata, never raw rows or uploaded files. It cannot alter findings or scores.
- Keep AI optional and provider-independent behind a FastAPI service adapter; without configured credentials, all core analysis and reporting still work.
- Keep the UI focused on a polished dashboard, sample/demo path, upload flow, and comparison/report actions.

