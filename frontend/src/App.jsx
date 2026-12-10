import { useState } from "react";
import { Database, Download, GitCompareArrows, BarChart3, History, FileCheck2 } from "lucide-react";
import { analyzeDataset, downloadCleanedCsv } from "./services/api";
import {
  downloadJsonReport,
  downloadCsvReport,
  downloadMarkdownReport,
} from "./utils/reportExporter";
import FileUpload from "./components/FileUpload";
import KpiCards from "./components/KpiCards";
import QualityCharts from "./components/QualityCharts";
import IssuesPanel from "./components/IssuesPanel";
import AiAssistant from "./components/AiAssistant";
import ColumnTable from "./components/ColumnTable";
import SchemaDrift from "./components/SchemaDrift";
import HistoryPanel from "./components/HistoryPanel";
import "./App.css";

export default function App() {
  const [activeTab, setActiveTab] = useState("analyze");
  const [loading, setLoading] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);

  const handleFileSelect = async (file) => {
    setLoading(true);
    setError("");
    setUploadedFile(file);
    try {
      const data = await analyzeDataset(file);
      setAnalysis(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAutoClean = async () => {
    if (!uploadedFile || cleaning) return;
    setCleaning(true);
    setError("");
    try {
      await downloadCleanedCsv(uploadedFile);
    } catch (err) {
      setError(err.message);
    } finally {
      setCleaning(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo">
            <Database size={22} />
          </div>
          <div>
            <h1>DataLens</h1>
            <p>Turn Raw Data into Reliable Data</p>
          </div>
        </div>

        <nav className="tabs">
          <button
            className={`tab-btn ${activeTab === "analyze" ? "active" : ""}`}
            onClick={() => setActiveTab("analyze")}
          >
            <BarChart3 size={16} /> Quality Analyzer
          </button>
          <button
            className={`tab-btn ${activeTab === "drift" ? "active" : ""}`}
            onClick={() => setActiveTab("drift")}
          >
            <GitCompareArrows size={16} /> Schema Drift
          </button>
          <button
            className={`tab-btn ${activeTab === "history" ? "active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            <History size={16} /> History
          </button>
        </nav>
      </header>

      <main className="main-content">
        {activeTab === "analyze" ? (
          <>
            <FileUpload onFileSelect={handleFileSelect} loading={loading} />
            {error && <div className="error-banner">{error}</div>}

            {analysis && (
              <div className="dashboard-stack">
                <div className="file-bar">
                  <div>
                    <strong>{analysis.file.filename}</strong>{" "}
                    <span className="muted">
                      ({(analysis.file.file_size_bytes / 1024).toFixed(1)} KB ·{" "}
                      {analysis.file.file_type.toUpperCase()})
                    </span>
                  </div>
                  <div className="download-group">
                    <button
                      className="btn-primary"
                      onClick={handleAutoClean}
                      disabled={cleaning || !uploadedFile}
                    >
                      <FileCheck2 size={15} />{" "}
                      {cleaning ? "Cleaning..." : "Download Cleaned CSV"}
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => downloadJsonReport(analysis)}
                    >
                      <Download size={15} /> JSON
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => downloadCsvReport(analysis)}
                    >
                      <Download size={15} /> CSV
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => downloadMarkdownReport(analysis)}
                    >
                      <Download size={15} /> Markdown
                    </button>
                  </div>
                </div>

                <KpiCards data={analysis} />
                <QualityCharts
                  profile={analysis.profile}
                  qualityScore={analysis.quality_score}
                />
                <IssuesPanel
                  quality={analysis.quality}
                  recommendations={analysis.quality_score.recommendations}
                />
                <AiAssistant analysis={analysis} />
                <ColumnTable columns={analysis.profile.columns} />

                <div className="panel">
                  <h3>Data Preview (First 5 Rows)</h3>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          {analysis.profile.columns.map((col) => (
                            <th key={col.name}>{col.name}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {analysis.preview.map((row, idx) => (
                          <tr key={idx}>
                            {analysis.profile.columns.map((col) => (
                              <td key={col.name}>
                                {row[col.name] === null || row[col.name] === undefined ? (
                                  <span className="null-pill">null</span>
                                ) : (
                                  String(row[col.name])
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : activeTab === "drift" ? (
          <SchemaDrift />
        ) : (
          <HistoryPanel />
        )}
      </main>
    </div>
  );
}

