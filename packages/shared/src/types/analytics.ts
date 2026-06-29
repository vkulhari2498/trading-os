export interface PerformanceMetrics {
  totalTrades: number;
  winRate: number;
  profitFactor: number;
  expectancy: number;
  averageRMultiple: number;
  averageWin: number;
  averageLoss: number;
  largestWin: number;
  largestLoss: number;
  maxDrawdown: number;
  maxDrawdownPercent: number;
  grossPnL: number;
  netPnL: number;
  totalFees: number;
  consecutiveWins: number;
  consecutiveLosses: number;
}

export interface DecisionQualityScore {
  overall: number;
  planningScore: number;
  executionScore: number;
  disciplineScore: number;
  reviewScore: number;
  consistency: number;
  trend: 'IMPROVING' | 'STABLE' | 'DECLINING';
  calculatedAt: Date;
}

export interface EquityPoint {
  date: Date;
  equity: number;
  drawdown: number;
  drawdownPercent: number;
  tradeCount: number;
}
