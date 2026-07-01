import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface Trade {
  id: string; symbol: string; direction: string; status: string;
  netPnL?: number; rMultiple?: number; entryPrice?: number; exitPrice?: number;
  createdAt: string; strategy?: { name: string } | null;
}

async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Request failed: ${res.status}`);
  }
  const d = await res.json() as { data?: T };
  if (d.data === undefined) {
    throw new Error('Invalid API response: missing data');
  }
  return d.data;
}

export function useTrades(status?: string) {
  return useQuery({
    queryKey: ['trades', status ?? 'all'],
    queryFn: () => apiGet<Trade[]>(`/api/trades${status ? `?status=${status}` : ''}`),
  });
}

export function useCreateTrade() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch('/api/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trades'] }),
  });
}
