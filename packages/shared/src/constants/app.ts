export const APP_NAME = 'TradingOS';
export const APP_VERSION = '0.1.0';
export const APP_DESCRIPTION = 'The Operating System for Discretionary Traders';

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const FEATURE_FLAGS = {
  AI_REVIEWS: false,
  BROKER_SYNC: false,
  MOBILE: false,
  MARKETPLACE: false,
} as const;
