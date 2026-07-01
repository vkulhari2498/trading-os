'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, cn } from '@/lib/utils';
import { Brain, Sparkles, TrendingUp, TrendingDown, AlertTriangle, ShieldAlert, Award } from 'lucide-react';
import { toast } from 'sonner';
import { TraderDNARadar } from '@/components/trade/trader-dna-radar';

interface TraderDNA {
  patternRecognition: number; riskDiscipline: number; emotionalControl: number;
  consistency: number; adaptability: number; learningVelocity: number; sampleSize: number;
}

interface Trade {
  grade?: string; mistakes: string[]; rMultiple?: number; symbol: string; direction: string; netPnL?: number; createdAt: string;
}
interface DetectedPattern {
  id: string; type: 'warning' | 'strength'; title: string; description: string;
  confidence: 'low' | 'medium' | 'high'; sampleSize: number; metric: { label: string; value: string };
}

const CONFIDENCE_COLOR: Record<string, string> = { high: 'text-profit', medium: 'text-warning', low: 'text-muted-foreground' };

export default function IntelligencePage() {
  const { data: trades = [], isLoading } = useQuery<Trade[]>({
    queryKey: ['trades', 'CLOSED'],
    queryFn: async () => { const r = await fetch('/api/trades?status=CLOSED'); const d = await r.json() as { data: Trade[] }; return d.data ?? []; },
  });

  const { data: patterns = [], isLoading: patternsLoading } = useQuery<DetectedPattern[]>({
    queryKey: ['patterns'],
    queryFn: async () => { const r = await fetch('/api/analytics/patterns'); const d = await r.json() as { data: DetectedPattern[] }; return d.data ?? []; },
  });

  const { data: dnaData } = useQuery<{ data: TraderDNA | null; reviewedCount: number }>({
    queryKey: ['trader-dna'],
    queryFn: async () => { const r = await fetch('/api/intelligence/trader-dna'); return r.json(); },
  });

  const [weeklyReview, setWeeklyReview] = useState('');
  const [generating, setGenerating] = useState(false);
  const [reviewError, setReviewError] = useState('');

  async function generateWeeklyReview() {
    setGenerating(true);
    setReviewError('');
    setWeeklyReview('');
    try {
      const res = await fetch('/api/intelligence/weekly-review', { method: 'POST' });
      const data = await res.json() as { data?: { text: string }; error?: string };
      if (!res.ok) {
        setReviewError(data.error ?? 'Failed to generate review');
        toast.error(data.error ?? 'Failed to generate review');
      } else if (data.data) {
        setWeeklyReview(data.data.text);
        toast.success('Weekly review generated');
      }
    } catch {
      setReviewError('Failed to connect to AI service');
    } finally {
      setGenerating(false);
    }
  }

  const warnings = patterns.filter((p) => p.type === 'warning');
  const strengths = patterns.filter((p) => p.type === 'strength');

  const bySymbol = trades.reduce<Record<string, { count: number; pnl: number }>>((acc, t) => {
    if (!acc[t.symbol]) acc[t.symbol] = { count: 0, pnl: 0 };
    acc[t.symbol]!.count++;
    acc[t.symbol]!.pnl += t.netPnL ?? 0;
    return acc;
  }, {});
  const symbolEntries = Object.entries(bySymbol).sort((a, b) => b[1].pnl - a[1].pnl);

  return (
    <>
      <Header title="Intelligence" subtitle="Evidence-backed insights from your trading data" />
      <div className="p-6 space-y-6">
        {/* Weekly Review */}
        <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm normal-case font-semibold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" /> Weekly Review
              </CardTitle>
              <Button size="sm" onClick={generateWeeklyReview} loading={generating} className="gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Generate This Week's Review
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {reviewError && <p className="text-xs text-loss bg-loss-muted rounded-lg p-3">{reviewError}</p>}
            {!reviewError && !weeklyReview && !generating && (
              <p className="text-xs text-muted-foreground">Generate an AI-powered summary of your last 7 days — what worked, what to fix, and your priority for next week.</p>
            )}
            {weeklyReview && (
              <div className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{weeklyReview}</div>
            )}
          </CardContent>
        </Card>

        {/* Detected Patterns */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm normal-case font-semibold text-foreground"><Brain className="h-4 w-4 text-primary" />Detected Patterns</CardTitle></CardHeader>
          <CardContent>
            {patternsLoading ? <Skeleton className="h-20" /> : patterns.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">Log and close at least 5 trades to start detecting statistical patterns in your trading.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {patterns.map((p) => (
                  <div key={p.id} className={cn('p-3 rounded-lg border', p.type === 'warning' ? 'bg-loss-muted border-loss/20' : 'bg-profit-muted border-profit/20')}>
                    <div className="flex items-start gap-2 mb-1.5">
                      {p.type === 'warning' ? <ShieldAlert className="h-4 w-4 text-loss shrink-0 mt-0.5" /> : <Award className="h-4 w-4 text-profit shrink-0 mt-0.5" />}
                      <p className="text-xs font-semibold text-foreground flex-1">{p.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-2">{p.description}</p>
                    <div className="flex items-center justify-between">
                      <span className={cn('text-[10px] font-medium uppercase', CONFIDENCE_COLOR[p.confidence])}>{p.confidence} confidence · n={p.sampleSize}</span>
                      <Badge variant={p.type === 'warning' ? 'loss' : 'profit'} className="text-[10px]">{p.metric.value}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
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

          <Card>
            <CardHeader><CardTitle>Trader DNA</CardTitle></CardHeader>
            <CardContent>
              {dnaData?.data ? (
                <>
                  <TraderDNARadar dna={dnaData.data} />
                  <p className="text-[10px] text-muted-foreground text-center mt-1">Based on {dnaData.data.sampleSize} reviewed trades</p>
                </>
              ) : (
                <div className="py-6 text-center">
                  <p className="text-xs text-muted-foreground">Trader DNA radar unlocks after 20+ reviewed trades.</p>
                  <p className="text-xs text-muted-foreground mt-1 tabular-nums">{dnaData?.reviewedCount ?? 0} / 20 reviewed</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
