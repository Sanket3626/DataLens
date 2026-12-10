import {
  Rows3,
  Columns3,
  AlertCircle,
  Copy,
  TrendingUp,
  ShieldCheck,
} from "lucide-react";

function getScoreColor(score) {
  if (score >= 90) return "score-excellent";
  if (score >= 75) return "score-good";
  if (score >= 50) return "score-warn";
  return "score-poor";
}

export default function KpiCards({ data }) {
  const { profile, quality, quality_score } = data;

  const cards = [
    {
      label: "Data Quality Score",
      value: `${quality_score.score}/100`,
      sub: quality_score.grade,
      icon: ShieldCheck,
      highlight: getScoreColor(quality_score.score),
    },
    {
      label: "Total Rows",
      value: profile.total_rows.toLocaleString(),
      sub: `${profile.memory_usage_kb} KB in memory`,
      icon: Rows3,
    },
    {
      label: "Total Columns",
      value: profile.total_columns,
      sub: "Profiled fields",
      icon: Columns3,
    },
    {
      label: "Missing Values",
      value: profile.total_missing_values.toLocaleString(),
      sub: `${profile.missing_percentage}% of cells`,
      icon: AlertCircle,
    },
    {
      label: "Duplicate Records",
      value: quality.duplicates.duplicate_count.toLocaleString(),
      sub: `${quality.duplicates.duplicate_percentage}% of rows`,
      icon: Copy,
    },
    {
      label: "Numeric Outliers",
      value: quality.outliers.total_outliers.toLocaleString(),
      sub: `${quality.type_validation.total_type_issues} type issue(s)`,
      icon: TrendingUp,
    },
  ];

  return (
    <div className="kpi-grid">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className={`kpi-card ${card.highlight || ""}`}>
            <div className="kpi-top">
              <span className="kpi-label">{card.label}</span>
              <Icon size={18} className="kpi-icon" />
            </div>
            <div className="kpi-value">{card.value}</div>
            <div className="kpi-sub">{card.sub}</div>
          </div>
        );
      })}
    </div>
  );
}

