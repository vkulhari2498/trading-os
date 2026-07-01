import { describe, it, expect, vi } from 'vitest';
import { eventBus } from '../events/domain-events';

describe('eventBus', () => {
  it('calls registered handlers when matching event is emitted', async () => {
    const handler = vi.fn();
    eventBus.on('test.event', handler);

    await eventBus.emit({
      id: '1', type: 'test.event', occurredAt: new Date(), payload: { foo: 'bar' },
    });

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does not call handlers for different event types', async () => {
    const handler = vi.fn();
    eventBus.on('other.event', handler);

    await eventBus.emit({
      id: '2', type: 'unrelated.event', occurredAt: new Date(), payload: {},
    });

    expect(handler).not.toHaveBeenCalled();
  });

  it('calls multiple handlers registered for the same event', async () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    eventBus.on('multi.event', handler1);
    eventBus.on('multi.event', handler2);

    await eventBus.emit({
      id: '3', type: 'multi.event', occurredAt: new Date(), payload: {},
    });

    expect(handler1).toHaveBeenCalledTimes(1);
    expect(handler2).toHaveBeenCalledTimes(1);
  });
});
