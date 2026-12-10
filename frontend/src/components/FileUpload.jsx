import { useRef, useState } from "react";
import { UploadCloud, FileSpreadsheet } from "lucide-react";

export default function FileUpload({ onFileSelect, loading }) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = (files) => {
    if (files && files[0]) {
      onFileSelect(files[0]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div
      className={`upload-zone ${dragActive ? "drag-active" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      onClick={() => !loading && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx"
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div className="upload-icon">
        {loading ? <FileSpreadsheet size={36} /> : <UploadCloud size={36} />}
      </div>
      <h3>{loading ? "Analyzing dataset..." : "Drop your CSV or Excel file here"}</h3>
      <p>
        Supports <strong>.csv</strong> and <strong>.xlsx</strong> up to 150 MB.{" "}
        <span className="browse-link">Browse files</span>
      </p>
    </div>
  );
}

