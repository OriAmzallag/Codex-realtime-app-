import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { analyzeMedicalText } from "./medicalAnalysis";
import "./MedicalAnalyzer.css";

const SAMPLE = `Patient: J. Doe
Glucose: 92 mg/dL
Hemoglobin: 14.1 g/dL
WBC: 6.4 K/uL
Platelets: 230 K/uL
Cholesterol: 185 mg/dL
LDL: 95 mg/dL
Blood Pressure: 118/76
Heart rate: 72 bpm
Temperature: 36.8 C`;

const VERDICT_META = {
  ok: { title: "No need to come", className: "verdict-ok" },
  visit: { title: "Schedule a visit", className: "verdict-visit" },
  urgent: { title: "Come to the medical center", className: "verdict-urgent" },
  unknown: { title: "Could not analyze", className: "verdict-unknown" },
};

const MedicalAnalyzer = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setFileName(file.name);
    try {
      const content = await file.text();
      setText(content);
    } catch (e) {
      setError("Could not read this file. Please paste the results instead.");
    }
  };

  const onAnalyze = () => {
    if (!text.trim()) {
      setError("Please upload a document or paste your results first.");
      setResult(null);
      return;
    }
    setError("");
    setResult(analyzeMedicalText(text));
  };

  const onClear = () => {
    setText("");
    setFileName("");
    setResult(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onLoadSample = () => {
    setText(SAMPLE);
    setFileName("sample.txt");
    setResult(null);
  };

  const meta = result ? VERDICT_META[result.verdict] : null;

  return (
    <div className="medical-page">
      <button className="back-link" onClick={() => navigate("/")}>← Back</button>
      <h1>Medical Result Analyzer</h1>
      <p className="lead">
        Upload a text file with your lab results, or paste them below. We'll
        check common values against normal ranges and tell you whether a visit
        to the medical center is recommended.
      </p>

      <div className="upload-row">
        <label className="file-label">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,.md,text/plain"
            onChange={onFile}
          />
          Choose document
        </label>
        <span className="file-name">{fileName || "No file selected"}</span>
        <button className="link-btn" onClick={onLoadSample} type="button">
          Load sample
        </button>
      </div>

      <textarea
        className="result-text"
        placeholder="Paste your results here, e.g. 'Glucose: 95 mg/dL'"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
      />

      <div className="action-row">
        <button className="primary-btn" onClick={onAnalyze} type="button">
          Analyze
        </button>
        <button className="secondary-btn" onClick={onClear} type="button">
          Clear
        </button>
      </div>

      {error && <div className="error-box">{error}</div>}

      {result && meta && (
        <div className={`verdict ${meta.className}`}>
          <h2>{meta.title}</h2>
          <p>{result.summary}</p>

          {result.findings.length > 0 && (
            <table className="findings">
              <thead>
                <tr>
                  <th>Marker</th>
                  <th>Value</th>
                  <th>Normal range</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {result.findings.map((f, i) => (
                  <tr key={i} className={`row-${f.status}`}>
                    <td>{f.label}</td>
                    <td>
                      {f.value} {f.unit}
                    </td>
                    <td>
                      {f.normalRange[0]}–{f.normalRange[1]} {f.unit}
                    </td>
                    <td className="status-cell">{f.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <p className="disclaimer">
            This tool is informational and is not a substitute for professional
            medical advice. If you feel unwell, contact your doctor or
            emergency services.
          </p>
        </div>
      )}
    </div>
  );
};

export default MedicalAnalyzer;
