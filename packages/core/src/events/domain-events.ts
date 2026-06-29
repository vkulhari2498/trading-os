export interface DomainEvent {
  id: string;
  type: string;
  occurredAt: Date;
  payload: Record<string, unknown>;
}

export interface TradeCreatedEvent extends DomainEvent {
  type: 'trade.created';
  payload: { tradeId: string; userId: string; symbol: string; direction: string };
}

export interface TradeClosedEvent extends DomainEvent {
  type: 'trade.closed';
  payload: { tradeId: string; userId: string; netPnL: number; rMultiple: number };
}

export type TradingEvent = TradeCreatedEvent | TradeClosedEvent;

type EventHandler<T extends DomainEvent> = (event: T) => Promise<void>;

class EventBus {
  private handlers = new Map<string, EventHandler<DomainEvent>[]>();

  on<T extends DomainEvent>(eventType: string, handler: EventHandler<T>): void {
    const existing = this.handlers.get(eventType) ?? [];
    this.handlers.set(eventType, [...existing, handler as EventHandler<DomainEvent>]);
  }

  async emit<T extends DomainEvent>(event: T): Promise<void> {
    const handlers = this.handlers.get(event.type) ?? [];
    await Promise.all(handlers.map((h) => h(event)));
  }
}

export const eventBus = new EventBus();
