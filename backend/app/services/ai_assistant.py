"""
AI Data Assistant service.

Connects to any OpenAI-compatible open-source/free LLM endpoint (Groq, OpenRouter,
or local Ollama) using environment variables, with a smart local fallback when no
API key is configured. Only bounded summary metrics are sent—never raw rows.
"""

import json
import os
import urllib.error
import urllib.request
from typing import Any


def _load_dotenv_if_present() -> None:
    """Lightweight .env loader so users don't need an extra python-dotenv dependency."""
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env")
    if not os.path.exists(env_path):
        return
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            os.environ.setdefault(key.strip(), val.strip().strip('"').strip("'"))


def _build_context_summary(analysis_summary: dict[str, Any]) -> str:
    """Keep prompt compact and privacy-safe by summarizing only metadata & metrics."""
    file_info = analysis_summary.get("file", {})
    profile = analysis_summary.get("profile", {})
    quality = analysis_summary.get("quality", {})
    score = analysis_summary.get("quality_score", {})

    cols = [
        f"{c['name']} ({c['dtype']}, missing={c['missing_count']})"
        for c in profile.get("columns", [])[:25]
    ]

    return (
        f"Dataset: {file_info.get('filename', 'unknown')}\n"
        f"Shape: {profile.get('total_rows')} rows x {profile.get('total_columns')} columns\n"
        f"Quality Score: {score.get('score')}/100 ({score.get('grade')})\n"
        f"Missing Values: {profile.get('total_missing_values')} ({profile.get('missing_percentage')}%)\n"
        f"Duplicates: {quality.get('duplicates', {}).get('duplicate_count', 0)}\n"
        f"Outliers: {quality.get('outliers', {}).get('total_outliers', 0)}\n"
        f"Type Issues: {quality.get('type_validation', {}).get('total_type_issues', 0)}\n"
        f"Recommendations: {score.get('recommendations', [])}\n"
        f"Columns: {', '.join(cols)}"
    )


def _local_fallback_reply(question: str, summary: dict[str, Any]) -> str:
    """Helpful rule-based answer when no external AI_API_KEY is configured."""
    score = summary.get("quality_score", {})
    profile = summary.get("profile", {})
    quality = summary.get("quality", {})
    q = question.lower()

    if "missing" in q or "null" in q:
        cols = [c["name"] for c in profile.get("columns", []) if c.get("missing_count", 0) > 0]
        if not cols:
            return "Good news — this dataset has 0 missing values!"
        return (
            f"Found {profile.get('total_missing_values')} missing values in: {', '.join(cols)}. "
            "In Pandas, use `df[col].fillna(df[col].median())` for numeric columns or "
            "`df[col].fillna('Unknown')` for text columns."
        )

    if "duplicate" in q:
        dup = quality.get("duplicates", {}).get("duplicate_count", 0)
        return (
            f"There are {dup} duplicate row(s). You can clean them in Pandas with "
            "`df = df.drop_duplicates()`."
        )

    if "outlier" in q:
        out_cols = [c["column"] for c in quality.get("outliers", {}).get("columns_with_outliers", [])]
        if not out_cols:
            return "No numeric outliers were detected using the IQR rule."
        return (
            f"Outliers detected in: {', '.join(out_cols)}. Verify whether they are valid extremes "
            "or data-entry errors before capping or removing them."
        )

    tips = " ".join(score.get("recommendations", []))
    return (
        f"Summary for {summary.get('file', {}).get('filename', 'your dataset')}: "
        f"Score is {score.get('score')}/100 ({score.get('grade')}). {tips}\n\n"
        "(Tip: Add a free Groq or OpenRouter API key in `backend/.env` as `AI_API_KEY` "
        "to unlock full conversational AI answers!)"
    )


def ask_ai_assistant(question: str, analysis_summary: dict[str, Any]) -> dict[str, Any]:
    """Query an OpenAI-compatible LLM endpoint, or fall back to local summary advice."""
    _load_dotenv_if_present()

    api_key = os.getenv("AI_API_KEY", "").strip()
    env_base_url = os.getenv("AI_BASE_URL", "").strip()
    env_model = os.getenv("AI_MODEL", "").strip()

    # Auto-detect OpenRouter vs Groq if AI_BASE_URL / AI_MODEL aren't explicitly set
    if env_base_url:
        base_url = env_base_url
        model = env_model or "llama-3.3-70b-versatile"
    elif api_key.startswith("sk-or-"):
        base_url = "https://openrouter.ai/api/v1/chat/completions"
        model = env_model or "meta-llama/llama-3.3-70b-instruct:free"
    else:
        base_url = "https://api.groq.com/openai/v1/chat/completions"
        model = env_model or "llama-3.3-70b-versatile"

    # Local Ollama doesn't require an API key when AI_BASE_URL points to localhost
    is_local_ollama = "localhost" in base_url or "127.0.0.1" in base_url
    if not api_key and not is_local_ollama:
        return {
            "reply": _local_fallback_reply(question, analysis_summary),
            "provider": "local-rule-based",
        }

    context_text = _build_context_summary(analysis_summary)
    payload = {
        "model": model,
        "temperature": 0.3,
        "max_tokens": 450,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are DataLens AI Assistant, a concise and practical data engineering helper. "
                    "Answer the user's question using the dataset quality summary below. "
                    "Give clear steps or short Pandas snippets when helpful.\n\n"
                    f"{context_text}"
                ),
            },
            {"role": "user", "content": question},
        ],
    }

    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        # Custom User-Agent prevents Cloudflare WAF from blocking Python-urllib
        "User-Agent": "DataLens/1.0",
    }
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    req = urllib.request.Request(
        base_url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            reply_text = body["choices"][0]["message"]["content"].strip()
            return {"reply": reply_text, "provider": model}
    except urllib.error.HTTPError as exc:
        return {
            "reply": _local_fallback_reply(question, analysis_summary),
            "provider": f"local-fallback (HTTP {exc.code})",
        }
    except (urllib.error.URLError, KeyError, IndexError, TimeoutError):
        return {
            "reply": _local_fallback_reply(question, analysis_summary),
            "provider": "local-fallback",
        }

