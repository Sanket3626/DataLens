"""
Data quality analysis service.

Detects duplicate records, IQR-based numeric outliers, and data type/format
mismatches inside text columns (such as invalid dates or stray strings in
numeric-like columns).
"""

from typing import Any

import pandas as pd


def detect_duplicates(df: pd.DataFrame) -> dict[str, Any]:
    """Count exact duplicate rows and return sample row indices (0-based)."""
    dup_mask = df.duplicated(keep="first")
    dup_count = int(dup_mask.sum())
    total_rows = int(df.shape[0])
    dup_pct = round((dup_count / total_rows) * 100, 2) if total_rows > 0 else 0.0

    # Cap indices at 20 so large datasets don't bloat the API response.
    dup_indices = [int(idx) for idx in df.index[dup_mask][:20]]

    return {
        "duplicate_count": dup_count,
        "duplicate_percentage": dup_pct,
        "sample_row_indices": dup_indices,
    }


def detect_outliers(df: pd.DataFrame) -> dict[str, Any]:
    """
    Detect outliers in numeric columns using the Interquartile Range (IQR) rule.

    Values outside [Q1 - 1.5 * IQR, Q3 + 1.5 * IQR] are flagged as outliers.
    """
    numeric_cols = df.select_dtypes(include=["number"]).columns
    column_outliers = []
    total_outliers = 0

    for col in numeric_cols:
        series = df[col].dropna()
        # Need at least 4 values for quartiles to be meaningful.
        if len(series) < 4:
            continue

        q1 = float(series.quantile(0.25))
        q3 = float(series.quantile(0.75))
        iqr = q3 - q1

        # Skip constant or near-constant columns where IQR is 0.
        if iqr == 0:
            continue

        lower_bound = q1 - 1.5 * iqr
        upper_bound = q3 + 1.5 * iqr
        outlier_mask = (series < lower_bound) | (series > upper_bound)
        outlier_values = series[outlier_mask]
        count = int(outlier_values.shape[0])

        if count > 0:
            total_outliers += count
            column_outliers.append(
                {
                    "column": str(col),
                    "outlier_count": count,
                    "lower_bound": round(lower_bound, 2),
                    "upper_bound": round(upper_bound, 2),
                    "sample_values": [round(float(v), 2) for v in outlier_values.head(10)],
                }
            )

    return {
        "total_outliers": total_outliers,
        "columns_with_outliers": column_outliers,
    }


def validate_data_types(df: pd.DataFrame) -> dict[str, Any]:
    """
    Check text/object columns for values that violate an inferred date or numeric type.

    For example, a column where most values are valid dates (or whose name mentions
    'date'/'time') but contains 'invalid_date' will be flagged here.
    """
    issues = []

    for col in df.select_dtypes(include=["object", "string"]).columns:
        non_null = df[col].dropna().astype(str).str.strip()
        non_null = non_null[non_null != ""]
        if len(non_null) < 3:
            continue

        # 1. Check if column looks like a numeric column stored as text
        numeric_parsed = pd.to_numeric(non_null, errors="coerce")
        numeric_ratio = float(numeric_parsed.notna().mean())
        if 0.6 <= numeric_ratio < 1.0:
            bad_vals = non_null[numeric_parsed.isna()].unique().tolist()
            issues.append(
                {
                    "column": str(col),
                    "expected_type": "numeric",
                    "invalid_count": int(numeric_parsed.isna().sum()),
                    "sample_invalid_values": bad_vals[:5],
                }
            )
            continue

        # 2. Check if column looks like a date/datetime column
        col_lower = str(col).lower()
        date_hint = any(token in col_lower for token in ("date", "time", "created", "updated"))
        date_parsed = pd.to_datetime(non_null, errors="coerce", format="mixed")
        date_ratio = float(date_parsed.notna().mean())

        if (date_hint and date_ratio < 1.0 and date_ratio > 0.0) or (0.6 <= date_ratio < 1.0):
            bad_vals = non_null[date_parsed.isna()].unique().tolist()
            issues.append(
                {
                    "column": str(col),
                    "expected_type": "datetime",
                    "invalid_count": int(date_parsed.isna().sum()),
                    "sample_invalid_values": bad_vals[:5],
                }
            )

    total_invalid = sum(item["invalid_count"] for item in issues)
    return {
        "total_type_issues": total_invalid,
        "columns_with_type_issues": issues,
    }


def calculate_quality_score(
    profile: dict[str, Any],
    quality: dict[str, Any],
) -> dict[str, Any]:
    """
    Compute a 0-100 Dataset Quality Score from profiling and quality signals.

    Starts at 100 and subtracts capped penalties for missing values, duplicates,
    outliers, and type mismatches, then generates plain-English recommendations.
    """
    total_rows = max(int(profile.get("total_rows", 0)), 1)
    missing_pct = float(profile.get("missing_percentage", 0.0))
    dup_pct = float(quality["duplicates"].get("duplicate_percentage", 0.0))
    total_outliers = int(quality["outliers"].get("total_outliers", 0))
    total_type_issues = int(quality["type_validation"].get("total_type_issues", 0))

    # Weighted, capped penalties so each dimension has a fair max impact
    missing_penalty = min(35.0, round(missing_pct * 1.5, 2))
    duplicate_penalty = min(25.0, round(dup_pct * 1.2, 2))
    outlier_penalty = min(20.0, round((total_outliers / total_rows) * 100 * 0.5, 2))
    type_penalty = min(20.0, round((total_type_issues / total_rows) * 100 * 0.8, 2))

    raw_score = 100.0 - (missing_penalty + duplicate_penalty + outlier_penalty + type_penalty)
    score = max(0, min(100, int(round(raw_score))))

    if score >= 90:
        grade = "Excellent"
    elif score >= 75:
        grade = "Good"
    elif score >= 50:
        grade = "Needs Attention"
    else:
        grade = "Poor"

    recommendations = _build_recommendations(profile, quality)

    return {
        "score": score,
        "max_score": 100,
        "grade": grade,
        "penalties": {
            "missing_values": missing_penalty,
            "duplicates": duplicate_penalty,
            "outliers": outlier_penalty,
            "type_issues": type_penalty,
        },
        "recommendations": recommendations,
    }


def _build_recommendations(profile: dict[str, Any], quality: dict[str, Any]) -> list[str]:
    """Create short, actionable cleanup tips based on detected issues."""
    tips: list[str] = []

    missing_cols = [
        col["name"] for col in profile.get("columns", []) if col.get("missing_count", 0) > 0
    ]
    if missing_cols:
        total_missing = profile.get("total_missing_values", 0)
        tips.append(
            f"Handle {total_missing} missing value(s) in: {', '.join(missing_cols)}."
        )

    dup_count = quality["duplicates"].get("duplicate_count", 0)
    if dup_count > 0:
        tips.append(f"Remove {dup_count} duplicate row(s) to prevent double-counting.")

    outlier_cols = [
        item["column"] for item in quality["outliers"].get("columns_with_outliers", [])
    ]
    if outlier_cols:
        tips.append(
            f"Review numeric outliers in: {', '.join(outlier_cols)}."
        )

    type_cols = [
        item["column"] for item in quality["type_validation"].get("columns_with_type_issues", [])
    ]
    if type_cols:
        tips.append(
            f"Fix invalid data format(s) in: {', '.join(type_cols)}."
        )

    if not tips:
        tips.append("Dataset looks clean! No major quality issues detected.")

    return tips


def run_quality_checks(df: pd.DataFrame) -> dict[str, Any]:
    """Run all data quality checks and return a unified quality report."""
    return {
        "duplicates": detect_duplicates(df),
        "outliers": detect_outliers(df),
        "type_validation": validate_data_types(df),
    }


def clean_dataset(df: pd.DataFrame) -> pd.DataFrame:
    """
    Apply safe, standard data cleaning and return a cleaned copy of the DataFrame:
    1. Drop exact duplicate rows.
    2. Fill missing numeric values with median and missing text values with 'Unknown'.
    3. Cap numeric outliers to IQR bounds [Q1 - 1.5*IQR, Q3 + 1.5*IQR].
    """
    cleaned = df.copy()
    cleaned = cleaned.drop_duplicates().reset_index(drop=True)

    for col in cleaned.columns:
        if pd.api.types.is_numeric_dtype(cleaned[col]):
            series = cleaned[col].dropna()
            if len(series) > 0:
                median_val = series.median()
                cleaned[col] = cleaned[col].fillna(median_val)

            if len(series) >= 4:
                q1 = float(series.quantile(0.25))
                q3 = float(series.quantile(0.75))
                iqr = q3 - q1
                if iqr > 0:
                    lower = q1 - 1.5 * iqr
                    upper = q3 + 1.5 * iqr
                    cleaned[col] = cleaned[col].clip(lower=lower, upper=upper)
        else:
            cleaned[col] = cleaned[col].fillna("Unknown")

    return cleaned

