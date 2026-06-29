import type { PerformanceMetrics } from '@tradingos/shared';

interface ClosedTrade {
  netPnL: number;
  grossPnL: number | null;
  rMultiple: number | null;
  fees: number;
}

export function computePerformanceMetrics(trades: ClosedTrade[]): PerformanceMetrics {
  if (trades.length === 0) {
    return {
      totalTrades: 0, winRate: 0, profitFactor: 0, expectancy: 0,
      averageRMultiple: 0, averageWin: 0, averageLoss: 0,
      largestWin: 0, largestLoss: 0, maxDrawdown: 0, maxDrawdownPercent: 0,
      grossPnL: 0, netPnL: 0, totalFees: 0, consecutiveWins: 0, consecutiveLosses: 0,
    };
  }

  const wins = trades.filter((t) => t.netPnL > 0);
  const losses = trades.filter((t) => t.netPnL < 0);
  const winRate = wins.length / trades.length;

  const grossWins = wins.reduce((s, t) => s + t.netPnL, 0);
  const grossLosses = Math.abs(losses.reduce((s, t) => s + t.netPnL, 0));
  const profitFactor = grossLosses === 0 ? grossWins : grossWins / grossLosses;

  const avgWin = wins.length > 0 ? grossWins / wins.length : 0;
  const avgLoss = losses.length > 0 ? grossLosses / losses.length : 0;
  const expectancy = winRate * avgWin - (1 - winRate) * avgLoss;

  const rValues = trades.map((t) => t.rMultiple ?? 0);
  const avgR = rValues.reduce((s, r) => s + r, 0) / rValues.length;

  const netPnLs = trades.map((t) => t.netPnL);
  const netPnL = netPnLs.reduce((s, p) => s + p, 0);
  const totalFees = trades.reduce((s, t) => s + t.fees, 0);

  // Max consecutive wins/losses
  let maxWins = 0, maxLosses = 0, curWins = 0, curLosses = 0;
  for (const t of trades) {
    if (t.netPnL > 0) { curWins++; curLosses = 0; maxWins = Math.max(maxWins, curWins); }
    else { curLosses++; curWins = 0; maxLosses = Math.max(maxLosses, curLosses); }
  }

  return {
    totalTrades: trades.length,
    winRate,
    profitFactor,
    expectancy,
    averageRMultiple: avgR,
    averageWin: avgWin,
    averageLoss: avgLoss,
    largestWin: Math.max(...wins.map((t) => t.netPnL), 0),
    largestLoss: Math.min(...losses.map((t) => t.netPnL), 0),
    maxDrawdown: 0, // computed in equity module
    maxDrawdownPercent: 0,
    grossPnL: trades.reduce((s, t) => s + (t.grossPnL ?? t.netPnL), 0),
    netPnL,
    totalFees,
    consecutiveWins: maxWins,
    consecutiveLosses: maxLosses,
  };
}
