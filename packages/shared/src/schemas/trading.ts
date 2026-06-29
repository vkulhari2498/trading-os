import { z } from 'zod';

export const CreateTradeSchema = z.object({
  symbol: z.string().min(1).max(20),
  assetClass: z.enum(['FOREX', 'STOCKS', 'FUTURES', 'CRYPTO', 'OPTIONS', 'CFD']),
  direction: z.enum(['LONG', 'SHORT']),
  currency: z.enum(['USD', 'EUR', 'GBP', 'JPY', 'BTC', 'ETH']).default('USD'),
  strategyId: z.string().optional(),
  plannedEntry: z.number().positive().optional(),
  plannedStopLoss: z.number().positive().optional(),
  plannedTakeProfit: z.number().positive().optional(),
  plannedRiskAmount: z.number().positive().optional(),
  timeframe: z.enum(['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1M']).optional(),
  session: z.enum(['ASIA', 'LONDON', 'NEW_YORK', 'OVERLAP', 'CUSTOM']).optional(),
  tags: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

export type CreateTradeInput = z.infer<typeof CreateTradeSchema>;

export const UpdateTradeSchema = CreateTradeSchema.partial().extend({
  entryPrice: z.number().positive().optional(),
  exitPrice: z.number().positive().optional(),
  entryTime: z.date().optional(),
  exitTime: z.date().optional(),
  quantity: z.number().positive().optional(),
  grossPnL: z.number().optional(),
  netPnL: z.number().optional(),
  fees: z.number().min(0).optional(),
  grade: z.enum(['A', 'B', 'C', 'D', 'F']).optional(),
  mistakes: z.array(z.enum(['FOMO', 'REVENGE', 'OVERSIZE', 'EARLY_EXIT', 'LATE_ENTRY', 'NO_PLAN', 'RULE_BREAK', 'EMOTIONAL', 'OTHER'])).default([]),
  isReviewed: z.boolean().optional(),
});

export type UpdateTradeInput = z.infer<typeof UpdateTradeSchema>;
