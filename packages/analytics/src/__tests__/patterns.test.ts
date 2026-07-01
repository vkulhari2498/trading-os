import { describe, it, expect } from 'vitest';
import { detectPatterns } from '../patterns';

function makeTrade(overrides: Partial<Parameters<typeof detectPatterns>[0][0]> = {}) {
  return {
    netPnL: 0, rMultiple: 0, session: null, symbol: 'TEST',
    mistakes: [] as string[], entryTime: null, createdAt: new Date('2025-01-01'),
    ...overrides,
  };
}

describe('detectPatterns', () => {
  it('returns empty array below minimum sample size', () => {
    const trades = [makeTrade(), makeTrade()];
    expect(detectPatterns(trades)).toEqual([]);
  });

  it('detects a recurring losing symbol', () => {
    const trades = Array.from({ length: 6 }, () => makeTrade({ symbol: 'BADSTOCK', netPnL: -50 }));
    const patterns = detectPatterns(trades);
    const symbolPattern = patterns.find((p) => p.id === 'symbol-BADSTOCK');
    expect(symbolPattern).toBeDefined();
    expect(symbolPattern?.type).toBe('warning');
  });

  it('detects mistake correlation with negative R-multiple', () => {
    const trades = [
      ...Array.from({ length: 6 }, () => makeTrade({ mistakes: ['FOMO'], rMultiple: -1, netPnL: -50 })),
      ...Array.from({ length: 6 }, () => makeTrade({ mistakes: [], rMultiple: 1, netPnL: 100 })),
    ];
    const patterns = detectPatterns(trades);
    const mistakePattern = patterns.find((p) => p.id === 'mistake-FOMO');
    expect(mistakePattern).toBeDefined();
  });

  it('assigns higher confidence to larger sample sizes', () => {
    const trades = Array.from({ length: 25 }, () => makeTrade({ symbol: 'LOSER', netPnL: -50 }));
    const patterns = detectPatterns(trades);
    const pattern = patterns.find((p) => p.id === 'symbol-LOSER');
    expect(pattern?.confidence).toBe('high');
  });
});
