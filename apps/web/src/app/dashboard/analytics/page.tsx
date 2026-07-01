'use client';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { StatCard } from '@/components/ui/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { formatCurrency, formatR, cn } from '@/lib/utils';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Cell, ScatterChart, Scatter,
} from 'recharts';
import { format } from 'date-fns';

interface PerfData {
  metrics: {
    totalTrades: number; winRate: number; profitFactor: number;
    expectancy: number; netPnL: number; averageRMultiple: number;
    maxDrawdown: number; consecutiveWins: number; consecutiveLosses: number;
    averageWin: number; averageLoss: number;
  };
  dqs: { overall: number; planningScore: number; executionScore: number; disciplineScore: number; reviewScore: number; trend: string };
  equity: { date: string; equity: number; drawdownPercent: number }[];
}

interface Trade {
  id: string; symbol: string; direction: string; status: string;
  netPnL?: number; rMultiple?: number; session?: string; createdAt: string;
}

const EMPTY_PERF_DATA: PerfData = {
  metrics: {
    totalTrades: 0,
    winRate: 0,
    profitFactor: 0,
    expectancy: 0,
    netPnL: 0,
    averageRMultiple: 0,
    maxDrawdown: 0,
    consecutiveWins: 0,
    consecutiveLosses: 0,
    averageWin: 0,
    averageLoss: 0,
  },
  dqs: {
    overall: 0,
    planningScore: 0,
    executionScore: 0,
    disciplineScore: 0,
    reviewScore: 0,
    trend: 'STABLE',
  },
  equity: [],
};

function ChartTooltip({ active, payload, label, formatter }: { active?: boolean; payload?: { value: number; name?: string }[]; label?: string; formatter?: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-xl text-xs">
      {label && <p className="text-muted-foreground mb-0.5">{label}</p>}
      <p className="font-semibold tabular-nums">{formatter ? formatter(payload[0]?.value ?? 0) : payload[0]?.value}</p>
    </div>
  );
}

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery<PerfData>({
    queryKey: ['analytics'],
    queryFn: async () => {
      const r = await fetch('/api/analytics/performance');
      if (!r.ok) return EMPTY_PERF_DATA;
      const d = await r.json() as { data?: PerfData };
      return d.data ?? EMPTY_PERF_DATA;
    },
  });

  const { data: trades = [] } = useQuery<Trade[]>({
    queryKey: ['trades', 'CLOSED'],
    queryFn: async () => { const r = await fetch('/api/trades?status=CLOSED'); const d = await r.json() as { data: Trade[] }; return d.data ?? []; },
  });

  const m = data?.metrics;
  const dqs = data?.dqs;

  // R-multiple distribution buckets
  const rBuckets = [-3, -2, -1, 0, 1, 2, 3, 4].map((b, i, arr) => {
    const next = arr[i + 1] ?? Infinity;
    const count = trades.filter((t) => (t.rMultiple ?? 0) >= b && (t.rMultiple ?? 0) < next).length;
    return { bucket: `${b >= 0 ? '+' : ''}${b}R`, count, isPositive: b >= 0 };
  });

  // Win rate by session
  const sessions = ['ASIA', 'LONDON', 'NEW_YORK', 'OVERLAP'];
  const bySession = sessions.map((s) => {
    const sessionTrades = trades.filter((t) => t.session === s);
    const wins = sessionTrades.filter((t) => (t.netPnL ?? 0) > 0).length;
    return {
      session: s.replace('_', ' '),
      winRate: sessionTrades.length ? Math.round((wins / sessionTrades.length) * 100) : 0,
      count: sessionTrades.length,
    };
  }).filter((s) => s.count > 0);

  // Day of week performance
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const byDay = dayNames.map((name, i) => {
    const dayTrades = trades.filter((t) => new Date(t.createdAt).getDay() === i);
    const pnl = dayTrades.reduce((s, t) => s + (t.netPnL ?? 0), 0);
    return { day: name, pnl, count: dayTrades.length };
  });

  return (
    <>
      <Header title="Analytics" subtitle="Performance breakdown across every dimension" />
      <div className="p-6 space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {isLoading ? [...Array(6)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />) : (
            <>
              <StatCard title="Net P&L" value={m ? formatCurrency(m.netPnL) : '$0'} trend={m && m.netPnL >= 0 ? 'up' : 'down'} subtitle={`${m?.totalTrades ?? 0} trades`} />
              <StatCard title="Win Rate" value={m ? `${(m.winRate * 100).toFixed(1)}%` : '0%'} trend={m && m.winRate >= 0.5 ? 'up' : 'down'} />
              <StatCard title="Profit Factor" value={m?.profitFactor.toFixed(2) ?? '0'} trend={m && m.profitFactor >= 1.5 ? 'up' : 'neutral'} />
              <StatCard title="Expectancy" value={m ? formatCurrency(m.expectancy) : '$0'} trend={m && m.expectancy > 0 ? 'up' : 'down'} />
              <StatCard title="Avg Win / Loss" value={m ? `${formatCurrency(m.averageWin)} / ${formatCurrency(-m.averageLoss)}` : '—'} size="sm" />
              <StatCard title="Max Drawdown" value={m ? formatCurrency(-Math.abs(m.maxDrawdown)) : '$0'} trend="down" />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Equity + Drawdown */}
          <Card>
            <CardHeader><CardTitle>Equity Curve</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-52 w-full" /> : !data?.equity.length ? (
                <div className="h-52 flex items-center justify-center text-sm text-muted-foreground">No closed trades yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={208}>
                  <AreaChart data={data.equity}>
                    <defs>
                      <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(217 91% 60%)" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="hsl(217 91% 60%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} tickFormatter={(v: string) => format(new Date(v), 'MMM d')} />
                    <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} width={45} tickFormatter={(v: number) => `$${(v/1000).toFixed(1)}k`} />
                    <Tooltip content={<ChartTooltip formatter={formatCurrency} />} />
                    <Area type="monotone" dataKey="equity" stroke="hsl(217 91% 60%)" strokeWidth={2} fill="url(#eq)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* R-Multiple Distribution */}
          <Card>
            <CardHeader><CardTitle>R-Multiple Distribution</CardTitle></CardHeader>
            <CardContent>
              {trades.length === 0 ? (
                <div className="h-52 flex items-center justify-center text-sm text-muted-foreground">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={208}>
                  <BarChart data={rBuckets}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} width={24} />
                    <Tooltip content={<ChartTooltip formatter={(v) => `${v} trades`} />} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {rBuckets.map((entry, i) => (
                        <Cell key={i} fill={entry.isPositive ? 'hsl(142 71% 45%)' : 'hsl(0 63% 54%)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Win Rate by Session */}
          <Card>
            <CardHeader><CardTitle>Win Rate by Session</CardTitle></CardHeader>
            <CardContent>
              {bySession.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-sm text-muted-foreground">No session data yet</div>
              ) : (
                <div className="space-y-3 py-2">
                  {bySession.map((s) => (
                    <div key={s.session} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{s.session}</span>
                        <span className="text-muted-foreground tabular-nums">{s.winRate}% · {s.count} trades</span>
                      </div>
                      <Progress value={s.winRate} className="h-2" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* P&L by Day of Week */}
          <Card>
            <CardHeader><CardTitle>P&L by Day of Week</CardTitle></CardHeader>
            <CardContent>
              {trades.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-sm text-muted-foreground">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={176}>
                  <BarChart data={byDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} width={40} tickFormatter={(v: number) => `$${v}`} />
                    <Tooltip content={<ChartTooltip formatter={formatCurrency} />} />
                    <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                      {byDay.map((entry, i) => (
                        <Cell key={i} fill={entry.pnl >= 0 ? 'hsl(142 71% 45%)' : 'hsl(0 63% 54%)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Decision Quality full breakdown */}
        {dqs && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Decision Quality Breakdown</CardTitle>
                <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full',
                  dqs.trend === 'IMPROVING' ? 'bg-profit-muted text-profit' : dqs.trend === 'DECLINING' ? 'bg-loss-muted text-loss' : 'bg-muted text-muted-foreground'
                )}>{dqs.trend}</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { label: 'Planning', value: dqs.planningScore, desc: 'Checklist completion before entry' },
                  { label: 'Execution', value: dqs.executionScore, desc: 'Trade grade average' },
                  { label: 'Discipline', value: dqs.disciplineScore, desc: 'Trades without logged mistakes' },
                  { label: 'Review', value: dqs.reviewScore, desc: 'Trades marked as reviewed' },
                ].map(({ label, value, desc }) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-medium">{label}</span>
                      <span className="tabular-nums text-muted-foreground">{value}</span>
                    </div>
                    <Progress value={value} className="h-1.5 mb-1.5" />
                    <p className="text-[10px] text-muted-foreground leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
