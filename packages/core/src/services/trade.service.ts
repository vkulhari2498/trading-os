import { db } from '@tradingos/db';
import type { CreateTradeInput, UpdateTradeInput } from '@tradingos/shared';
import { NotFoundError, ForbiddenError } from '../errors/app-errors';
import { eventBus } from '../events/domain-events';

export class TradeService {
  async createTrade(userId: string, input: CreateTradeInput) {
    const trade = await db.trade.create({
      data: {
        userId,
        symbol: input.symbol.toUpperCase(),
        assetClass: input.assetClass,
        direction: input.direction,
        currency: input.currency ?? 'USD',
        status: 'PLANNED',
        strategyId: input.strategyId,
        plannedEntry: input.plannedEntry,
        plannedStopLoss: input.plannedStopLoss,
        plannedTakeProfit: input.plannedTakeProfit,
        plannedRiskAmount: input.plannedRiskAmount,
        timeframe: input.timeframe,
        session: input.session,
        tags: input.tags ?? [],
        notes: input.notes,
      },
    });

    await eventBus.emit({
      id: crypto.randomUUID(),
      type: 'trade.created',
      occurredAt: new Date(),
      payload: { tradeId: trade.id, userId, symbol: trade.symbol, direction: trade.direction },
    });

    return trade;
  }

  async getTrade(userId: string, tradeId: string) {
    const trade = await db.trade.findUnique({
      where: { id: tradeId },
      include: { plan: true, executions: true, attachments: true, strategy: true },
    });
    if (!trade) throw new NotFoundError('Trade', tradeId);
    if (trade.userId !== userId) throw new ForbiddenError();
    return trade;
  }

  async getUserTrades(userId: string, filters?: { status?: string; symbol?: string }) {
    return db.trade.findMany({
      where: {
        userId,
        ...(filters?.status ? { status: filters.status as never } : {}),
        ...(filters?.symbol ? { symbol: filters.symbol.toUpperCase() } : {}),
      },
      include: { strategy: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500, // hard ceiling to prevent unbounded queries
    });
  }

  async getUserTradesPaginated(
    userId: string,
    filters: { status?: string; symbol?: string; cursor?: string; limit?: number } = {}
  ) {
    const limit = Math.min(filters.limit ?? 50, 200);

    const trades = await db.trade.findMany({
      where: {
        userId,
        ...(filters.status ? { status: filters.status as never } : {}),
        ...(filters.symbol ? { symbol: filters.symbol.toUpperCase() } : {}),
      },
      include: { strategy: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
    });

    const hasMore = trades.length > limit;
    const items = hasMore ? trades.slice(0, limit) : trades;
    const nextCursor = hasMore ? items[items.length - 1]?.id : null;

    return { items, nextCursor, hasMore };
  }

  async closeTrade(userId: string, tradeId: string, exitPrice: number) {
    const existing = await this.getTrade(userId, tradeId);
    const grossPnL =
      existing.entryPrice && existing.quantity
        ? existing.direction === 'LONG'
          ? (exitPrice - existing.entryPrice) * existing.quantity
          : (existing.entryPrice - exitPrice) * existing.quantity
        : 0;
    const netPnL = grossPnL - (existing.fees ?? 0);
    const rMultiple =
      existing.plannedRiskAmount && existing.plannedRiskAmount > 0
        ? netPnL / existing.plannedRiskAmount
        : 0;

    const trade = await db.trade.update({
      where: { id: tradeId },
      data: { exitPrice, exitTime: new Date(), status: 'CLOSED', grossPnL, netPnL, rMultiple },
    });

    await eventBus.emit({
      id: crypto.randomUUID(),
      type: 'trade.closed',
      occurredAt: new Date(),
      payload: { tradeId, userId, netPnL, rMultiple },
    });

    return trade;
  }
  async deleteTrade(userId: string, tradeId: string) {
    await this.getTrade(userId, tradeId);
    await db.trade.update({
      where: { id: tradeId },
      data: { status: 'ARCHIVED' },
    });
  }
}

export const tradeService = new TradeService();
