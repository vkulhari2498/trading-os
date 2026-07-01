'use client';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatR, pnlColor, cn } from '@/lib/utils';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';

interface StrategyTrade {
  id: string; symbol: string; direction: string; status: string;
  netPnL?: number; rMultiple?: number; createdAt: string; grade?: string;
}

interface StrategyDetail {
  id: string; name: string; description: string; rules: string[];
  assetClasses: string[]; timeframes: string[]; isActive: boolean; version: number;
  trades: StrategyTrade[]; _count: { trades: number };
}

export default function StrategyDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: strategy, isLoading } = useQuery<StrategyDetail | null>({
    queryKey: ['strategy', id],
    queryFn: async () => {
      const r = await fetch(`/api/strategies/${id}`);
      if (!r.ok) return null;
      const d = await r.json() as { data?: StrategyDetail };
      return d.data ?? null;
    },
  });

  if (isLoading) {
    return (
      <>
        <Header title="Strategy" />
        <div className="p-6 space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </>
    );
  }
  if (!strategy) return null;

  const closed = strategy.trades.filter((t) => t.status === 'CLOSED');
  const wins = closed.filter((t) => (t.netPnL ?? 0) > 0);
  const winRate = closed.length ? wins.length / closed.length : 0;
  const netPnL = closed.reduce((s, t) => s + (t.netPnL ?? 0), 0);
  const avgR = closed.length ? closed.reduce((s, t) => s + (t.rMultiple ?? 0), 0) / closed.length : 0;
  const grossWins = wins.reduce((s, t) => s + (t.netPnL ?? 0), 0);
  const grossLosses = Math.abs(closed.filter((t) => (t.netPnL ?? 0) < 0).reduce((s, t) => s + (t.netPnL ?? 0), 0));
  const profitFactor = grossLosses === 0 ? grossWins : grossWins / grossLosses;

  return (
    <>
      <Header title={strategy.name} subtitle={`v${strategy.version} · ${strategy._count.trades} trades`}
        actions={<Link href="/dashboard/strategies"><Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back</Button></Link>}
      />
      <div className="p-6 space-y-6">
        {/* Header card */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-lg font-bold">{strategy.name}</h2>
                  <Badge variant={strategy.isActive ? 'profit' : 'muted'}>{strategy.isActive ? 'Active' : 'Inactive'}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{strategy.description}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {strategy.assetClasses.map((a) => <Badge key={a} variant="secondary" className="text-[10px]">{a}</Badge>)}
              {strategy.timeframes.map((t) => <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>)}
            </div>
          </CardContent>
        </Card>

        {/* Performance KPIs */}
        <div className="grid grid-cols-4 gap-3">
          <StatCard title="Net P&L" value={formatCurrency(netPnL)} trend={netPnL >= 0 ? 'up' : 'down'} subtitle={`${closed.length} closed`} />
          <StatCard title="Win Rate" value={`${(winRate * 100).toFixed(1)}%`} trend={winRate >= 0.5 ? 'up' : 'down'} />
          <StatCard title="Profit Factor" value={profitFactor.toFixed(2)} trend={profitFactor >= 1.5 ? 'up' : 'neutral'} />
          <StatCard title="Avg R-Multiple" value={formatR(avgR)} trend={avgR > 0 ? 'up' : 'down'} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Rules / Playbook */}
          <Card>
            <CardHeader><CardTitle className="text-sm normal-case font-semibold text-foreground">Playbook Rules</CardTitle></CardHeader>
            <CardContent>
              {strategy.rules.length === 0 ? (
                <p className="text-xs text-muted-foreground">No rules defined yet.</p>
              ) : (
                <ol className="space-y-2">
                  {strategy.rules.map((rule, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                      <span className="text-foreground">{rule}</span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          {/* Trade history for this strategy */}
          <Card>
            <CardHeader><CardTitle className="text-sm normal-case font-semibold text-foreground">Trade History</CardTitle></CardHeader>
            <CardContent>
              {strategy.trades.length === 0 ? (
                <p className="text-xs text-muted-foreground">No trades logged with this strategy yet.</p>
              ) : (
                <div className="space-y-0">
                  {strategy.trades.slice(0, 8).map((t) => (
                    <Link key={t.id} href={`/dashboard/trades/${t.id}`} className="flex items-center gap-3 py-2 border-b border-border last:border-0 hover:bg-muted/30 rounded-lg px-2 -mx-2 transition-colors">
                      <Badge variant={t.direction === 'LONG' ? 'long' : 'short'} className="text-[10px] w-12 justify-center">{t.direction}</Badge>
                      <span className="text-sm font-medium w-16">{t.symbol}</span>
                      <span className="text-xs text-muted-foreground flex-1">{format(new Date(t.createdAt), 'MMM d')}</span>
                      {t.grade && <CheckCircle2 className="h-3 w-3 text-profit/60" />}
                      <span className={cn('text-sm font-semibold tabular-nums', pnlColor(t.netPnL ?? 0))}>
                        {t.netPnL != null ? `${t.netPnL >= 0 ? '+' : ''}${formatCurrency(t.netPnL)}` : '—'}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
