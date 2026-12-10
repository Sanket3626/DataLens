import { useEffect, useState } from "react";
import { History, RefreshCw } from "lucide-react";
import { fetchHistory } from "../services/api";

export default function HistoryPanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchHistory();
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  return (
    <div className="panel">
      <div className="drift-header">
        <div>
          <h3>
            <History size={18} className="inline-icon" /> Analysis History
          </h3>
          <p className="muted">Recent dataset quality scans saved in SQLite.</p>
        </div>
        <button className="btn-secondary" onClick={loadHistory} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <p className="muted">Loading history...</p>
      ) : items.length === 0 ? (
        <p className="muted">No datasets analyzed yet. Upload a CSV or Excel file first.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Filename</th>
                <th>Rows × Cols</th>
                <th>Missing</th>
                <th>Duplicates</th>
                <th>Outliers</th>
                <th>Score</th>
                <th>Analyzed At</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="mono">{item.filename}</td>
                  <td>
                    {item.total_rows} × {item.total_columns}
                  </td>
                  <td>{item.missing_values}</td>
                  <td>{item.duplicate_count}</td>
                  <td>{item.outlier_count}</td>
                  <td>
                    <strong>{item.quality_score}/100</strong>{" "}
                    <span className="muted">({item.grade})</span>
                  </td>
                  <td className="muted">
                    {new Date(item.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

