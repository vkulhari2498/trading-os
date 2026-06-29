'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { EmptyState } from '@tradingos/ui';

interface Strategy {
  id: string; name: string; description: string;
  assetClasses: string[]; timeframes: string[];
  rules: string[]; isActive: boolean; version: number;
  _count: { trades: number };
}

async function fetchStrategies(): Promise<Strategy[]> {
  const res = await fetch('/api/strategies');
  const d = await res.json() as { data: Strategy[] };
  return d.data ?? [];
}

export default function StrategiesPage() {
  const qc = useQueryClient();
  const { data: strategies = [], isLoading } = useQuery({ queryKey: ['strategies'], queryFn: fetchStrategies });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', rulesText: '' });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/strategies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          rules: form.rulesText.split('\n').filter(Boolean),
        }),
      });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['strategies'] });
      setShowForm(false);
      setForm({ name: '', description: '', rulesText: '' });
    },
  });

  return (
    <>
      <Header title="Strategies" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          <button onClick={() => setShowForm(true)} className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors">
            + New Strategy
          </button>
        </div>

        {showForm && (
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <p className="text-sm font-medium">New Strategy</p>
            <input
              className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Strategy name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <textarea
              rows={2}
              className="flex w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <textarea
              rows={4}
              className="flex w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Rules (one per line)"
              value={form.rulesText}
              onChange={(e) => setForm({ ...form, rulesText: e.target.value })}
            />
            <div className="flex gap-2">
              <button onClick={() => create.mutate()} disabled={!form.name || create.isPending} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50">
                {create.isPending ? 'Saving…' : 'Save'}
              </button>
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-border text-sm">Cancel</button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : strategies.length === 0 ? (
          <EmptyState title="No strategies yet" description="Define your trading strategies to track performance per setup." />
        ) : (
          <div className="space-y-3">
            {strategies.map((s) => (
              <div key={s.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{s.name}</p>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${s.isActive ? 'bg-green-500/10 text-green-500' : 'bg-muted text-muted-foreground'}`}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    {s.description && <p className="text-xs text-muted-foreground mt-1">{s.description}</p>}
                  </div>
                  <span className="text-xs text-muted-foreground">{s._count.trades} trades</span>
                </div>
                {s.rules.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {s.rules.slice(0, 3).map((r, i) => (
                      <li key={i} className="text-xs text-muted-foreground flex gap-2">
                        <span className="text-primary">•</span>{r}
                      </li>
                    ))}
                    {s.rules.length > 3 && <li className="text-xs text-muted-foreground">+{s.rules.length - 3} more rules</li>}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
