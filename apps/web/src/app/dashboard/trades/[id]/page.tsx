'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatR, pnlColor, cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ArrowLeft, Star, AlertTriangle, CheckCircle2, Clock, TrendingUp, Sparkles } from 'lucide-react';
import { ChartUpload } from '@/components/trade/chart-upload';
import Link from 'next/link';
import { format } from 'date-fns';
import { useState, useEffect } from 'react';

interface Trade {
  id: string; symbol: string; direction: string; status: string;
  netPnL?: number; rMultiple?: number; entryPrice?: number; exitPrice?: number;
  plannedEntry?: number; plannedStopLoss?: number; plannedTakeProfit?: number;
  plannedRiskAmount?: number; plannedRRR?: number;
  quantity?: number; fees?: number; grossPnL?: number;
  entryTime?: string; exitTime?: string; createdAt: string;
  grade?: string; mistakes: string[]; notes?: string; isReviewed: boolean;
  timeframe?: string; session?: string; tags: string[];
  strategy?: { id: string; name: string } | null;
  plan?: { thesis: string; entryTrigger: string; invalidation: string; riskAmount: number; riskPercent: number; targetRRR: number; checklistCompleted: boolean } | null;
}

const GRADES = ['A', 'B', 'C', 'D', 'F'] as const;
const MISTAKES = ['FOMO', 'REVENGE', 'OVERSIZE', 'EARLY_EXIT', 'LATE_ENTRY', 'NO_PLAN', 'RULE_BREAK', 'EMOTIONAL', 'OTHER'] as const;
const MISTAKE_LABELS: Record<string, string> = {
  FOMO: 'FOMO', REVENGE: 'Revenge', OVERSIZE: 'Oversize', EARLY_EXIT: 'Early Exit',
  LATE_ENTRY: 'Late Entry', NO_PLAN: 'No Plan', RULE_BREAK: 'Rule Break', EMOTIONAL: 'Emotional', OTHER: 'Other',
};

function MetricRow({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn('text-sm font-medium tabular-nums', className)}>{value}</span>
    </div>
  );
}

export default function TradeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [notes, setNotes] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [selectedMistakes, setSelectedMistakes] = useState<string[]>([]);
  const [reviewing, setReviewing] = useState(false);

  const { data: trade, isLoading } = useQuery<Trade | null>({
    queryKey: ['trade', id],
    queryFn: async () => {
      const r = await fetch(`/api/trades/${id}`);
      if (!r.ok) return null;
      const d = await r.json() as { data?: Trade };
      return d.data ?? null;
    },
  });

  useEffect(() => {
    if (trade) {
      setNotes(trade.notes ?? '');
      setSelectedGrade(trade.grade ?? null);
      setSelectedMistakes(trade.mistakes ?? []);
    }
  }, [trade]);

  const reviewMutation = useMutation({
    mutationFn: async (data: { grade?: string; mistakes: string[]; notes: string; isReviewed: boolean }) => {
      const r = await fetch(`/api/trades/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trade', id] });
      qc.invalidateQueries({ queryKey: ['trades'] });
      toast.success('Trade review saved');
      setReviewing(false);
    },
  });

  const [aiReview, setAiReview] = useState('');
  const [aiStreaming, setAiStreaming] = useState(false);
  const [aiError, setAiError] = useState('');

  async function runAIReview() {
    setAiStreaming(true);
    setAiReview('');
    setAiError('');
    try {
      const res = await fetch(`/api/trades/${id}/review`, { method: 'POST' });
      if (!res.ok) {
        const err = await res.json() as { error?: string };
        setAiError(err.error ?? 'Failed to generate review');
        setAiStreaming(false);
        return;
      }
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) { setAiStreaming(false); return; }
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setAiReview((prev) => prev + decoder.decode(value, { stream: true }));
      }
    } catch {
      setAiError('Failed to connect to AI review service');
    } finally {
      setAiStreaming(false);
    }
  }

  function toggleMistake(m: string) {
    setSelectedMistakes((prev) => prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]);
  }

  const [closeForm, setCloseForm] = useState({ exitPrice: '', entryPrice: '', quantity: '1' });
  const closeMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch(`/api/trades/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'CLOSED',
          entryPrice: Number(closeForm.entryPrice),
          exitPrice: Number(closeForm.exitPrice),
          quantity: Number(closeForm.quantity),
          entryTime: new Date().toISOString(),
          exitTime: new Date().toISOString(),
        }),
      });
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trade', id] });
      qc.invalidateQueries({ queryKey: ['trades'] });
      toast.success('Trade closed');
    },
  });

  if (isLoading) {
    return (
      <>
        <Header title="Trade Detail" />
        <div className="p-6 space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </>
    );
  }

  if (!trade) return null;

  const pnl = trade.netPnL ?? 0;
  const rMult = trade.rMultiple ?? 0;
  const isClosed = trade.status === 'CLOSED';

  return (
    <>
      <Header
        title={`${trade.symbol} ${trade.direction}`}
        subtitle={format(new Date(trade.createdAt), 'MMM d, yyyy')}
        actions={
          <Link href="/dashboard/trades">
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Button>
          </Link>
        }
      />

      <div className="p-6 space-y-6">
        {/* Hero row */}
        <div className="flex items-start gap-4">
          <div className="flex-1 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-2xl font-black tracking-tight">{trade.symbol}</span>
              <Badge variant={trade.direction === 'LONG' ? 'long' : 'short'} className="text-xs">
                {trade.direction}
              </Badge>
              <Badge variant={trade.status === 'OPEN' ? 'default' : 'muted'} className="text-xs">
                {trade.status}
              </Badge>
              {trade.isReviewed && (
                <Badge variant="profit" className="text-xs gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Reviewed
                </Badge>
              )}
              {trade.grade && (
                <span className={cn('ml-auto text-4xl font-black',
                  trade.grade === 'A' ? 'text-profit' : trade.grade === 'F' || trade.grade === 'D' ? 'text-loss' : 'text-warning'
                )}>
                  {trade.grade}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Net P&L</p>
                <p className={cn('text-3xl font-bold tabular-nums', pnlColor(pnl))}>
                  {pnl >= 0 ? '+' : ''}{formatCurrency(pnl)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">R-Multiple</p>
                <p className={cn('text-3xl font-bold tabular-nums', pnlColor(rMult))}>
                  {formatR(rMult)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Strategy</p>
                <p className="text-lg font-semibold">{trade.strategy?.name ?? '—'}</p>
              </div>
            </div>

            {trade.mistakes.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {trade.mistakes.map((m) => (
                  <Badge key={m} variant="loss" className="gap-1 text-[10px]">
                    <AlertTriangle className="h-2.5 w-2.5" />{MISTAKE_LABELS[m] ?? m}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Close Trade panel — only for OPEN/PLANNED trades */}
        {!isClosed && (
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader><CardTitle className="text-sm normal-case font-semibold text-foreground">Close This Trade</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-3 items-end">
                <Input label="Entry Price" type="number" step="any" value={closeForm.entryPrice} onChange={(e) => setCloseForm({ ...closeForm, entryPrice: e.target.value })} placeholder={trade.plannedEntry?.toString() ?? '0.00'} />
                <Input label="Exit Price" type="number" step="any" value={closeForm.exitPrice} onChange={(e) => setCloseForm({ ...closeForm, exitPrice: e.target.value })} placeholder="0.00" />
                <Input label="Quantity" type="number" step="any" value={closeForm.quantity} onChange={(e) => setCloseForm({ ...closeForm, quantity: e.target.value })} />
                <Button onClick={() => closeMutation.mutate()} loading={closeMutation.isPending} disabled={!closeForm.entryPrice || !closeForm.exitPrice}>
                  Close Trade
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="execution">Execution</TabsTrigger>
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="review">Review</TabsTrigger>
          </TabsList>

          {/* Overview tab */}
          <TabsContent value="overview" className="grid grid-cols-3 gap-4">
            <Card>
              <CardHeader><CardTitle>Price Levels</CardTitle></CardHeader>
              <CardContent>
                <MetricRow label="Planned Entry" value={trade.plannedEntry?.toFixed(5) ?? '—'} />
                <MetricRow label="Actual Entry" value={trade.entryPrice?.toFixed(5) ?? '—'} />
                <MetricRow label="Stop Loss" value={trade.plannedStopLoss?.toFixed(5) ?? '—'} />
                <MetricRow label="Take Profit" value={trade.plannedTakeProfit?.toFixed(5) ?? '—'} />
                <MetricRow label="Actual Exit" value={trade.exitPrice?.toFixed(5) ?? '—'} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Risk & Return</CardTitle></CardHeader>
              <CardContent>
                <MetricRow label="Risk Amount" value={trade.plannedRiskAmount ? formatCurrency(trade.plannedRiskAmount) : '—'} />
                <MetricRow label="Target RRR" value={trade.plannedRRR ? `${trade.plannedRRR.toFixed(1)}R` : '—'} />
                <MetricRow label="Actual R" value={formatR(rMult)} className={pnlColor(rMult)} />
                <MetricRow label="Gross P&L" value={trade.grossPnL ? formatCurrency(trade.grossPnL) : '—'} className={pnlColor(trade.grossPnL ?? 0)} />
                <MetricRow label="Fees" value={trade.fees ? formatCurrency(trade.fees) : '$0.00'} className="text-muted-foreground" />
                <MetricRow label="Net P&L" value={formatCurrency(pnl)} className={pnlColor(pnl)} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Context</CardTitle></CardHeader>
              <CardContent>
                <MetricRow label="Session" value={trade.session ?? '—'} />
                <MetricRow label="Timeframe" value={trade.timeframe ?? '—'} />
                <MetricRow label="Quantity" value={trade.quantity?.toString() ?? '—'} />
                <MetricRow label="Entry Time" value={trade.entryTime ? format(new Date(trade.entryTime), 'HH:mm') : '—'} />
                <MetricRow label="Exit Time" value={trade.exitTime ? format(new Date(trade.exitTime), 'HH:mm') : '—'} />
                {trade.tags.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-1">
                    {trade.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Execution tab */}
          <TabsContent value="execution" className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Chart Screenshots</CardTitle></CardHeader>
              <CardContent>
                <ChartUpload tradeId={trade.id} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Trade Timeline</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-0">
                  {[
                    { time: trade.createdAt, label: 'Trade Planned', icon: Clock, color: 'text-primary' },
                    trade.entryTime && { time: trade.entryTime, label: `Entered @ ${trade.entryPrice?.toFixed(5)}`, icon: TrendingUp, color: 'text-profit' },
                    trade.exitTime && { time: trade.exitTime, label: `Closed @ ${trade.exitPrice?.toFixed(5)} · ${formatR(rMult)}`, icon: Star, color: pnlColor(rMult) },
                  ].filter(Boolean).map((event, i) => {
                    if (!event) return null;
                    const { time, label, icon: Icon, color } = event as { time: string; label: string; icon: typeof Clock; color: string };
                    return (
                      <div key={i} className="flex gap-4 pb-6 last:pb-0">
                        <div className="flex flex-col items-center">
                          <div className={cn('w-8 h-8 rounded-full border-2 border-border flex items-center justify-center bg-card', color)}>
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          {i < 2 && <div className="w-px flex-1 bg-border mt-1" />}
                        </div>
                        <div className="pb-1">
                          <p className="text-sm font-medium">{label}</p>
                          <p className="text-xs text-muted-foreground">{format(new Date(time), 'MMM d, HH:mm')}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Plan tab */}
          <TabsContent value="plan">
            {trade.plan ? (
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle>Trade Thesis</CardTitle></CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-foreground">{trade.plan.thesis || '—'}</p>
                    <Separator className="my-4" />
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Entry Trigger</p>
                        <p className="text-sm">{trade.plan.entryTrigger || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Invalidation</p>
                        <p className="text-sm">{trade.plan.invalidation || '—'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Risk Plan</CardTitle></CardHeader>
                  <CardContent>
                    <MetricRow label="Risk Amount" value={formatCurrency(trade.plan.riskAmount)} />
                    <MetricRow label="Risk %" value={`${trade.plan.riskPercent.toFixed(2)}%`} />
                    <MetricRow label="Target RRR" value={`${trade.plan.targetRRR}R`} />
                    <MetricRow label="Checklist" value={trade.plan.checklistCompleted ? '✓ Completed' : '✗ Incomplete'}
                      className={trade.plan.checklistCompleted ? 'text-profit' : 'text-loss'} />
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="py-16 text-center">
                <p className="text-sm text-muted-foreground">No trade plan was created for this trade.</p>
              </div>
            )}
          </TabsContent>

          {/* Review tab */}
          <TabsContent value="review" className="space-y-4">
            {isClosed ? (
              <>
                {/* AI Review */}
                <Card className="bg-gradient-to-br from-primary/5 to-transparent border-primary/20">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2 normal-case text-sm font-semibold text-foreground">
                        <Sparkles className="h-4 w-4 text-primary" /> AI Trade Review
                      </CardTitle>
                      <Button size="sm" variant="outline" onClick={runAIReview} loading={aiStreaming} className="gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" /> {aiReview ? 'Re-run Review' : 'Generate Review'}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {aiError && (
                      <p className="text-xs text-loss bg-loss-muted rounded-lg p-3">{aiError}</p>
                    )}
                    {!aiError && !aiReview && !aiStreaming && (
                      <p className="text-xs text-muted-foreground">Generate an AI-powered analysis of this trade's setup quality, execution, and risk management.</p>
                    )}
                    {aiReview && (
                      <div className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{aiReview}{aiStreaming && <span className="inline-block w-1.5 h-4 bg-primary ml-0.5 animate-pulse" />}</div>
                    )}
                  </CardContent>
                </Card>

                {/* Grade */}
                <Card>
                  <CardHeader><CardTitle>Trade Grade</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex gap-3">
                      {GRADES.map((g) => {
                        const colors: Record<string, string> = { A: 'border-profit text-profit bg-profit-muted', B: 'border-profit/50 text-profit/70', C: 'border-warning text-warning bg-warning-muted', D: 'border-loss/50 text-loss/70', F: 'border-loss text-loss bg-loss-muted' };
                        return (
                          <button key={g} onClick={() => setSelectedGrade(selectedGrade === g ? null : g)}
                            className={cn(
                              'w-12 h-12 rounded-xl border-2 text-lg font-black transition-all hover:scale-105',
                              selectedGrade === g ? colors[g] : 'border-border text-muted-foreground hover:border-muted-foreground'
                            )}>
                            {g}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-muted-foreground mt-3">A = Perfect execution · B = Good · C = Average · D = Poor · F = Rule break</p>
                  </CardContent>
                </Card>

                {/* Mistakes */}
                <Card>
                  <CardHeader><CardTitle>Mistakes (if any)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {MISTAKES.map((m) => (
                        <button key={m} onClick={() => toggleMistake(m)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                            selectedMistakes.includes(m)
                              ? 'border-loss bg-loss-muted text-loss'
                              : 'border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground'
                          )}>
                          {MISTAKE_LABELS[m]}
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Notes */}
                <Card>
                  <CardHeader><CardTitle>Post-Trade Notes</CardTitle></CardHeader>
                  <CardContent>
                    <Textarea
                      rows={5}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="What did you do well? What would you do differently? What did the market teach you?"
                    />
                  </CardContent>
                </Card>

                <Button
                  onClick={() => reviewMutation.mutate({ grade: selectedGrade ?? undefined, mistakes: selectedMistakes, notes, isReviewed: true })}
                  loading={reviewMutation.isPending}
                  className="gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {trade.isReviewed ? 'Update Review' : 'Mark as Reviewed'}
                </Button>
              </>
            ) : (
              <div className="py-16 text-center">
                <p className="text-sm text-muted-foreground">Close this trade before reviewing it.</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
