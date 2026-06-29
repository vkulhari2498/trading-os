'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { EmptyState } from '@tradingos/ui';

interface Trade {
  id: string;
  symbol: string;
  direction: string;
  status: string;
  netPnL?: number;
  rMultiple?: number;
  entryPrice?: number;
  exitPrice?: number;
  createdAt: string;
  strategy?: { name: string } | null;
}

async function fetchTrades(status?: string): Promise<Trade[]> {
  const params = status ? `?status=${status}` : '';
  const res = await fetch(`/api/trades${params}`);
  const data = await res.json() as { data: Trade[] };
  return data.data ?? [];
}

const STATUS_FILTERS = ['ALL', 'PLANNED', 'OPEN', 'CLOSED'];

export default function TradesPage() {
  const [filter, setFilter] = useState('ALL');
  const { data: trades = [], isLoading } = useQuery({
    queryKey: ['trades', filter],
    queryFn: () => fetchTrades(filter === 'ALL' ? undefined : filter),
  });

  return (
    <>
      <Header title="Trades" />
      <div className="p-6 space-y-4">
        {/* Filters */}
        <div className="flex items-center gap-2">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {s}
            </button>
          ))}
          <div className="ml-auto">
            <a
              href="/dashboard/trades/new"
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              + New Trade
            </a>
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : trades.length === 0 ? (
          <EmptyState
            title="No trades yet"
            description="Log your first trade to start building your evidence base."
            action={
              <a href="/dashboard/trades/new" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium">
                Log a trade
              </a>
            }
          />
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {['Symbol', 'Direction', 'Status', 'Entry', 'Exit', 'P&L', 'R-Multiple', 'Strategy'].map((h) => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {trades.map((t) => (
                  <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{t.symbol}</td>
                    <td className="px-4 py-3">
                      <span className={`px-1.5 py-0.5 rounded text-xs ${t.direction === 'LONG' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                        {t.direction}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-1.5 py-0.5 rounded text-xs bg-muted text-muted-foreground">{t.status}</span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">{t.entryPrice ?? '—'}</td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">{t.exitPrice ?? '—'}</td>
                    <td className={`px-4 py-3 tabular-nums font-medium ${(t.netPnL ?? 0) > 0 ? 'text-green-500' : (t.netPnL ?? 0) < 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                      {t.netPnL != null ? `${t.netPnL > 0 ? '+' : ''}$${t.netPnL.toFixed(2)}` : '—'}
                    </td>
                    <td className={`px-4 py-3 tabular-nums ${(t.rMultiple ?? 0) > 0 ? 'text-green-500' : (t.rMultiple ?? 0) < 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                      {t.rMultiple != null ? `${t.rMultiple > 0 ? '+' : ''}${t.rMultiple.toFixed(2)}R` : '—'}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{t.strategy?.name ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
