// Reference ranges for common lab markers and vitals.
// Sources: typical adult reference ranges used by Mayo Clinic, AHA, ADA.
// `critical` triggers an urgent recommendation; `abnormal` schedules a visit.
const MARKERS = [
  {
    key: "glucose",
    label: "Fasting glucose",
    unit: "mg/dL",
    aliases: ["glucose", "fasting glucose", "blood sugar", "fbs"],
    normal: [70, 99],
    abnormal: [54, 250],
    critical: [40, 400],
  },
  {
    key: "hemoglobin",
    label: "Hemoglobin",
    unit: "g/dL",
    aliases: ["hemoglobin", "haemoglobin", "hgb", "hb"],
    normal: [12, 17.5],
    abnormal: [9, 20],
    critical: [7, 21],
  },
  {
    key: "wbc",
    label: "White blood cells",
    unit: "K/uL",
    aliases: ["wbc", "white blood cells", "leukocytes"],
    normal: [4, 11],
    abnormal: [3, 15],
    critical: [2, 25],
  },
  {
    key: "platelets",
    label: "Platelets",
    unit: "K/uL",
    aliases: ["platelets", "plt", "thrombocytes"],
    normal: [150, 450],
    abnormal: [100, 600],
    critical: [50, 1000],
  },
  {
    key: "cholesterol",
    label: "Total cholesterol",
    unit: "mg/dL",
    aliases: ["cholesterol", "total cholesterol"],
    normal: [0, 200],
    abnormal: [0, 240],
    critical: [0, 320],
  },
  {
    key: "ldl",
    label: "LDL cholesterol",
    unit: "mg/dL",
    aliases: ["ldl"],
    normal: [0, 100],
    abnormal: [0, 160],
    critical: [0, 220],
  },
  {
    key: "triglycerides",
    label: "Triglycerides",
    unit: "mg/dL",
    aliases: ["triglycerides", "trig"],
    normal: [0, 150],
    abnormal: [0, 500],
    critical: [0, 1000],
  },
  {
    key: "creatinine",
    label: "Creatinine",
    unit: "mg/dL",
    aliases: ["creatinine"],
    normal: [0.6, 1.3],
    abnormal: [0.4, 2],
    critical: [0.2, 4],
  },
  {
    key: "potassium",
    label: "Potassium",
    unit: "mmol/L",
    aliases: ["potassium", "k+"],
    normal: [3.5, 5],
    abnormal: [3, 5.5],
    critical: [2.5, 6.5],
  },
  {
    key: "sodium",
    label: "Sodium",
    unit: "mmol/L",
    aliases: ["sodium", "na+"],
    normal: [135, 145],
    abnormal: [130, 150],
    critical: [120, 160],
  },
  {
    key: "heartRate",
    label: "Heart rate",
    unit: "bpm",
    aliases: ["heart rate", "pulse", "hr"],
    normal: [60, 100],
    abnormal: [45, 120],
    critical: [35, 160],
  },
  {
    key: "temperature",
    label: "Body temperature",
    unit: "C",
    aliases: ["temperature", "temp", "body temperature"],
    normal: [36.1, 37.5],
    abnormal: [35, 38.5],
    critical: [34, 40],
  },
  {
    key: "systolicBP",
    label: "Systolic blood pressure",
    unit: "mmHg",
    aliases: ["systolic", "systolic bp", "sbp"],
    normal: [90, 130],
    abnormal: [80, 160],
    critical: [70, 180],
  },
  {
    key: "diastolicBP",
    label: "Diastolic blood pressure",
    unit: "mmHg",
    aliases: ["diastolic", "diastolic bp", "dbp"],
    normal: [60, 85],
    abnormal: [50, 100],
    critical: [40, 120],
  },
];

const NUMBER = "(-?\\d+(?:\\.\\d+)?)";

function classify(marker, value) {
  const [normalLow, normalHigh] = marker.normal;
  const [abnormalLow, abnormalHigh] = marker.abnormal;
  const [criticalLow, criticalHigh] = marker.critical;

  if (value < criticalLow || value > criticalHigh) return "critical";
  if (value < abnormalLow || value > abnormalHigh) return "critical";
  if (value < normalLow || value > normalHigh) return "abnormal";
  return "normal";
}

function findMatches(text, marker) {
  const lower = text.toLowerCase();
  const results = [];
  for (const alias of marker.aliases) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Anchor to a line start (or comma/semicolon) so "Cholesterol" doesn't
    // match inside "HDL cholesterol".
    const pattern = new RegExp(
      `(?:^|[\\n,;])\\s*${escaped}\\s*[:=-]?\\s*${NUMBER}`,
      "gim"
    );
    let match;
    while ((match = pattern.exec(lower)) !== null) {
      const value = parseFloat(match[1]);
      if (!Number.isNaN(value)) results.push(value);
    }
  }
  return results;
}

function findBloodPressurePair(text) {
  const pattern = new RegExp(
    `(?:blood\\s*pressure|\\bbp)\\s*[:=-]?\\s*${NUMBER}\\s*\\/\\s*${NUMBER}`,
    "i"
  );
  const match = pattern.exec(text);
  if (!match) return null;
  return { systolic: parseFloat(match[1]), diastolic: parseFloat(match[2]) };
}

export function analyzeMedicalText(rawText) {
  const text = (rawText || "").trim();
  if (!text) {
    return {
      verdict: "unknown",
      summary: "The document looks empty. Please upload a readable result.",
      findings: [],
    };
  }

  const findings = [];
  const seen = new Set();

  const bp = findBloodPressurePair(text);
  if (bp) {
    const sys = MARKERS.find((m) => m.key === "systolicBP");
    const dia = MARKERS.find((m) => m.key === "diastolicBP");
    findings.push({
      label: sys.label,
      value: bp.systolic,
      unit: sys.unit,
      status: classify(sys, bp.systolic),
      normalRange: sys.normal,
    });
    findings.push({
      label: dia.label,
      value: bp.diastolic,
      unit: dia.unit,
      status: classify(dia, bp.diastolic),
      normalRange: dia.normal,
    });
    seen.add("systolicBP");
    seen.add("diastolicBP");
  }

  for (const marker of MARKERS) {
    if (seen.has(marker.key)) continue;
    const values = findMatches(text, marker);
    if (values.length === 0) continue;
    const value = values[0];
    findings.push({
      label: marker.label,
      value,
      unit: marker.unit,
      status: classify(marker, value),
      normalRange: marker.normal,
    });
  }

  if (findings.length === 0) {
    return {
      verdict: "unknown",
      summary:
        "We couldn't recognize any standard lab values. Please use a text-based result with values like 'Glucose: 95 mg/dL'.",
      findings: [],
    };
  }

  const hasCritical = findings.some((f) => f.status === "critical");
  const hasAbnormal = findings.some((f) => f.status === "abnormal");

  if (hasCritical) {
    return {
      verdict: "urgent",
      summary:
        "One or more results are outside safe ranges. Please come to the medical center as soon as possible — or call emergency services if you feel unwell.",
      findings,
    };
  }

  if (hasAbnormal) {
    return {
      verdict: "visit",
      summary:
        "Some results are mildly out of range. We recommend scheduling a non-urgent visit with your doctor at the medical center.",
      findings,
    };
  }

  return {
    verdict: "ok",
    summary:
      "All recognized values are within normal ranges. There is no need to come to the medical center based on these results.",
    findings,
  };
}

export const __test = { MARKERS, classify };
