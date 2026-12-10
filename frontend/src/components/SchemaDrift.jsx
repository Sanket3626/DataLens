import { useState } from "react";
import { GitCompareArrows, PlusCircle, MinusCircle, RefreshCw } from "lucide-react";
import { compareDatasets } from "../services/api";

export default function SchemaDrift() {
  const [baselineFile, setBaselineFile] = useState(null);
  const [newFile, setNewFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleCompare = async (e) => {
    e.preventDefault();
    if (!baselineFile || !newFile) {
      setError("Please select both a baseline file and a new file.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const data = await compareDatasets(baselineFile, newFile);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const drift = result?.schema_drift;

  return (
    <div className="drift-container">
      <form className="panel drift-form" onSubmit={handleCompare}>
        <h3>
          <GitCompareArrows size={18} className="inline-icon" /> Compare Two Datasets
        </h3>
        <p className="muted">
          Upload an older baseline dataset and a newer dataset to detect added,
          removed, or type-changed columns.
        </p>

        <div className="drift-inputs">
          <label className="file-picker">
            <span>Baseline Dataset (.csv / .xlsx)</span>
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => setBaselineFile(e.target.files?.[0] || null)}
            />
          </label>

          <label className="file-picker">
            <span>New Dataset (.csv / .xlsx)</span>
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => setNewFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <button className="btn-primary" type="submit" disabled={loading}>
          {loading ? "Comparing..." : "Run Schema Drift Check"}
        </button>

        {error && <div className="error-banner">{error}</div>}
      </form>

      {drift && (
        <div className="panel drift-results">
          <div className="drift-header">
            <div>
              <h3>Drift Report</h3>
              <p>{drift.summary}</p>
            </div>
            <span className={`severity-pill severity-${drift.severity.toLowerCase()}`}>
              Severity: {drift.severity}
            </span>
          </div>

          <div className="drift-meta">
            <span>
              Baseline rows: <strong>{drift.row_comparison.baseline_rows}</strong>
            </span>
            <span>
              New rows: <strong>{drift.row_comparison.new_rows}</strong>
            </span>
            <span>
              Row diff:{" "}
              <strong>
                {drift.row_comparison.row_difference >= 0 ? "+" : ""}
                {drift.row_comparison.row_difference}
              </strong>
            </span>
          </div>

          <div className="drift-cards">
            <div className="drift-box">
              <h4>
                <PlusCircle size={16} className="inline-icon text-ok" /> Added Columns (
                {drift.added_columns.length})
              </h4>
              {drift.added_columns.length === 0 ? (
                <p className="muted">None</p>
              ) : (
                <ul>
                  {drift.added_columns.map((c) => (
                    <li key={c.column}>
                      <code>{c.column}</code> ({c.dtype})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="drift-box">
              <h4>
                <MinusCircle size={16} className="inline-icon text-danger" /> Removed
                Columns ({drift.removed_columns.length})
              </h4>
              {drift.removed_columns.length === 0 ? (
                <p className="muted">None</p>
              ) : (
                <ul>
                  {drift.removed_columns.map((c) => (
                    <li key={c.column}>
                      <code>{c.column}</code> ({c.dtype})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="drift-box">
              <h4>
                <RefreshCw size={16} className="inline-icon text-warn" /> Type Changes (
                {drift.type_changes.length})
              </h4>
              {drift.type_changes.length === 0 ? (
                <p className="muted">None</p>
              ) : (
                <ul>
                  {drift.type_changes.map((c) => (
                    <li key={c.column}>
                      <code>{c.column}</code>: {c.baseline_dtype} → {c.new_dtype}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

