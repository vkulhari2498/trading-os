export const ASSET_CLASSES = ['FOREX', 'STOCKS', 'FUTURES', 'CRYPTO', 'OPTIONS', 'CFD'] as const;
export const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1M'] as const;
export const SESSIONS = ['ASIA', 'LONDON', 'NEW_YORK', 'OVERLAP', 'CUSTOM'] as const;
export const TRADE_GRADES = ['A', 'B', 'C', 'D', 'F'] as const;
export const MISTAKE_CATEGORIES = [
  'FOMO', 'REVENGE', 'OVERSIZE', 'EARLY_EXIT',
  'LATE_ENTRY', 'NO_PLAN', 'RULE_BREAK', 'EMOTIONAL', 'OTHER',
] as const;

export const DEFAULT_RISK_PERCENT = 1;
export const DEFAULT_ACCOUNT_SIZE = 10000;
export const MIN_RRR = 1.5;
