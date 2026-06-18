import { useRef, useState, useCallback } from "react";
import { CheckIcon } from "../components/icons";
import { processReceipt } from "../api/receipts";

const TIPS = [
  "Clear, well-lit photos work best",
  "Capture the full receipt including totals",
  "Multiple receipts? Upload all at once",
];

export default function UploadPage({ onUploadComplete }) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef();

  const updateFileStatus = useCallback((index, update) => {
    setUploadedFiles((prev) =>
      prev.map((file, i) => (i === index ? { ...file, ...update } : file))
    );
  }, []);

  const handleFiles = useCallback(async (files) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!imageFiles.length) return;

    setUploadError(null);
    setUploading(true);
    setUploadedFiles(imageFiles.map((f) => ({ name: f.name, status: "processing" })));

    const newReceipts = [];
    const errors = [];

    await Promise.all(
      imageFiles.map(async (file, index) => {
        try {
          const saved = await processReceipt(file);
          newReceipts.push(saved);
          updateFileStatus(index, { status: "done" });
        } catch (err) {
          const message = err.message || "Failed to process receipt.";
          errors.push(message);
          updateFileStatus(index, { status: "error", error: message });
        }
      })
    );

    if (newReceipts.length) {
      setTimeout(() => {
        setUploading(false);
        setUploadedFiles([]);
        onUploadComplete(newReceipts);
      }, 800);
    } else {
      setUploadError(errors[0] || "No receipts could be processed. Check your image and try again.");
      setUploading(false);
    }
  }, [onUploadComplete, updateFileStatus]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const onFileChange = (e) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };

  return (
    <div className="tab-content tab-content--upload fade-in">
      <div className="page-header">
        <h1 className="page-title">Upload Receipts</h1>
        <p className="page-subtitle">Add images of your receipts to extract and analyze spending data.</p>
      </div>

      <div
        className={`upload-zone${dragOver ? " drag" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: "none" }}
          onChange={onFileChange}
        />

        <div className="tear-edge top" />

        <div className="upload-inner">
          {uploading ? (
            <UploadingState files={uploadedFiles} />
          ) : (
            <UploadPrompt onBrowse={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }} />
          )}
        </div>

        <div className="tear-edge bottom" />
      </div>

      {uploadError && (
        <p className="upload-error">{uploadError}</p>
      )}

      <div className="tip-row">
        {TIPS.map((tip, i) => (
          <div key={i} className="tip">
            <span className="tip-dot" />
            <span className="tip-text">{tip}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function UploadPrompt({ onBrowse }) {
  return (
    <>
      <div className="upload-icon-wrap">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6366F1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      </div>
      <p className="upload-title">Drop receipt images here</p>
      <p className="upload-subtitle">or click to browse · JPG, PNG, WEBP · multiple files supported</p>
      <button className="btn-primary" onClick={onBrowse}>Choose Files</button>
    </>
  );
}

function UploadingState({ files }) {
  return (
    <div className="uploading-state">
      <div className="spinner" />
      <p className="uploading-text">Processing receipts…</p>
      <div className="file-list">
        {files.map((f, i) => (
          <div key={i} className="file-item">
            <span className="file-name">{f.name}</span>
            {f.status === "done" && (
              <span className="file-status-done"><CheckIcon /> Done</span>
            )}
            {f.status === "processing" && (
              <span className="file-status-processing">Analyzing…</span>
            )}
            {f.status === "error" && (
              <span className="file-status-error">{f.error}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
