import type { RiskLabel, RiskLevel, ScanIndicator } from "@/types/scan";

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  label: RiskLabel;
  summary: string;
}

const STATUS_SORT_ORDER: Record<ScanIndicator["status"], number> = {
  danger: 0,
  warning: 1,
  info: 2,
  pass: 3,
};

export function sortIndicators(indicators: ScanIndicator[]): ScanIndicator[] {
  return [...indicators].sort((a, b) => {
    const orderDiff = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
    if (orderDiff !== 0) return orderDiff;
    return b.scoreDelta - a.scoreDelta;
  });
}

export function calculateRiskScore(indicators: ScanIndicator[]): RiskAssessment {
  const rawScore = indicators.reduce(
    (sum, item) => sum + Math.max(0, item.scoreDelta),
    0
  );
  const score = Math.min(100, Math.max(0, rawScore));

  const dangerCount = indicators.filter((i) => i.status === "danger").length;
  const warningCount = indicators.filter((i) => i.status === "warning").length;

  if (score >= 60) {
    return {
      score,
      level: "danger",
      label: "Berbahaya",
      summary: `Ditemukan ${dangerCount} sinyal risiko tinggi. Hindari membuka atau memasukkan data pribadi di tautan ini.`,
    };
  }

  if (score >= 25) {
    const countText =
      dangerCount > 0
        ? `${dangerCount} temuan berisiko tinggi dan ${warningCount} peringatan`
        : `${warningCount} peringatan teknis`;
    return {
      score,
      level: "warning",
      label: "Waspada",
      summary: `Terdapat ${countText}. Periksa kembali alamat domain dan sumber pengirim sebelum melanjutkan.`,
    };
  }

  return {
    score,
    level: "safe",
    label: "Aman",
    summary:
      "Tidak ada pola phishing mencolok yang terdeteksi dari pemeriksaan saat ini. Tetap pastikan sumber pengirim Anda kenal.",
  };
}
