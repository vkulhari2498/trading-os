'use client';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, cn } from '@/lib/utils';
import { Brain, Sparkles, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';

interface Trade {
  grade?: string; mistakes: string[]; rMultiple?: number; symbol: string; direction: string; netPnL?: number; createdAt: string;
}

const MISTAKE_LABELS: Record<string, string> = {
  FOMO: 'FOMO', REVENGE: 'Revenge Trading', OVERSIZE: 'Oversized Position', EARLY_EXIT: 'Early Exit',
  LATE_ENTRY: 'Late Entry', NO_PLAN: 'No Plan', RULE_BREAK: 'Rule Break', EMOTIONAL: 'Emotional Decision', OTHER: 'Other',
};

export default function IntelligencePage() {
  const { data: trades = [], isLoading } = useQuery<Trade[]>({
    queryKey: ['trades', 'CLOSED'],
    queryFn: async () => { const r = await fetch('/api/trades?status=CLOSED'); const d = await r.json() as { data: Trade[] }; return d.data ?? []; },
  });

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
  const symbolEntries = Object.entries(bySymbol).sort((a, b) => b[1].pnl - a[1].pnl);

  // Generate basic evidence-backed insights
  const insights: { type: 'positive' | 'negative'; text: string }[] = [];
  if (topMistakes[0] && trades.length >= 5) {
    const [mistake, count] = topMistakes[0];
    insights.push({ type: 'negative', text: `${MISTAKE_LABELS[mistake] ?? mistake} appears in ${count} of your last ${trades.length} trades (${Math.round((count / trades.length) * 100)}%). This is your most common error pattern.` });
  }
  if (symbolEntries.length > 0) {
    const [best] = symbolEntries;
    if (best && best[1].pnl > 0) insights.push({ type: 'positive', text: `${best[0]} is your most profitable symbol at ${formatCurrency(best[1].pnl)} across ${best[1].count} trades.` });
  }
  const reviewedCount = trades.filter((t) => t.grade).length;
  if (trades.length > 0 && reviewedCount / trades.length < 0.5) {
    insights.push({ type: 'negative', text: `Only ${reviewedCount} of ${trades.length} closed trades have been graded. Reviewing every trade significantly improves your Decision Quality Score.` });
  }

  return (
    <>
      <Header title="Intelligence" subtitle="Evidence-backed insights from your trading data" />
      <div className="p-6 space-y-6">
        {/* AI Review CTA */}
        <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">AI Trade Reviews</p>
              <p className="text-xs text-muted-foreground">Connect an API key in Settings to unlock automated trade analysis, weekly reviews, and pattern detection.</p>
            </div>
            <Badge variant="warning" className="shrink-0">Not Configured</Badge>
          </CardContent>
        </Card>

        {/* Evidence-backed insights */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm normal-case font-semibold text-foreground"><Brain className="h-4 w-4 text-primary" />Evidence-Backed Insights</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-20" /> : insights.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">Log and review at least 5 trades to start generating insights.</p>
            ) : (
              <div className="space-y-3">
                {insights.map((insight, i) => (
                  <div key={i} className={cn('flex gap-3 p-3 rounded-lg border', insight.type === 'positive' ? 'bg-profit-muted border-profit/20' : 'bg-loss-muted border-loss/20')}>
                    {insight.type === 'positive' ? <TrendingUp className="h-4 w-4 text-profit shrink-0 mt-0.5" /> : <AlertTriangle className="h-4 w-4 text-loss shrink-0 mt-0.5" />}
                    <p className="text-xs leading-relaxed text-foreground">{insight.text}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Top Mistakes</CardTitle></CardHeader>
            <CardContent>
              {topMistakes.length === 0 ? (
                <p className="text-xs text-muted-foreground">No mistakes logged yet — great start!</p>
              ) : (
                <div className="space-y-2.5">
                  {topMistakes.map(([mistake, count]) => (
                    <div key={mistake} className="flex items-center justify-between">
                      <span className="text-xs text-foreground">{MISTAKE_LABELS[mistake] ?? mistake}</span>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-loss/70 rounded-full" style={{ width: `${(count / trades.length) * 100}%` }} />
                        </div>
                        <span className="text-xs font-medium tabular-nums w-4 text-right">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Performance by Symbol</CardTitle></CardHeader>
            <CardContent>
              {symbolEntries.length === 0 ? (
                <p className="text-xs text-muted-foreground">No closed trades yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {symbolEntries.map(([sym, data]) => (
                    <div key={sym} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{sym}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">{data.count} trades</span>
                        <span className={cn('text-xs font-semibold tabular-nums flex items-center gap-1', data.pnl >= 0 ? 'text-profit' : 'text-loss')}>
                          {data.pnl >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          {formatCurrency(data.pnl)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Trader DNA placeholder */}
        <Card>
          <CardHeader><CardTitle>Trader DNA</CardTitle></CardHeader>
          <CardContent>
            <div className="py-8 text-center">
              <p className="text-xs text-muted-foreground">Trader DNA radar chart unlocks after 20+ reviewed trades.</p>
              <p className="text-xs text-muted-foreground mt-1">{trades.filter((t) => t.grade).length} / 20 reviewed</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
