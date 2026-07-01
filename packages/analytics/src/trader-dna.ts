// ─── Trader DNA Engine ──────────────────────────────────────────────────────
// Computes a 6-axis profile from reviewed trade history.
// Unlocks after 20+ reviewed (graded) trades per the blueprint's Intelligence domain.

export interface TraderDNA {
  patternRecognition: number;  // 0-100
  riskDiscipline: number;
  emotionalControl: number;
  consistency: number;
  adaptability: number;
  learningVelocity: number;
  sampleSize: number;
  calculatedAt: Date;
}

interface DNATrade {
  grade: string | null;
  mistakes: string[];
  rMultiple: number | null;
  netPnL: number | null;
  plannedRiskAmount: number | null;
  isReviewed: boolean;
  createdAt: Date;
}

const GRADE_SCORE: Record<string, number> = { A: 100, B: 80, C: 60, D: 40, F: 20 };

export function computeTraderDNA(trades: DNATrade[]): TraderDNA | null {
  const reviewed = trades.filter((t) => t.grade != null);
  if (reviewed.length < 20) return null;

  // Pattern Recognition: average grade score (proxy for setup quality recognition)
  const patternRecognition = reviewed.reduce((s, t) => s + (GRADE_SCORE[t.grade!] ?? 50), 0) / reviewed.length;

  // Risk Discipline: % of trades where risk amount was actually set (planned) and not blown through
  const withRisk = trades.filter((t) => t.plannedRiskAmount != null && t.plannedRiskAmount > 0);
  const riskRespected = withRisk.filter((t) => {
    if (t.plannedRiskAmount == null || t.netPnL == null) return true;
    return t.netPnL >= -t.plannedRiskAmount * 1.2; // allow 20% slippage tolerance
  });
  const riskDiscipline = withRisk.length > 0 ? (riskRespected.length / withRisk.length) * 100 : 50;

  // Emotional Control: inverse of emotional/FOMO/revenge mistake frequency
  const emotionalMistakes = trades.filter((t) =>
    t.mistakes.some((m) => ['FOMO', 'REVENGE', 'EMOTIONAL'].includes(m))
  ).length;
  const emotionalControl = Math.max(0, 100 - (emotionalMistakes / trades.length) * 150);

  // Consistency: inverse of R-multiple standard deviation
  const rValues = trades.map((t) => t.rMultiple ?? 0);
  const mean = rValues.reduce((s, r) => s + r, 0) / rValues.length;
  const variance = rValues.reduce((s, r) => s + (r - mean) ** 2, 0) / rValues.length;
  const stdDev = Math.sqrt(variance);
  const consistency = Math.max(0, 100 - stdDev * 18);

  // Adaptability: compare first-half vs second-half win rate — improvement = adaptability
  const sorted = [...trades].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const mid = Math.floor(sorted.length / 2);
  const firstHalf = sorted.slice(0, mid);
  const secondHalf = sorted.slice(mid);
  const firstWinRate = firstHalf.filter((t) => (t.netPnL ?? 0) > 0).length / Math.max(1, firstHalf.length);
  const secondWinRate = secondHalf.filter((t) => (t.netPnL ?? 0) > 0).length / Math.max(1, secondHalf.length);
  const adaptability = Math.min(100, Math.max(0, 50 + (secondWinRate - firstWinRate) * 200));

  // Learning Velocity: review coverage trend (are recent trades reviewed faster/more consistently?)
  const recentTrades = sorted.slice(-20);
  const recentReviewRate = recentTrades.filter((t) => t.isReviewed).length / recentTrades.length;
  const learningVelocity = recentReviewRate * 100;

  return {
    patternRecognition: Math.round(patternRecognition),
    riskDiscipline: Math.round(riskDiscipline),
    emotionalControl: Math.round(emotionalControl),
    consistency: Math.round(consistency),
    adaptability: Math.round(adaptability),
    learningVelocity: Math.round(learningVelocity),
    sampleSize: reviewed.length,
    calculatedAt: new Date(),
  };
}
