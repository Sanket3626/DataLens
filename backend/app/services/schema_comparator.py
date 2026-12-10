"""
Schema drift detection service.

Compares a baseline dataset against a newer dataset to spot added columns,
removed columns, and data type changes that could break downstream pipelines.
"""

from typing import Any

import pandas as pd

from app.services.profiler import _friendly_dtype


def _extract_schema(df: pd.DataFrame) -> dict[str, str]:
    """Return a mapping of {column_name: friendly_dtype}."""
    return {str(col): _friendly_dtype(df[col]) for col in df.columns}


def compare_schemas(
    baseline_df: pd.DataFrame,
    new_df: pd.DataFrame,
) -> dict[str, Any]:
    """Compare baseline and new DataFrames and return a structured drift report."""
    base_schema = _extract_schema(baseline_df)
    new_schema = _extract_schema(new_df)

    base_cols = set(base_schema.keys())
    new_cols = set(new_schema.keys())

    # Preserve original column order where possible
    added_columns = [
        {"column": col, "dtype": new_schema[col]}
        for col in new_df.columns
        if str(col) in (new_cols - base_cols)
    ]
    removed_columns = [
        {"column": col, "dtype": base_schema[col]}
        for col in baseline_df.columns
        if str(col) in (base_cols - new_cols)
    ]

    type_changes = []
    unchanged_columns = []
    for col in baseline_df.columns:
        col_name = str(col)
        if col_name not in new_cols:
            continue
        if base_schema[col_name] != new_schema[col_name]:
            type_changes.append(
                {
                    "column": col_name,
                    "baseline_dtype": base_schema[col_name],
                    "new_dtype": new_schema[col_name],
                }
            )
        else:
            unchanged_columns.append(col_name)

    has_drift = bool(added_columns or removed_columns or type_changes)
    if not has_drift:
        severity = "None"
        summary = "No schema drift detected. Both datasets share the exact same columns and types."
    elif removed_columns or type_changes:
        severity = "High"
        summary = (
            f"Breaking drift detected: {len(removed_columns)} removed, "
            f"{len(type_changes)} type change(s), {len(added_columns)} added."
        )
    else:
        severity = "Low"
        summary = f"Non-breaking drift detected: {len(added_columns)} new column(s) added."

    base_rows = int(baseline_df.shape[0])
    new_rows = int(new_df.shape[0])

    return {
        "has_drift": has_drift,
        "severity": severity,
        "summary": summary,
        "row_comparison": {
            "baseline_rows": base_rows,
            "new_rows": new_rows,
            "row_difference": new_rows - base_rows,
        },
        "added_columns": added_columns,
        "removed_columns": removed_columns,
        "type_changes": type_changes,
        "unchanged_columns": unchanged_columns,
    }

