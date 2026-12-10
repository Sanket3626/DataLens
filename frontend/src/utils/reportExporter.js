/**
 * Export DataLens analysis reports in JSON, CSV, or Markdown format.
 */

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function baseName(filename) {
  return filename.replace(/\.[^.]+$/, "");
}

export function downloadJsonReport(analysis) {
  const name = `${baseName(analysis.file.filename)}_quality_report.json`;
  triggerDownload(JSON.stringify(analysis, null, 2), name, "application/json");
}

export function downloadCsvReport(analysis) {
  const { file, profile, quality, quality_score } = analysis;
  const rows = [
    ["Metric", "Value"],
    ["Filename", file.filename],
    ["Quality Score", `${quality_score.score}/100 (${quality_score.grade})`],
    ["Total Rows", profile.total_rows],
    ["Total Columns", profile.total_columns],
    ["Missing Values", `${profile.total_missing_values} (${profile.missing_percentage}%)`],
    ["Duplicate Rows", `${quality.duplicates.duplicate_count} (${quality.duplicates.duplicate_percentage}%)`],
    ["Outliers", quality.outliers.total_outliers],
    ["Type Issues", quality.type_validation.total_type_issues],
    [],
    ["Column", "Type", "Non-Null", "Missing", "Missing %", "Unique", "Min", "Max", "Mean"],
    ...profile.columns.map((col) => [
      col.name,
      col.dtype,
      col.non_null_count,
      col.missing_count,
      col.missing_percentage,
      col.unique_count,
      col.stats?.min ?? "",
      col.stats?.max ?? "",
      col.stats?.mean ?? "",
    ]),
  ];

  const csvText = rows
    .map((r) => r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const name = `${baseName(file.filename)}_quality_report.csv`;
  triggerDownload(csvText, name, "text/csv;charset=utf-8");
}

export function downloadMarkdownReport(analysis) {
  const { file, profile, quality, quality_score } = analysis;
  const lines = [
    `# DataLens Quality Report — ${file.filename}`,
    "",
    `- **Quality Score:** ${quality_score.score}/100 (${quality_score.grade})`,
    `- **Rows / Columns:** ${profile.total_rows} rows × ${profile.total_columns} columns`,
    `- **Missing Values:** ${profile.total_missing_values} (${profile.missing_percentage}%)`,
    `- **Duplicate Rows:** ${quality.duplicates.duplicate_count} (${quality.duplicates.duplicate_percentage}%)`,
    `- **Numeric Outliers:** ${quality.outliers.total_outliers}`,
    `- **Type Issues:** ${quality.type_validation.total_type_issues}`,
    "",
    "## Recommendations",
    ...quality_score.recommendations.map((tip) => `- ${tip}`),
    "",
    "## Column Profile",
    "| Column | Type | Missing | Unique |",
    "| --- | --- | --- | --- |",
    ...profile.columns.map(
      (col) => `| ${col.name} | ${col.dtype} | ${col.missing_count} (${col.missing_percentage}%) | ${col.unique_count} |`
    ),
  ];

  const name = `${baseName(file.filename)}_quality_report.md`;
  triggerDownload(lines.join("\n"), name, "text/markdown;charset=utf-8");
}

