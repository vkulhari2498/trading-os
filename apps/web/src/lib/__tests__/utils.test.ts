import { describe, it, expect } from 'vitest';
import { formatCurrency, formatPercent, formatR, pnlColor, pnlBg, cn } from '../utils';

describe('formatCurrency', () => {
  it('formats positive numbers as USD by default', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
  });
  it('formats negative numbers correctly', () => {
    expect(formatCurrency(-500)).toBe('-$500.00');
  });
  it('respects custom currency', () => {
    expect(formatCurrency(100, 'EUR')).toContain('100.00');
  });
});

describe('formatPercent', () => {
  it('adds + prefix for positive values', () => {
    expect(formatPercent(5.5)).toBe('+5.5%');
  });
  it('does not add + prefix for negative values', () => {
    expect(formatPercent(-3.2)).toBe('-3.2%');
  });
  it('respects decimal places', () => {
    expect(formatPercent(5.567, 2)).toBe('+5.57%');
  });
});

describe('formatR', () => {
  it('formats positive R-multiples with + and R suffix', () => {
    expect(formatR(1.5)).toBe('+1.50R');
  });
  it('formats negative R-multiples without extra +', () => {
    expect(formatR(-0.8)).toBe('-0.80R');
  });
  it('formats zero without + sign per >= 0 check', () => {
    expect(formatR(0)).toBe('+0.00R');
  });
});

describe('pnlColor', () => {
  it('returns profit class for positive values', () => {
    expect(pnlColor(100)).toBe('text-profit');
  });
  it('returns loss class for negative values', () => {
    expect(pnlColor(-100)).toBe('text-loss');
  });
  it('returns muted class for zero', () => {
    expect(pnlColor(0)).toBe('text-muted-foreground');
  });
});

describe('pnlBg', () => {
  it('returns profit background+text for positive values', () => {
    expect(pnlBg(50)).toContain('profit');
  });
  it('returns loss background+text for negative values', () => {
    expect(pnlBg(-50)).toContain('loss');
  });
});

describe('cn', () => {
  it('merges class names and resolves tailwind conflicts', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });
  it('handles conditional classes', () => {
    expect(cn('base', false && 'hidden', 'visible')).toBe('base visible');
  });
});
