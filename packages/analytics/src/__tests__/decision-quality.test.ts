import { describe, it, expect } from 'vitest';
import { computeDecisionQualityScore } from '../decision-quality';

describe('computeDecisionQualityScore', () => {
  it('returns zeroed score for empty trades', () => {
    const result = computeDecisionQualityScore([]);
    expect(result.overall).toBe(0);
    expect(result.trend).toBe('STABLE');
  });

  it('gives full planning score when all trades have completed checklists', () => {
    const trades = [
      { isReviewed: true, plan: { checklistCompleted: true }, grade: 'A', mistakes: [], rMultiple: 1 },
      { isReviewed: true, plan: { checklistCompleted: true }, grade: 'B', mistakes: [], rMultiple: 0.5 },
    ];
    const result = computeDecisionQualityScore(trades);
    expect(result.planningScore).toBe(100);
    expect(result.reviewScore).toBe(100);
  });

  it('detects improving trend when score rises', () => {
    const trades = [
      { isReviewed: true, plan: { checklistCompleted: true }, grade: 'A', mistakes: [], rMultiple: 1 },
    ];
    const result = computeDecisionQualityScore(trades, 50);
    expect(result.trend).toBe('IMPROVING');
  });

  it('detects declining trend when score falls', () => {
    const trades = [
      { isReviewed: false, plan: null, grade: 'F', mistakes: ['FOMO'], rMultiple: -1 },
    ];
    const result = computeDecisionQualityScore(trades, 90);
    expect(result.trend).toBe('DECLINING');
  });
});
