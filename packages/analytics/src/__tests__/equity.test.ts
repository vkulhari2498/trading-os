import { describe, it, expect } from 'vitest';
import { buildEquityCurve, maxDrawdown } from '../equity';

describe('buildEquityCurve', () => {
  it('builds a running equity curve from starting balance', () => {
    const trades = [
      { netPnL: 100, exitTime: new Date('2025-01-01'), createdAt: new Date('2025-01-01') },
      { netPnL: -50, exitTime: new Date('2025-01-02'), createdAt: new Date('2025-01-02') },
    ];
    const curve = buildEquityCurve(trades, 1000);
    expect(curve).toHaveLength(2);
    expect(curve[0]?.equity).toBe(1100);
    expect(curve[1]?.equity).toBe(1050);
  });

  it('sorts trades chronologically before building curve', () => {
    const trades = [
      { netPnL: 50, exitTime: new Date('2025-01-02'), createdAt: new Date('2025-01-02') },
      { netPnL: 100, exitTime: new Date('2025-01-01'), createdAt: new Date('2025-01-01') },
    ];
    const curve = buildEquityCurve(trades, 1000);
    expect(curve[0]?.equity).toBe(1100); // Jan 1 trade processed first
    expect(curve[1]?.equity).toBe(1150);
  });

  it('tracks drawdown from peak equity', () => {
    const trades = [
      { netPnL: 200, exitTime: new Date('2025-01-01'), createdAt: new Date('2025-01-01') },
      { netPnL: -100, exitTime: new Date('2025-01-02'), createdAt: new Date('2025-01-02') },
    ];
    const curve = buildEquityCurve(trades, 1000);
    expect(curve[1]?.drawdown).toBe(100); // peak 1200, now 1100
  });
});

describe('maxDrawdown', () => {
  it('returns zero for empty curve', () => {
    expect(maxDrawdown([])).toEqual({ amount: 0, percent: 0 });
  });

  it('finds the maximum drawdown point in the curve', () => {
    const curve = [
      { date: new Date(), equity: 1100, drawdown: 0, drawdownPercent: 0, tradeCount: 1 },
      { date: new Date(), equity: 900, drawdown: 200, drawdownPercent: 18.2, tradeCount: 2 },
      { date: new Date(), equity: 1000, drawdown: 100, drawdownPercent: 9.1, tradeCount: 3 },
    ];
    const result = maxDrawdown(curve);
    expect(result.amount).toBe(200);
  });
});
