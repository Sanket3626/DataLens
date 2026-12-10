import { Lightbulb, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function IssuesPanel({ quality, recommendations }) {
  const { duplicates, outliers, type_validation } = quality;

  return (
    <div className="issues-grid">
      <div className="panel">
        <h3>
          <Lightbulb size={18} className="inline-icon" /> Actionable Recommendations
        </h3>
        <ul className="rec-list">
          {recommendations.map((tip, idx) => (
            <li key={idx}>
              <CheckCircle2 size={16} className="rec-icon" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="panel">
        <h3>
          <AlertTriangle size={18} className="inline-icon" /> Detected Issues
        </h3>
        <div className="issue-blocks">
          <div className="issue-item">
            <strong>Duplicate Rows:</strong>{" "}
            {duplicates.duplicate_count > 0 ? (
              <span>
                {duplicates.duplicate_count} row(s) (indices:{" "}
                {duplicates.sample_row_indices.join(", ")})
              </span>
            ) : (
              <span className="text-ok">None found</span>
            )}
          </div>

          <div className="issue-item">
            <strong>Outliers (IQR):</strong>{" "}
            {outliers.columns_with_outliers.length > 0 ? (
              <ul className="sub-list">
                {outliers.columns_with_outliers.map((item) => (
                  <li key={item.column}>
                    <code>{item.column}</code>: {item.outlier_count} outlier(s) —
                    sample: [{item.sample_values.join(", ")}] (allowed:{" "}
                    {item.lower_bound} to {item.upper_bound})
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-ok">None found</span>
            )}
          </div>

          <div className="issue-item">
            <strong>Type / Format Issues:</strong>{" "}
            {type_validation.columns_with_type_issues.length > 0 ? (
              <ul className="sub-list">
                {type_validation.columns_with_type_issues.map((item) => (
                  <li key={item.column}>
                    <code>{item.column}</code> (expected {item.expected_type}):{" "}
                    {item.invalid_count} invalid — e.g.{" "}
                    {item.sample_invalid_values.map((v) => `"${v}"`).join(", ")}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-ok">None found</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

