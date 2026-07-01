import { describe, it, expect } from 'vitest';
import { computePerformanceMetrics } from '../performance';

describe('computePerformanceMetrics', () => {
  it('returns zeroed metrics for empty trade list', () => {
    const result = computePerformanceMetrics([]);
    expect(result.totalTrades).toBe(0);
    expect(result.winRate).toBe(0);
    expect(result.profitFactor).toBe(0);
  });

  it('calculates win rate correctly', () => {
    const trades = [
      { netPnL: 100, grossPnL: 100, rMultiple: 1, fees: 0 },
      { netPnL: -50, grossPnL: -50, rMultiple: -0.5, fees: 0 },
      { netPnL: 200, grossPnL: 200, rMultiple: 2, fees: 0 },
    ];
    const result = computePerformanceMetrics(trades);
    expect(result.totalTrades).toBe(3);
    expect(result.winRate).toBeCloseTo(2 / 3);
  });

  it('calculates profit factor as gross wins / gross losses', () => {
    const trades = [
      { netPnL: 300, grossPnL: 300, rMultiple: 3, fees: 0 },
      { netPnL: -100, grossPnL: -100, rMultiple: -1, fees: 0 },
    ];
    const result = computePerformanceMetrics(trades);
    expect(result.profitFactor).toBeCloseTo(3);
  });

  it('handles all-winning trades with infinite profit factor', () => {
    const trades = [{ netPnL: 100, grossPnL: 100, rMultiple: 1, fees: 0 }];
    const result = computePerformanceMetrics(trades);
    expect(result.profitFactor).toBe(100);
  });

  it('tracks max consecutive wins and losses', () => {
    const trades = [
      { netPnL: 10, grossPnL: 10, rMultiple: 0.1, fees: 0 },
      { netPnL: 10, grossPnL: 10, rMultiple: 0.1, fees: 0 },
      { netPnL: -10, grossPnL: -10, rMultiple: -0.1, fees: 0 },
      { netPnL: -10, grossPnL: -10, rMultiple: -0.1, fees: 0 },
      { netPnL: -10, grossPnL: -10, rMultiple: -0.1, fees: 0 },
    ];
    const result = computePerformanceMetrics(trades);
    expect(result.consecutiveWins).toBe(2);
    expect(result.consecutiveLosses).toBe(3);
  });

  it('computes expectancy from win rate and avg win/loss', () => {
    const trades = [
      { netPnL: 100, grossPnL: 100, rMultiple: 1, fees: 0 },
      { netPnL: -50, grossPnL: -50, rMultiple: -0.5, fees: 0 },
    ];
    const result = computePerformanceMetrics(trades);
    // winRate=0.5, avgWin=100, avgLoss=50 -> expectancy = 0.5*100 - 0.5*50 = 25
    expect(result.expectancy).toBeCloseTo(25);
  });
});
