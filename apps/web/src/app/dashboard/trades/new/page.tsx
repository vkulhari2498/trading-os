'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { ArrowLeft, Target, TrendingUp, FileText } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const ASSET_CLASSES = ['FOREX', 'FUTURES', 'CRYPTO', 'STOCKS', 'OPTIONS', 'CFD'];
const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w'];
const SESSIONS = ['ASIA', 'LONDON', 'NEW_YORK', 'OVERLAP'];

interface Strategy { id: string; name: string; }

export default function NewTradePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    symbol: '', assetClass: 'FUTURES', direction: 'LONG', strategyId: '',
    plannedEntry: '', plannedStopLoss: '', plannedTakeProfit: '',
    plannedRiskAmount: '', timeframe: '1h', session: 'NEW_YORK',
    thesis: '', entryTrigger: '', invalidation: '', tags: '',
  });

  const { data: strategies = [] } = useQuery<Strategy[]>({
    queryKey: ['strategies'],
    queryFn: async () => { const r = await fetch('/api/strategies'); const d = await r.json() as { data: Strategy[] }; return d.data ?? []; },
  });

  function set(field: string, value: string) { setForm((f) => ({ ...f, [field]: value })); }

  // Live RRR calculation
  const entry = parseFloat(form.plannedEntry);
  const sl = parseFloat(form.plannedStopLoss);
  const tp = parseFloat(form.plannedTakeProfit);
  const rrr = !isNaN(entry) && !isNaN(sl) && !isNaN(tp) && entry !== sl
    ? Math.abs(tp - entry) / Math.abs(entry - sl)
    : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch('/api/trades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: form.symbol,
        assetClass: form.assetClass,
        direction: form.direction,
        currency: 'USD',
        strategyId: form.strategyId || undefined,
        plannedEntry: form.plannedEntry ? Number(form.plannedEntry) : undefined,
        plannedStopLoss: form.plannedStopLoss ? Number(form.plannedStopLoss) : undefined,
        plannedTakeProfit: form.plannedTakeProfit ? Number(form.plannedTakeProfit) : undefined,
        plannedRiskAmount: form.plannedRiskAmount ? Number(form.plannedRiskAmount) : undefined,
        timeframe: form.timeframe,
        session: form.session,
        notes: form.thesis || undefined,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      }),
    });
    if (res.ok) {
      toast.success('Trade logged successfully');
      router.push('/dashboard/trades');
    } else {
      toast.error('Failed to create trade');
      setLoading(false);
    }
  }

  return (
    <>
      <Header
        title="Log New Trade"
        actions={
          <Link href="/dashboard/trades">
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Button>
          </Link>
        }
      />
      <div className="p-6 max-w-3xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Trade Setup */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm normal-case font-semibold text-foreground">
                <Target className="h-4 w-4 text-primary" /> Trade Setup
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <Input label="Symbol" value={form.symbol} onChange={(e) => set('symbol', e.target.value.toUpperCase())} placeholder="NQ, EURUSD…" required />
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Asset Class</label>
                  <Select value={form.assetClass} onValueChange={(v) => set('assetClass', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{ASSET_CLASSES.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Direction</label>
                  <div className="flex gap-2">
                    {['LONG', 'SHORT'].map((d) => (
                      <button key={d} type="button" onClick={() => set('direction', d)}
                        className={cn(
                          'flex-1 h-9 rounded-lg text-xs font-bold border transition-all',
                          form.direction === d
                            ? d === 'LONG' ? 'bg-profit-muted text-profit border-profit/30' : 'bg-loss-muted text-loss border-loss/30'
                            : 'border-border text-muted-foreground hover:border-muted-foreground'
                        )}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Strategy</label>
                  <Select value={form.strategyId} onValueChange={(v) => set('strategyId', v)}>
                    <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                    <SelectContent>
                      {strategies.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Timeframe</label>
                  <Select value={form.timeframe} onValueChange={(v) => set('timeframe', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TIMEFRAMES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Session</label>
                  <Select value={form.session} onValueChange={(v) => set('session', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{SESSIONS.map((s) => <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Levels & Risk */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm normal-case font-semibold text-foreground">
                <TrendingUp className="h-4 w-4 text-primary" /> Levels & Risk
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input label="Entry Price" type="number" step="any" value={form.plannedEntry} onChange={(e) => set('plannedEntry', e.target.value)} placeholder="0.00000" />
                <Input label="Stop Loss" type="number" step="any" value={form.plannedStopLoss} onChange={(e) => set('plannedStopLoss', e.target.value)} placeholder="0.00000" />
                <Input label="Take Profit" type="number" step="any" value={form.plannedTakeProfit} onChange={(e) => set('plannedTakeProfit', e.target.value)} placeholder="0.00000" />
                <Input label="Risk Amount" type="number" step="any" prefix="$" value={form.plannedRiskAmount} onChange={(e) => set('plannedRiskAmount', e.target.value)} placeholder="0.00" />
              </div>

              {rrr != null && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <span className="text-xs text-muted-foreground">Calculated Risk:Reward Ratio</span>
                  <Badge variant={rrr >= 1.5 ? 'profit' : rrr >= 1 ? 'warning' : 'loss'} className="text-sm font-bold">
                    1 : {rrr.toFixed(2)}
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Thesis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm normal-case font-semibold text-foreground">
                <FileText className="h-4 w-4 text-primary" /> Trade Thesis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea label="Why are you taking this trade?" rows={3} value={form.thesis} onChange={(e) => set('thesis', e.target.value)} placeholder="Market structure, confluence, setup reasoning…" />
              <div className="grid grid-cols-2 gap-3">
                <Textarea label="Entry Trigger" rows={2} value={form.entryTrigger} onChange={(e) => set('entryTrigger', e.target.value)} placeholder="What confirms entry?" />
                <Textarea label="Invalidation" rows={2} value={form.invalidation} onChange={(e) => set('invalidation', e.target.value)} placeholder="What proves the idea wrong?" />
              </div>
              <Input label="Tags" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="breakout, trend, high-conviction" hint="Comma separated" />
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button type="submit" loading={loading} className="px-6">Save Trade</Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
          </div>
        </form>
      </div>
    </>
  );
}
