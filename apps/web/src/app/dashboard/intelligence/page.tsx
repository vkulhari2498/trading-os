'use client';

import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';

async function fetchTrades() {
  const res = await fetch('/api/trades?status=CLOSED');
  const d = await res.json() as { data: { grade?: string; mistakes: string[]; rMultiple?: number; symbol: string; direction: string; netPnL?: number }[] };
  return d.data ?? [];
}

export default function IntelligencePage() {
  const { data: trades = [] } = useQuery({ queryKey: ['trades', 'CLOSED'], queryFn: fetchTrades });

  const mistakeCounts = trades.reduce<Record<string, number>>((acc, t) => {
    t.mistakes.forEach((m) => { acc[m] = (acc[m] ?? 0) + 1; });
    return acc;
  }, {});

  const topMistakes = Object.entries(mistakeCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const bySymbol = trades.reduce<Record<string, { count: number; pnl: number }>>((acc, t) => {
    if (!acc[t.symbol]) acc[t.symbol] = { count: 0, pnl: 0 };
    acc[t.symbol]!.count++;
    acc[t.symbol]!.pnl += t.netPnL ?? 0;
    return acc;
  }, {});

  return (
    <>
      <Header title="Intelligence" />
      <div className="p-6 space-y-6">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-medium mb-2">AI Reviews</p>
          <p className="text-xs text-muted-foreground">AI trade reviews require an API key. Configure in Settings → Intelligence.</p>
          <div className="mt-4 p-4 rounded-lg bg-muted/50 border border-dashed border-border text-center">
            <p className="text-sm text-muted-foreground">🤖 AI-powered reviews coming in v1.0</p>
            <p className="text-xs text-muted-foreground mt-1">Will analyze patterns, grade decisions, and surface insights from your trade history.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm font-medium mb-4">Top Mistakes</p>
            {topMistakes.length === 0 ? (
              <p className="text-xs text-muted-foreground">No mistakes logged yet — great start!</p>
            ) : (
              <div className="space-y-2">
                {topMistakes.map(([mistake, count]) => (
                  <div key={mistake} className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{mistake.replace('_', ' ')}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-red-500/60 rounded-full" style={{ width: `${(count / trades.length) * 100}%` }} />
                      </div>
                      <span className="text-xs font-medium tabular-nums w-4">{count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm font-medium mb-4">Performance by Symbol</p>
            {Object.keys(bySymbol).length === 0 ? (
              <p className="text-xs text-muted-foreground">No closed trades yet.</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(bySymbol).sort((a, b) => b[1].pnl - a[1].pnl).map(([sym, data]) => (
                  <div key={sym} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{sym}</span>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-muted-foreground">{data.count} trades</span>
                      <span className={`font-medium tabular-nums ${data.pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {data.pnl >= 0 ? '+' : ''}${data.pnl.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
