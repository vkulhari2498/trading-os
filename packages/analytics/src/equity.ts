import type { EquityPoint } from '@tradingos/shared';

export function buildEquityCurve(
  trades: { netPnL: number; exitTime: Date | null; createdAt: Date }[],
  startingEquity: number,
): EquityPoint[] {
  let equity = startingEquity;
  let peak = equity;
  const curve: EquityPoint[] = [];

  const sorted = [...trades].sort(
    (a, b) => (a.exitTime ?? a.createdAt).getTime() - (b.exitTime ?? b.createdAt).getTime(),
  );

  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i]!;
    equity += t.netPnL;
    if (equity > peak) peak = equity;
    const drawdown = peak - equity;
    const drawdownPercent = peak > 0 ? (drawdown / peak) * 100 : 0;

    curve.push({
      date: t.exitTime ?? t.createdAt,
      equity,
      drawdown,
      drawdownPercent,
      tradeCount: i + 1,
    });
  }

  return curve;
}

export function maxDrawdown(curve: EquityPoint[]): { amount: number; percent: number } {
  if (curve.length === 0) return { amount: 0, percent: 0 };
  const max = curve.reduce((m, p) => (p.drawdown > m.drawdown ? p : m), curve[0]!);
  return { amount: max.drawdown, percent: max.drawdownPercent };
}
