import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const PENALTY_COLORS = ["#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

export default function QualityCharts({ profile, qualityScore }) {
  const missingData = profile.columns.map((col) => ({
    name: col.name,
    missing: col.missing_count,
    missingPct: col.missing_percentage,
  }));

  const penalties = qualityScore.penalties;
  const penaltyData = [
    { name: "Missing Values", value: penalties.missing_values },
    { name: "Duplicates", value: penalties.duplicates },
    { name: "Outliers", value: penalties.outliers },
    { name: "Type Issues", value: penalties.type_issues },
  ].filter((item) => item.value > 0);

  return (
    <div className="charts-grid">
      <div className="panel">
        <h3>Missing Values by Column</h3>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={missingData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(value, _name, props) => [
                  `${value} (${props.payload.missingPct}%)`,
                  "Missing",
                ]}
              />
              <Bar dataKey="missing" fill="#3b82f6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel">
        <h3>Score Penalty Breakdown</h3>
        {penaltyData.length === 0 ? (
          <div className="empty-chart">Zero penalties — 100/100 clean dataset!</div>
        ) : (
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={penaltyData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={3}
                  label={({ name, value }) => `${name}: -${value}`}
                >
                  {penaltyData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PENALTY_COLORS[idx % PENALTY_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => [`-${val} pts`, "Penalty"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

