'use client';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { StatCard } from '@/components/ui/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatCurrency, formatR, pnlColor, cn } from '@/lib/utils';
import { Plus, ArrowUpRight, TrendingUp, Target, Activity, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { format, subDays, eachDayOfInterval, startOfMonth } from 'date-fns';

// ── Types ────────────────────────────────────────────────────────────────────
interface Trade {
  id: string; symbol: string; direction: string; status: string;
  netPnL?: number; rMultiple?: number; entryPrice?: number;
  createdAt: string; strategy?: { name: string } | null;
  grade?: string; mistakes: string[];
}

interface AnalyticsData {
  metrics: {
    totalTrades: number; winRate: number; profitFactor: number;
    expectancy: number; netPnL: number; averageRMultiple: number;
    consecutiveWins: number; consecutiveLosses: number;
  };
  dqs: { overall: number; planningScore: number; executionScore: number; disciplineScore: number; reviewScore: number; trend: string };
  equity: { date: string; equity: number; drawdownPercent: number }[];
}

const EMPTY_ANALYTICS_DATA: AnalyticsData = {
  metrics: {
    totalTrades: 0,
    winRate: 0,
    profitFactor: 0,
    expectancy: 0,
    netPnL: 0,
    averageRMultiple: 0,
    consecutiveWins: 0,
    consecutiveLosses: 0,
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

// ── Custom tooltip ────────────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-muted-foreground">{label}</p>
      <p className="font-semibold text-foreground tabular-nums">{formatCurrency(payload[0]?.value ?? 0)}</p>
    </div>
  );
}

// ── P&L Calendar Heatmap ──────────────────────────────────────────────────────
function PnLCalendar({ trades }: { trades: Trade[] }) {
  const days = eachDayOfInterval({ start: startOfMonth(new Date()), end: new Date() });
  const byDay: Record<string, number> = {};
  trades.filter((t) => t.status === 'CLOSED' && t.netPnL != null).forEach((t) => {
    const day = format(new Date(t.createdAt), 'yyyy-MM-dd');
    byDay[day] = (byDay[day] ?? 0) + (t.netPnL ?? 0);
  });

  return (
    <div className="flex flex-wrap gap-1">
      {days.map((day) => {
        const key = format(day, 'yyyy-MM-dd');
        const pnl = byDay[key];
        return (
          <div
            key={key}
            title={`${format(day, 'MMM d')}: ${pnl != null ? formatCurrency(pnl) : 'No trades'}`}
            className={cn(
              'w-7 h-7 rounded-md flex items-center justify-center text-[9px] font-bold cursor-default transition-all hover:scale-110',
              pnl == null ? 'bg-muted text-transparent' :
              pnl > 200 ? 'bg-profit text-white' :
              pnl > 0 ? 'bg-profit/40 text-profit' :
              pnl < -200 ? 'bg-loss text-white' :
              'bg-loss/40 text-loss'
            )}
          >
            {format(day, 'd')}
          </div>
        );
      })}
    </div>
  );
}

// ── Open Trade Row ───────────────────────────────────────────────────────────
function OpenTradeRow({ trade }: { trade: Trade }) {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
      <Badge variant={trade.direction === 'LONG' ? 'long' : 'short'} className="w-12 justify-center shrink-0">
        {trade.direction}
      </Badge>
      <span className="text-sm font-semibold w-20">{trade.symbol}</span>
      <span className="text-xs text-muted-foreground flex-1">{trade.strategy?.name ?? '—'}</span>
      <Badge variant="muted" className="text-[10px]">OPEN</Badge>
    </div>
  );
}

// ── Recent Trade Row ──────────────────────────────────────────────────────────
function RecentTradeRow({ trade }: { trade: Trade }) {
  const pnl = trade.netPnL ?? 0;
  return (
    <Link href={`/dashboard/trades/${trade.id}`} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0 hover:bg-muted/30 rounded-lg px-2 -mx-2 transition-colors">
      <Badge variant={trade.direction === 'LONG' ? 'long' : 'short'} className="w-12 justify-center shrink-0 text-[10px]">
        {trade.direction}
      </Badge>
      <span className="text-sm font-medium w-20">{trade.symbol}</span>
      <span className="text-xs text-muted-foreground flex-1">{trade.strategy?.name ?? '—'}</span>
      {trade.grade && (
        <span className={cn('text-xs font-bold w-5 text-center', trade.grade === 'A' ? 'text-profit' : trade.grade === 'F' || trade.grade === 'D' ? 'text-loss' : 'text-warning')}>
          {trade.grade}
        </span>
      )}
      <div className="text-right w-20">
        <p className={cn('text-sm font-semibold tabular-nums', pnlColor(pnl))}>{pnl >= 0 ? '+' : ''}{formatCurrency(pnl)}</p>
        {trade.rMultiple != null && <p className={cn('text-[10px] tabular-nums', pnlColor(trade.rMultiple))}>{formatR(trade.rMultiple)}</p>}
      </div>
    </Link>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery<AnalyticsData>({
    queryKey: ['analytics'],
    queryFn: async () => {
      const r = await fetch('/api/analytics/performance');
      if (!r.ok) return EMPTY_ANALYTICS_DATA;
      const d = await r.json() as { data?: AnalyticsData };
      return d.data ?? EMPTY_ANALYTICS_DATA;
    },
  });

  const { data: trades = [], isLoading: tradesLoading } = useQuery<Trade[]>({
    queryKey: ['trades', 'all'],
    queryFn: async () => { const r = await fetch('/api/trades'); const d = await r.json() as { data: Trade[] }; return d.data ?? []; },
  });

  const openTrades = trades.filter((t) => t.status === 'OPEN');
  const recentClosed = trades.filter((t) => t.status === 'CLOSED').slice(0, 6);
  const m = analyticsData?.metrics;
  const dqs = analyticsData?.dqs;

  // Build last 30 days equity for chart
  const equityChart = analyticsData?.equity?.slice(-30) ?? [];

  const isLoading = analyticsLoading || tradesLoading;

  return (
    <>
      <Header
        title="Overview"
        subtitle={format(new Date(), 'EEEE, MMMM d')}
        actions={
          <Link href="/dashboard/trades/new">
            <Button size="sm" className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Log Trade
            </Button>
          </Link>
        }
      />

      <div className="p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {isLoading ? (
            [...Array(6)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          ) : (
            <>
              <StatCard title="Net P&L" value={m ? formatCurrency(m.netPnL) : '$0.00'} trend={m && m.netPnL >= 0 ? 'up' : 'down'} subtitle={`${m?.totalTrades ?? 0} closed trades`} />
              <StatCard title="Win Rate" value={m ? `${(m.winRate * 100).toFixed(1)}%` : '0%'} trend={m && m.winRate >= 0.5 ? 'up' : 'down'} subtitle="Winners / total" />
              <StatCard title="Profit Factor" value={m ? m.profitFactor.toFixed(2) : '0.00'} trend={m && m.profitFactor >= 1.5 ? 'up' : m && m.profitFactor >= 1 ? 'neutral' : 'down'} />
              <StatCard title="Expectancy" value={m ? formatCurrency(m.expectancy) : '$0.00'} subtitle="Per trade" trend={m && m.expectancy > 0 ? 'up' : 'down'} />
              <StatCard title="Avg R-Multiple" value={m ? formatR(m.averageRMultiple) : '0.00R'} trend={m && m.averageRMultiple > 0 ? 'up' : 'down'} />
              <StatCard title="Decision Score" value={dqs ? `${dqs.overall}` : '—'} subtitle={dqs?.trend ?? ''} trend={dqs && dqs.overall >= 70 ? 'up' : 'neutral'} />
            </>
          )}
        </div>

        {/* Equity Curve + Calendar row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Equity Curve */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle>Equity Curve</CardTitle>
                <div className="flex items-center gap-1">
                  {['1W','1M','3M','All'].map((p) => (
                    <button key={p} className="text-[10px] px-2 py-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">{p}</button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pb-4">
              {isLoading ? <Skeleton className="h-44 w-full" /> : equityChart.length === 0 ? (
                <div className="h-44 flex flex-col items-center justify-center gap-2">
                  <Activity className="h-8 w-8 text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">Close your first trade to see the equity curve</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={176}>
                  <AreaChart data={equityChart} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(217 91% 60%)" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="hsl(217 91% 60%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false}
                      tickFormatter={(v: string) => format(new Date(v), 'MMM d')} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false}
                      tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`} width={40} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="equity" stroke="hsl(217 91% 60%)" strokeWidth={2} fill="url(#equityGradient)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Calendar */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>P&L Calendar — {format(new Date(), 'MMMM')}</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-44 w-full" /> : <PnLCalendar trades={trades} />}
            </CardContent>
          </Card>
        </div>

        {/* Trades + DQS row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Open positions */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle>Open Positions</CardTitle>
                <Badge variant={openTrades.length > 0 ? 'default' : 'muted'}>{openTrades.length}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              {openTrades.length === 0 ? (
                <div className="py-8 text-center">
                  <Target className="h-6 w-6 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">No open positions</p>
                </div>
              ) : openTrades.map((t) => <OpenTradeRow key={t.id} trade={t} />)}
            </CardContent>
          </Card>

          {/* Recent closed trades */}
          <Card className="col-span-1">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle>Recent Trades</CardTitle>
                <Link href="/dashboard/trades" className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                  View all <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {tradesLoading ? [...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 mb-2" />) :
               recentClosed.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-xs text-muted-foreground">No closed trades yet</p>
                </div>
               ) : recentClosed.map((t) => <RecentTradeRow key={t.id} trade={t} />)}
            </CardContent>
          </Card>

          {/* Decision Quality Score */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle>Decision Quality</CardTitle>
                {dqs && (
                  <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full',
                    dqs.trend === 'IMPROVING' ? 'bg-profit-muted text-profit' :
                    dqs.trend === 'DECLINING' ? 'bg-loss-muted text-loss' :
                    'bg-muted text-muted-foreground'
                  )}>
                    {dqs.trend}
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? <Skeleton className="h-32" /> : dqs ? (
                <>
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16">
                      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="15.9" fill="none" stroke="hsl(var(--muted))" strokeWidth="2.5" />
                        <circle cx="18" cy="18" r="15.9" fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5"
                          strokeDasharray={`${dqs.overall} 100`} strokeLinecap="round" />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-sm font-bold tabular-nums">{dqs.overall}</span>
                      </div>
                    </div>
                    <div className="flex-1 space-y-2">
                      {[
                        { label: 'Planning', value: dqs.planningScore },
                        { label: 'Execution', value: dqs.executionScore },
                        { label: 'Discipline', value: dqs.disciplineScore },
                        { label: 'Review', value: dqs.reviewScore },
                      ].map(({ label, value }) => (
                        <div key={label} className="space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-muted-foreground">{label}</span>
                            <span className="tabular-nums font-medium">{value}</span>
                          </div>
                          <Progress value={value} className="h-1" />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-6 text-center">
                  <AlertCircle className="h-6 w-6 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">Log and review trades to see your score</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
