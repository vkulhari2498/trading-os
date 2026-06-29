import type { BaseEntity, Currency, ID, Timeframe } from './common';

export type TradeDirection = 'LONG' | 'SHORT';
export type TradeStatus = 'PLANNED' | 'OPEN' | 'CLOSED' | 'CANCELLED' | 'ARCHIVED';
export type AssetClass = 'FOREX' | 'STOCKS' | 'FUTURES' | 'CRYPTO' | 'OPTIONS' | 'CFD';
export type SessionType = 'ASIA' | 'LONDON' | 'NEW_YORK' | 'OVERLAP' | 'CUSTOM';
export type TradeGrade = 'A' | 'B' | 'C' | 'D' | 'F';
export type MistakeCategory =
  | 'FOMO' | 'REVENGE' | 'OVERSIZE' | 'EARLY_EXIT'
  | 'LATE_ENTRY' | 'NO_PLAN' | 'RULE_BREAK' | 'EMOTIONAL' | 'OTHER';

export interface Trade extends BaseEntity {
  userId: ID;
  symbol: string;
  assetClass: AssetClass;
  direction: TradeDirection;
  status: TradeStatus;
  strategyId?: ID;
  plannedEntry?: number;
  plannedStopLoss?: number;
  plannedTakeProfit?: number;
  plannedRiskAmount?: number;
  plannedRRR?: number;
  entryPrice?: number;
  exitPrice?: number;
  entryTime?: Date;
  exitTime?: Date;
  quantity?: number;
  grossPnL?: number;
  netPnL?: number;
  fees?: number;
  rMultiple?: number;
  session?: SessionType;
  timeframe?: Timeframe;
  currency: Currency;
  tags: string[];
  grade?: TradeGrade;
  mistakes: MistakeCategory[];
  notes?: string;
  isReviewed: boolean;
  reviewedAt?: Date;
}

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  required: boolean;
}

export interface TradePlan extends BaseEntity {
  tradeId: ID;
  userId: ID;
  symbol: string;
  direction: TradeDirection;
  thesis: string;
  entryTrigger: string;
  invalidation: string;
  riskAmount: number;
  riskPercent: number;
  targetRRR: number;
  checklistCompleted: boolean;
  checklistItems: ChecklistItem[];
}

export interface Strategy extends BaseEntity {
  userId: ID;
  name: string;
  description: string;
  assetClasses: AssetClass[];
  timeframes: Timeframe[];
  rules: string[];
  isActive: boolean;
  version: number;
}
