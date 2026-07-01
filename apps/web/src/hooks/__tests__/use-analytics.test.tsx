import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAnalytics } from '../use-analytics';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('useAnalytics', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns fallback analytics object when API returns non-ok status', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Unauthorized' }),
    } as Response);

    const { result } = renderHook(() => useAnalytics(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual({
      metrics: {
        totalTrades: 0,
        winRate: 0,
        profitFactor: 0,
        expectancy: 0,
        netPnL: 0,
        averageRMultiple: 0,
      },
      dqs: {
        overall: 0,
        trend: 'STABLE',
      },
      equity: [],
    });
  });

  it('returns fallback analytics object when API payload has missing data', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({}),
    } as Response);

    const { result } = renderHook(() => useAnalytics(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data?.equity).toEqual([]);
    expect(result.current.data?.dqs.overall).toBe(0);
  });
});
