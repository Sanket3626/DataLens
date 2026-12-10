"""
Dataset profiling service.

Extracts structural and statistical summaries for an uploaded DataFrame
so the dashboard can show row/column counts, missingness, and distributions.
"""

import math
from typing import Any

import pandas as pd


def _friendly_dtype(series: pd.Series) -> str:
    """Map Pandas dtypes to clean, human-readable labels."""
    if pd.api.types.is_bool_dtype(series):
        return "boolean"
    if pd.api.types.is_integer_dtype(series):
        return "integer"
    if pd.api.types.is_float_dtype(series):
        return "float"
    if pd.api.types.is_datetime64_any_dtype(series):
        return "datetime"
    return "text"


def _safe_float(value: Any, decimals: int = 2) -> float | None:
    """Convert numpy/pandas scalars to JSON-safe Python floats."""
    if value is None or pd.isna(value):
        return None
    num = float(value)
    if math.isnan(num) or math.isinf(num):
        return None
    return round(num, decimals)


def profile_dataset(df: pd.DataFrame) -> dict[str, Any]:
    """Generate dataset-level overview and per-column profile statistics."""
    total_rows = int(df.shape[0])
    total_columns = int(df.shape[1])
    total_cells = total_rows * total_columns
    total_missing = int(df.isna().sum().sum())
    missing_pct = round((total_missing / total_cells) * 100, 2) if total_cells > 0 else 0.0
    memory_kb = round(float(df.memory_usage(deep=True).sum()) / 1024, 2)

    columns_profile = []
    for col in df.columns:
        series = df[col]
        missing_count = int(series.isna().sum())
        non_null_count = total_rows - missing_count
        col_missing_pct = round((missing_count / total_rows) * 100, 2) if total_rows > 0 else 0.0
        friendly_type = _friendly_dtype(series)

        col_info: dict[str, Any] = {
            "name": str(col),
            "dtype": friendly_type,
            "raw_dtype": str(series.dtype),
            "non_null_count": non_null_count,
            "missing_count": missing_count,
            "missing_percentage": col_missing_pct,
            "unique_count": int(series.nunique(dropna=True)),
        }

        if friendly_type in {"integer", "float"} and non_null_count > 0:
            col_info["stats"] = {
                "min": _safe_float(series.min()),
                "max": _safe_float(series.max()),
                "mean": _safe_float(series.mean()),
                "median": _safe_float(series.median()),
                "std": _safe_float(series.std()),
            }
        else:
            top_counts = series.dropna().astype(str).value_counts().head(3)
            col_info["top_values"] = [
                {"value": str(val), "count": int(cnt)} for val, cnt in top_counts.items()
            ]

        columns_profile.append(col_info)

    return {
        "total_rows": total_rows,
        "total_columns": total_columns,
        "total_missing_values": total_missing,
        "missing_percentage": missing_pct,
        "memory_usage_kb": memory_kb,
        "columns": columns_profile,
    }

