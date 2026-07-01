import { describe, it, expect } from 'vitest';
import { computeTraderDNA } from '../trader-dna';

function makeTrade(overrides: Partial<Parameters<typeof computeTraderDNA>[0][0]> = {}) {
  return {
    grade: 'B', mistakes: [] as string[], rMultiple: 1, netPnL: 100,
    plannedRiskAmount: 100, isReviewed: true, createdAt: new Date('2025-01-01'),
    ...overrides,
  };
}

describe('computeTraderDNA', () => {
  it('returns null below 20 reviewed trades', () => {
    const trades = Array.from({ length: 19 }, () => makeTrade());
    expect(computeTraderDNA(trades)).toBeNull();
  });

  it('computes a full DNA profile at 20+ reviewed trades', () => {
    const trades = Array.from({ length: 20 }, () => makeTrade());
    const dna = computeTraderDNA(trades);
    expect(dna).not.toBeNull();
    expect(dna?.sampleSize).toBe(20);
    expect(dna?.patternRecognition).toBeGreaterThan(0);
  });

  it('penalizes emotional control for FOMO/revenge mistakes', () => {
    const cleanTrades = Array.from({ length: 20 }, () => makeTrade({ mistakes: [] }));
    const messyTrades = Array.from({ length: 20 }, () => makeTrade({ mistakes: ['FOMO', 'REVENGE'] }));

    const cleanDna = computeTraderDNA(cleanTrades);
    const messyDna = computeTraderDNA(messyTrades);

    expect(cleanDna!.emotionalControl).toBeGreaterThan(messyDna!.emotionalControl);
  });

  it('gives high pattern recognition for consistently A-graded trades', () => {
    const trades = Array.from({ length: 20 }, () => makeTrade({ grade: 'A' }));
    const dna = computeTraderDNA(trades);
    expect(dna?.patternRecognition).toBe(100);
  });
});
