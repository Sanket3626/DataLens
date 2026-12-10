const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://datalens-i708.onrender.com"
    : "http://127.0.0.1:8000");

/**
 * Upload a CSV or Excel file to /api/analyze and return profiling + quality data.
 */
export async function analyzeDataset(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || "Failed to analyze dataset.");
  }
  return data;
}

/**
 * Upload two datasets to /api/compare and return the schema drift report.
 */
export async function compareDatasets(baselineFile, newFile) {
  const formData = new FormData();
  formData.append("baseline_file", baselineFile);
  formData.append("new_file", newFile);

  const response = await fetch(`${API_BASE_URL}/api/compare`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || "Failed to compare datasets.");
  }
  return data;
}

/**
 * Fetch recent dataset analysis history from SQLite.
 */
export async function fetchHistory() {
  const response = await fetch(`${API_BASE_URL}/api/history`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || "Failed to load analysis history.");
  }
  return data.history || [];
}

/**
 * Ask the AI Data Assistant a question about the current dataset analysis.
 */
export async function askAssistant(question, analysisSummary) {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question,
      analysis_summary: analysisSummary,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || "Failed to get assistant reply.");
  }
  return data;
}

/**
 * Send the uploaded file to /api/clean and trigger a cleaned CSV download.
 */
export async function downloadCleanedCsv(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/clean`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.detail || "Failed to clean dataset.");
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const base = file.name.replace(/\.[^.]+$/, "");
  link.href = url;
  link.download = `cleaned_${base}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

