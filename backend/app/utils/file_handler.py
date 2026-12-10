"""
File reading and validation helpers for uploaded datasets.

Keeps file-parsing logic separate from API routes so endpoints stay clean
and easy to test.
"""

import os
from io import BytesIO
from pathlib import Path

import pandas as pd
from fastapi import HTTPException, UploadFile

ALLOWED_EXTENSIONS = {".csv", ".xlsx"}
MAX_FILE_SIZE_MB = int(os.getenv("MAX_FILE_SIZE_MB", "150"))
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024


async def read_uploaded_dataset(file: UploadFile) -> tuple[pd.DataFrame, dict]:
    """
    Validate an uploaded CSV or Excel file and load it into a Pandas DataFrame.

    Returns a tuple of (dataframe, file_metadata).
    Raises HTTPException(400) for unsupported formats, empty files, or parse errors.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="Uploaded file must have a filename.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        supported = ", ".join(sorted(ALLOWED_EXTENSIONS))
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Please upload one of: {supported}.",
        )

    raw_bytes = await file.read()
    file_size = len(raw_bytes)

    if file_size == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if file_size > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds the {MAX_FILE_SIZE_MB} MB limit. Please upload a smaller dataset.",
        )

    try:
        if ext == ".csv":
            df = _read_csv_bytes(raw_bytes)
        else:
            df = pd.read_excel(BytesIO(raw_bytes), engine="openpyxl")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Could not parse '{file.filename}': {exc}",
        ) from exc

    if df.empty or len(df.columns) == 0:
        raise HTTPException(
            status_code=400,
            detail="Dataset has no rows or columns to analyze.",
        )

    metadata = {
        "filename": file.filename,
        "file_type": ext.lstrip("."),
        "file_size_bytes": file_size,
    }
    return df, metadata


def _read_csv_bytes(raw_bytes: bytes) -> pd.DataFrame:
    """Try UTF-8 first, then fall back to Latin-1 for older Windows CSV exports."""
    try:
        return pd.read_csv(BytesIO(raw_bytes), encoding="utf-8")
    except UnicodeDecodeError:
        return pd.read_csv(BytesIO(raw_bytes), encoding="latin-1")

