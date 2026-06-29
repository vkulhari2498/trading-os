'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/header';

const ASSET_CLASSES = ['FOREX', 'FUTURES', 'CRYPTO', 'STOCKS', 'OPTIONS', 'CFD'];
const TIMEFRAMES = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w'];
const SESSIONS = ['ASIA', 'LONDON', 'NEW_YORK', 'OVERLAP'];

export default function NewTradePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    symbol: '', assetClass: 'FUTURES', direction: 'LONG',
    plannedEntry: '', plannedStopLoss: '', plannedTakeProfit: '',
    plannedRiskAmount: '', timeframe: '1h', session: 'NEW_YORK',
    notes: '', tags: '',
  });

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const res = await fetch('/api/trades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: form.symbol,
        assetClass: form.assetClass,
        direction: form.direction,
        currency: 'USD',
        plannedEntry: form.plannedEntry ? Number(form.plannedEntry) : undefined,
        plannedStopLoss: form.plannedStopLoss ? Number(form.plannedStopLoss) : undefined,
        plannedTakeProfit: form.plannedTakeProfit ? Number(form.plannedTakeProfit) : undefined,
        plannedRiskAmount: form.plannedRiskAmount ? Number(form.plannedRiskAmount) : undefined,
        timeframe: form.timeframe,
        session: form.session,
        notes: form.notes || undefined,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      }),
    });
    if (res.ok) {
      router.push('/dashboard/trades');
    } else {
      const data = await res.json() as { error?: string };
      setError(data.error ?? 'Failed to create trade');
      setLoading(false);
    }
  }

  const fieldClass = 'flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring';
  const labelClass = 'text-xs font-medium text-muted-foreground';

  return (
    <>
      <Header title="New Trade" />
      <div className="p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Core */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <p className="text-sm font-medium">Trade Setup</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className={labelClass}>Symbol *</label>
                <input className={fieldClass} value={form.symbol} onChange={(e) => set('symbol', e.target.value)} placeholder="NQ, EURUSD…" required />
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Asset Class</label>
                <select className={fieldClass} value={form.assetClass} onChange={(e) => set('assetClass', e.target.value)}>
                  {ASSET_CLASSES.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Direction</label>
                <select className={fieldClass} value={form.direction} onChange={(e) => set('direction', e.target.value)}>
                  <option value="LONG">LONG</option>
                  <option value="SHORT">SHORT</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className={labelClass}>Timeframe</label>
                <select className={fieldClass} value={form.timeframe} onChange={(e) => set('timeframe', e.target.value)}>
                  {TIMEFRAMES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Session</label>
                <select className={fieldClass} value={form.session} onChange={(e) => set('session', e.target.value)}>
                  {SESSIONS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Levels */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <p className="text-sm font-medium">Levels & Risk</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { field: 'plannedEntry', label: 'Entry Price' },
                { field: 'plannedStopLoss', label: 'Stop Loss' },
                { field: 'plannedTakeProfit', label: 'Take Profit' },
                { field: 'plannedRiskAmount', label: 'Risk Amount ($)' },
              ].map(({ field, label }) => (
                <div key={field} className="space-y-1.5">
                  <label className={labelClass}>{label}</label>
                  <input
                    type="number"
                    step="any"
                    className={fieldClass}
                    value={form[field as keyof typeof form]}
                    onChange={(e) => set(field, e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <p className="text-sm font-medium">Notes & Tags</p>
            <div className="space-y-1.5">
              <label className={labelClass}>Trade thesis / notes</label>
              <textarea
                rows={3}
                className="flex w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                placeholder="Why are you taking this trade?"
              />
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>Tags (comma separated)</label>
              <input className={fieldClass} value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="breakout, trend, high-conviction" />
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex gap-3">
            <button type="submit" disabled={loading} className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {loading ? 'Saving…' : 'Save Trade'}
            </button>
            <button type="button" onClick={() => router.back()} className="px-5 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
