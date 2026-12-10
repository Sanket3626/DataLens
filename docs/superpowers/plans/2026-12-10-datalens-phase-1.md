# DataLens Phase 1: Project Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a clean DataLens monorepo scaffold and isolated Python environment, ready for backend and frontend modules without installing application dependencies yet.

**Architecture:** Keep `backend/` and `frontend/` as separate applications under one Git repository. Backend package directories separate routes, services, and utilities; the frontend reserves focused areas for components, pages, and API services.

**Tech Stack:** Python 3.13.2, Node.js 22.23.2, npm 10.9.8, Git 2.53.0, Python `venv`; no app libraries in Phase 1.

**Spec:** `docs/superpowers/specs/2026-12-10-datalens-design.md`

## Global Constraints

- Frontend: React, JavaScript, HTML, CSS, Recharts.
- Backend: Python, FastAPI, Pandas, NumPy.
- Persistence: SQLAlchemy with SQLite initially; PostgreSQL migration can follow later.
- Data type validation is automatic inference with mixed or unparseable values flagged; users do not provide a schema in the first release.
- The AI Copilot receives only bounded, structured analysis summaries and issue metadata, never raw rows or uploaded files. It cannot alter findings or scores.
- Keep AI optional and provider-independent behind a FastAPI service adapter; without configured credentials, all core analysis and reporting still work.

## Review Focus

- A fresh checkout may have no application libraries installed; Phase 1 must verify the scaffold without requiring them.
- Windows PowerShell activation policy may prevent activating the venv; use the environment's Python executable directly as a fallback.
- The `.venv` must not be tracked by Git; verify ignore behavior before the initial commit.
- Future uploads and generated reports must not be accidentally committed; ignore those runtime artifacts from the outset.
- Keep the approved design and plan documents in the repository and make sure their contents remain readable UTF-8.

---

### Task 1: Create and verify the monorepo scaffold

**Files:**
- Create: `.gitignore`
- Create: `README.md`
- Create: `backend/requirements.txt`
- Create: `backend/app/__init__.py`
- Create: `backend/app/routes/.gitkeep`
- Create: `backend/app/services/.gitkeep`
- Create: `backend/app/utils/.gitkeep`
- Create: `frontend/src/components/.gitkeep`
- Create: `frontend/src/pages/.gitkeep`
- Create: `frontend/src/services/.gitkeep`
- Create: `sample_datasets/.gitkeep`
- Test: structural PowerShell smoke check (no app libraries required)

**Interfaces:**
- Produces: a root `DataLens/` repository with separated backend/frontend directories; an empty `backend/requirements.txt` reserved for the next concept-led dependency step; and a README that explains the product, architecture, and current setup status.

- [ ] **Step 1: Write `.gitignore` entries**

Ignore Python virtual environments and caches, Node dependencies/build output, `.env` secrets, uploaded files, SQLite database files, and generated reports. Keep `.env.example` eligible for tracking.

- [ ] **Step 2: Create the documented folder structure**

Create only the directories and placeholder files listed above. Do not install React or backend dependencies in this phase.

- [ ] **Step 3: Initialize Git and create the local virtual environment**

Run from `DataLens/`:

```powershell
git init -b main
python -m venv backend/.venv
```

If `main` already exists from an initialized repository, preserve it and do not reinitialize.

- [ ] **Step 4: Verify the scaffold and ignore rules**

Run a PowerShell smoke check that confirms the expected directories/files exist; run `backend/.venv/Scripts/python.exe --version`; and run `git check-ignore backend/.venv/pyvenv.cfg`.

Expected: all scaffold paths exist, Python reports 3.13.2 (or the installed compatible 3.13 version), and the venv config is ignored by Git.

- [ ] **Step 5: Review Git status and make the Phase 1 commit**

Confirm `.venv`, `.env`, uploaded datasets, SQLite databases, and generated reports are absent from the staged set. Commit the scaffold and the approved design/plan docs with message `chore: scaffold DataLens monorepo`.

---
