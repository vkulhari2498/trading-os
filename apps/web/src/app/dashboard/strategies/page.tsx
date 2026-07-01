'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Plus, Zap, X } from 'lucide-react';
import Link from 'next/link';

interface Strategy {
  id: string; name: string; description: string;
  assetClasses: string[]; timeframes: string[]; rules: string[];
  isActive: boolean; version: number; _count: { trades: number };
}

export default function StrategiesPage() {
  const qc = useQueryClient();
  const { data: strategies = [], isLoading } = useQuery<Strategy[]>({
    queryKey: ['strategies'],
    queryFn: async () => { const r = await fetch('/api/strategies'); const d = await r.json() as { data: Strategy[] }; return d.data ?? []; },
  });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', rulesText: '' });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/strategies', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, description: form.description, rules: form.rulesText.split('\n').filter(Boolean) }),
      });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['strategies'] });
      toast.success('Strategy created');
      setShowForm(false);
      setForm({ name: '', description: '', rulesText: '' });
    },
  });

  return (
    <>
      <Header title="Strategies" subtitle={`${strategies.length} strategies`}
        actions={<Button size="sm" onClick={() => setShowForm(true)} className="gap-1.5"><Plus className="h-3.5 w-3.5" />New Strategy</Button>}
      />
      <div className="p-6 space-y-4">
        {showForm && (
          <Card>
            <CardHeader><CardTitle className="text-sm normal-case font-semibold text-foreground">New Strategy</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ICT London Breakout" />
              <Textarea label="Description" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <Textarea label="Rules (one per line)" rows={4} value={form.rulesText} onChange={(e) => setForm({ ...form, rulesText: e.target.value })} />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => create.mutate()} loading={create.isPending} disabled={!form.name}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}><X className="h-3.5 w-3.5 mr-1" />Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
        ) : strategies.length === 0 ? (
          <EmptyState icon={<Zap className="h-8 w-8" />} title="No strategies yet" description="Define your trading strategies to track performance per setup." />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {strategies.map((s) => (
              <Link key={s.id} href={`/dashboard/strategies/${s.id}`}>
                <Card className="hover:border-primary/40 transition-colors cursor-pointer">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{s.name}</p>
                      <Badge variant={s.isActive ? 'profit' : 'muted'} className="text-[10px]">{s.isActive ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">{s._count.trades} trades</span>
                  </div>
                  {s.description && <p className="text-xs text-muted-foreground mb-3">{s.description}</p>}
                  {s.rules.length > 0 && (
                    <ul className="space-y-1">
                      {s.rules.slice(0, 3).map((r, i) => (
                        <li key={i} className="text-xs text-muted-foreground flex gap-2"><span className="text-primary">•</span>{r}</li>
                      ))}
                      {s.rules.length > 3 && <li className="text-xs text-muted-foreground/60">+{s.rules.length - 3} more rules</li>}
                    </ul>
                  )}
                </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
