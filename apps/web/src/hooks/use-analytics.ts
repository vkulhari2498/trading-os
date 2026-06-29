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
      const d = await res.json() as { data: Analytics };
      return d.data;
    },
    staleTime: 5 * 60 * 1000, // 5 min
  });
}
