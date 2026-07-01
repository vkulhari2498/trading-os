import { useQuery } from '@tanstack/react-query';

interface Analytics {
  metrics: {
    totalTrades: number; winRate: number; profitFactor: number;
    expectancy: number; netPnL: number; averageRMultiple: number;
  };
  dqs: { overall: number; trend: string };
  equity: { date: string; equity: number }[];
}

export function useAnalytics() {
  return useQuery({
    queryKey: ['analytics'],
    queryFn: async () => {
      const res = await fetch('/api/analytics/performance');
      if (!res.ok) {
        return {
          metrics: { totalTrades: 0, winRate: 0, profitFactor: 0, expectancy: 0, netPnL: 0, averageRMultiple: 0 },
          dqs: { overall: 0, trend: 'STABLE' },
          equity: [],
        } as Analytics;
      }
      const d = await res.json() as { data?: Analytics };
      return d.data ?? {
        metrics: { totalTrades: 0, winRate: 0, profitFactor: 0, expectancy: 0, netPnL: 0, averageRMultiple: 0 },
        dqs: { overall: 0, trend: 'STABLE' },
        equity: [],
      };
    },
    staleTime: 5 * 60 * 1000, // 5 min
  });
}
