export function calculateRMultiple(
  direction: 'LONG' | 'SHORT',
  entry: number,
  exit: number,
  stopLoss: number,
): number {
  const risk = Math.abs(entry - stopLoss);
  if (risk === 0) return 0;
  const pnl = direction === 'LONG' ? exit - entry : entry - exit;
  return pnl / risk;
}

export function calculateRiskAmount(
  accountSize: number,
  riskPercent: number,
): number {
  return (accountSize * riskPercent) / 100;
}

export function calculatePositionSize(
  riskAmount: number,
  entry: number,
  stopLoss: number,
): number {
  const riskPerUnit = Math.abs(entry - stopLoss);
  if (riskPerUnit === 0) return 0;
  return riskAmount / riskPerUnit;
}

export function calculateExpectancy(
  winRate: number,
  avgWin: number,
  avgLoss: number,
): number {
  const lossRate = 1 - winRate;
  return winRate * avgWin - lossRate * Math.abs(avgLoss);
}

export function calculateProfitFactor(grossWins: number, grossLosses: number): number {
  if (grossLosses === 0) return grossWins > 0 ? Infinity : 0;
  return grossWins / Math.abs(grossLosses);
}
