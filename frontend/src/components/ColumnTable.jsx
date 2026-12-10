export default function ColumnTable({ columns }) {
  return (
    <div className="panel">
      <h3>Column Profile</h3>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Column</th>
              <th>Type</th>
              <th>Non-Null</th>
              <th>Missing</th>
              <th>Unique</th>
              <th>Summary Stats / Top Values</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((col) => (
              <tr key={col.name}>
                <td className="mono">{col.name}</td>
                <td>
                  <span className={`badge badge-${col.dtype}`}>{col.dtype}</span>
                </td>
                <td>{col.non_null_count}</td>
                <td>
                  {col.missing_count > 0 ? (
                    <span className="text-warn">
                      {col.missing_count} ({col.missing_percentage}%)
                    </span>
                  ) : (
                    "0"
                  )}
                </td>
                <td>{col.unique_count}</td>
                <td className="stats-cell">
                  {col.stats ? (
                    <span>
                      min <strong>{col.stats.min}</strong> · max{" "}
                      <strong>{col.stats.max}</strong> · mean{" "}
                      <strong>{col.stats.mean}</strong>
                    </span>
                  ) : col.top_values?.length ? (
                    <span>
                      {col.top_values
                        .map((t) => `${t.value} (${t.count})`)
                        .join(", ")}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

