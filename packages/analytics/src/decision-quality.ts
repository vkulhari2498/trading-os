import type { DecisionQualityScore } from '@tradingos/shared';

interface TradeForDQS {
  isReviewed: boolean;
  plan: { checklistCompleted: boolean } | null;
  grade: string | null;
  mistakes: string[];
  rMultiple: number | null;
}

export function computeDecisionQualityScore(
  trades: TradeForDQS[],
  previousScore?: number,
): DecisionQualityScore {
  if (trades.length === 0) {
    return {
      overall: 0, planningScore: 0, executionScore: 0,
      disciplineScore: 0, reviewScore: 0, consistency: 0,
      trend: 'STABLE', calculatedAt: new Date(),
    };
  }

  const planningScore =
    (trades.filter((t) => t.plan?.checklistCompleted).length / trades.length) * 100;

  const reviewScore =
    (trades.filter((t) => t.isReviewed).length / trades.length) * 100;

  const disciplineScore =
    (trades.filter((t) => t.mistakes.length === 0).length / trades.length) * 100;

  // Grade distribution → execution score
  const gradeMap: Record<string, number> = { A: 100, B: 80, C: 60, D: 40, F: 20 };
  const gradedTrades = trades.filter((t) => t.grade);
  const executionScore =
    gradedTrades.length > 0
      ? gradedTrades.reduce((s, t) => s + (gradeMap[t.grade!] ?? 0), 0) / gradedTrades.length
      : 50;

  const overall = planningScore * 0.3 + executionScore * 0.3 + disciplineScore * 0.25 + reviewScore * 0.15;

  const trend: 'IMPROVING' | 'STABLE' | 'DECLINING' =
    previousScore == null ? 'STABLE'
      : overall > previousScore + 2 ? 'IMPROVING'
      : overall < previousScore - 2 ? 'DECLINING'
      : 'STABLE';

  // Consistency: std deviation of R-multiples
  const rValues = trades.map((t) => t.rMultiple ?? 0);
  const mean = rValues.reduce((s, r) => s + r, 0) / rValues.length;
  const variance = rValues.reduce((s, r) => s + (r - mean) ** 2, 0) / rValues.length;
  const stdDev = Math.sqrt(variance);
  const consistency = Math.max(0, 100 - stdDev * 20);

  return {
    overall: Math.round(overall),
    planningScore: Math.round(planningScore),
    executionScore: Math.round(executionScore),
    disciplineScore: Math.round(disciplineScore),
    reviewScore: Math.round(reviewScore),
    consistency: Math.round(consistency),
    trend,
    calculatedAt: new Date(),
  };
}
