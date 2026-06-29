'use client';

import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { StatCard, Skeleton } from '@tradingos/ui';

interface PerfData {
  metrics: {
    totalTrades: number; winRate: number; profitFactor: number;
    expectancy: number; netPnL: number; averageRMultiple: number;
    maxDrawdown: number; consecutiveWins: number; consecutiveLosses: number;
  };
  dqs: { overall: number; planningScore: number; executionScore: number; disciplineScore: number; reviewScore: number; trend: string };
  equity: { date: string; equity: number; drawdownPercent: number }[];
}

async function fetchPerf(): Promise<PerfData> {
  const res = await fetch('/api/analytics/performance');
  const d = await res.json() as { data: PerfData };
  return d.data;
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['analytics'], queryFn: fetchPerf });

  if (isLoading) return (
    <>
      <Header title="Analytics" />
      <div className="p-6 grid grid-cols-3 gap-3">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-24" />)}
      </div>
    </>
  );

  const m = data?.metrics;
  const dqs = data?.dqs;

  return (
    <>
      <Header title="Analytics" />
      <div className="p-6 space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <StatCard title="Net P&L" value={m ? `${m.netPnL >= 0 ? '+' : ''}$${m.netPnL.toFixed(2)}` : '—'} trend={m && m.netPnL >= 0 ? 'up' : 'down'} subtitle={`${m?.totalTrades ?? 0} closed trades`} />
          <StatCard title="Win Rate" value={m ? `${(m.winRate * 100).toFixed(1)}%` : '—'} trend={m && m.winRate >= 0.5 ? 'up' : 'down'} />
          <StatCard title="Profit Factor" value={m?.profitFactor.toFixed(2) ?? '—'} trend={m && m.profitFactor >= 1.5 ? 'up' : 'neutral'} />
          <StatCard title="Expectancy" value={m ? `$${m.expectancy.toFixed(2)}` : '—'} trend={m && m.expectancy > 0 ? 'up' : 'down'} subtitle="Per trade" />
          <StatCard title="Avg R-Multiple" value={m ? `${m.averageRMultiple >= 0 ? '+' : ''}${m.averageRMultiple.toFixed(2)}R` : '—'} trend={m && m.averageRMultiple > 0 ? 'up' : 'down'} />
          <StatCard title="Max Drawdown" value={m ? `$${m.maxDrawdown.toFixed(2)}` : '—'} trend="down" />
        </div>

        {/* Decision Quality Score */}
        {dqs && (
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-5">
              <p className="text-sm font-medium">Decision Quality Score</p>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${dqs.trend === 'IMPROVING' ? 'bg-green-500/10 text-green-500' : dqs.trend === 'DECLINING' ? 'bg-red-500/10 text-red-500' : 'bg-muted text-muted-foreground'}`}>
                  {dqs.trend}
                </span>
                <span className="text-2xl font-bold tabular-nums">{dqs.overall}<span className="text-sm font-normal text-muted-foreground">/100</span></span>
              </div>
            </div>
            <div className="space-y-3">
              <ScoreBar label="Planning" value={dqs.planningScore} />
              <ScoreBar label="Execution" value={dqs.executionScore} />
              <ScoreBar label="Discipline" value={dqs.disciplineScore} />
              <ScoreBar label="Review" value={dqs.reviewScore} />
            </div>
          </div>
        )}

        {/* Equity Curve placeholder */}
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm font-medium mb-4">Equity Curve</p>
          {data?.equity && data.equity.length > 0 ? (
            <div className="h-48 flex items-end gap-0.5">
              {data.equity.slice(-60).map((p, i) => {
                const max = Math.max(...data.equity.map((e) => e.equity));
                const min = Math.min(...data.equity.map((e) => e.equity));
                const range = max - min || 1;
                const pct = ((p.equity - min) / range) * 100;
                return (
                  <div key={i} className="flex-1 flex items-end">
                    <div className="w-full rounded-sm bg-primary/60" style={{ height: `${Math.max(4, pct)}%` }} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-sm text-muted-foreground">No closed trades yet</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
