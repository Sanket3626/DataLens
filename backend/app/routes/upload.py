"""
Upload routes for DataLens.

Handles dataset file uploads and returns basic structure + a 5-row preview
so the user can confirm their data loaded properly.
"""

from io import StringIO
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AnalysisHistory
from app.services.ai_assistant import ask_ai_assistant
from app.services.profiler import profile_dataset
from app.services.quality_checker import (
    calculate_quality_score,
    clean_dataset,
    run_quality_checks,
)
from app.services.schema_comparator import compare_schemas
from app.utils.file_handler import read_uploaded_dataset

router = APIRouter(prefix="/api", tags=["Upload"])


@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    """Upload a CSV or Excel (.xlsx) dataset and return shape + sample preview."""
    df, metadata = await read_uploaded_dataset(file)

    # Replace NaN/NaT with None so FastAPI serializes them cleanly as JSON null.
    preview_df = df.head(5).astype(object).where(df.head(5).notna(), None)

    return {
        "message": "Dataset uploaded successfully",
        "file": metadata,
        "summary": {
            "total_rows": int(df.shape[0]),
            "total_columns": int(df.shape[1]),
            "columns": [str(col) for col in df.columns],
        },
        "preview": preview_df.to_dict(orient="records"),
    }


@router.post("/analyze")
async def analyze_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Upload a dataset, run profiling + quality checks, and log summary to SQLite."""
    df, metadata = await read_uploaded_dataset(file)
    profile = profile_dataset(df)
    quality = run_quality_checks(df)
    quality_score = calculate_quality_score(profile, quality)
    preview_df = df.head(5).astype(object).where(df.head(5).notna(), None)

    record = AnalysisHistory(
        filename=metadata["filename"],
        file_type=metadata["file_type"],
        file_size_bytes=metadata["file_size_bytes"],
        total_rows=profile["total_rows"],
        total_columns=profile["total_columns"],
        missing_values=profile["total_missing_values"],
        duplicate_count=quality["duplicates"]["duplicate_count"],
        outlier_count=quality["outliers"]["total_outliers"],
        type_issue_count=quality["type_validation"]["total_type_issues"],
        quality_score=quality_score["score"],
        grade=quality_score["grade"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "analysis_id": record.id,
        "file": metadata,
        "quality_score": quality_score,
        "profile": profile,
        "quality": quality,
        "preview": preview_df.to_dict(orient="records"),
    }


@router.get("/history")
def get_analysis_history(limit: int = 20, db: Session = Depends(get_db)):
    """Return the most recent dataset analysis runs stored in SQLite."""
    records = (
        db.query(AnalysisHistory)
        .order_by(AnalysisHistory.created_at.desc(), AnalysisHistory.id.desc())
        .limit(limit)
        .all()
    )
    return {
        "history": [
            {
                "id": item.id,
                "filename": item.filename,
                "file_type": item.file_type,
                "file_size_bytes": item.file_size_bytes,
                "total_rows": item.total_rows,
                "total_columns": item.total_columns,
                "missing_values": item.missing_values,
                "duplicate_count": item.duplicate_count,
                "outlier_count": item.outlier_count,
                "type_issue_count": item.type_issue_count,
                "quality_score": item.quality_score,
                "grade": item.grade,
                "created_at": item.created_at.isoformat(),
            }
            for item in records
        ]
    }


class ChatRequest(BaseModel):
    question: str
    analysis_summary: dict[str, Any]


@router.post("/chat")
def chat_with_assistant(payload: ChatRequest):
    """Answer user questions about the analyzed dataset using AI or local fallback."""
    return ask_ai_assistant(payload.question, payload.analysis_summary)


@router.post("/clean")
async def auto_clean_dataset(file: UploadFile = File(...)):
    """Auto-clean duplicates, missing values, and outliers, and return a cleaned CSV."""
    df, metadata = await read_uploaded_dataset(file)
    cleaned_df = clean_dataset(df)

    csv_buffer = StringIO()
    cleaned_df.to_csv(csv_buffer, index=False)
    csv_buffer.seek(0)

    stem = Path(metadata["filename"]).stem
    headers = {"Content-Disposition": f'attachment; filename="cleaned_{stem}.csv"'}
    return StreamingResponse(
        iter([csv_buffer.getvalue()]),
        media_type="text/csv",
        headers=headers,
    )


@router.post("/compare")
async def compare_datasets(
    baseline_file: UploadFile = File(...),
    new_file: UploadFile = File(...),
):
    """Compare a baseline dataset with a new dataset for schema drift."""
    baseline_df, baseline_meta = await read_uploaded_dataset(baseline_file)
    new_df, new_meta = await read_uploaded_dataset(new_file)

    drift_report = compare_schemas(baseline_df, new_df)
    return {
        "baseline_file": baseline_meta,
        "new_file": new_meta,
        "schema_drift": drift_report,
    }

