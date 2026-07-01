'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { BookOpen, Smile, Battery, Eye } from 'lucide-react';
import { format } from 'date-fns';

interface JournalLog {
  id: string; date: string; sessionType: string;
  emotionBefore?: string; emotionAfter?: string;
  mindsetRating?: number; energyLevel?: number; focusLevel?: number;
  notes?: string;
}

const EMOTIONS = ['Calm', 'Confident', 'Anxious', 'Excited', 'Frustrated', 'Focused', 'Tired', 'Fearful'];

function RatingPicker({ value, onChange, icon: Icon }: { value: number; onChange: (v: number) => void; icon: typeof Smile }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <div className="flex gap-1 flex-1">
        {[...Array(10)].map((_, i) => (
          <button key={i} type="button" onClick={() => onChange(i + 1)}
            className={cn(
              'flex-1 h-6 rounded text-[10px] font-bold transition-all',
              value === i + 1 ? 'bg-primary text-primary-foreground scale-105' : 'bg-muted text-muted-foreground hover:bg-muted/70'
            )}>
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function JournalPage() {
  const qc = useQueryClient();
  const { data: logs = [], isLoading } = useQuery<JournalLog[]>({
    queryKey: ['journal'],
    queryFn: async () => { const r = await fetch('/api/journal'); const d = await r.json() as { data: JournalLog[] }; return d.data ?? []; },
  });

  const today = new Date().toISOString().split('T')[0]!;
  const [form, setForm] = useState({
    date: today, sessionType: 'DAILY', emotionBefore: '', emotionAfter: '',
    mindsetRating: 7, energyLevel: 7, focusLevel: 7, notes: '',
  });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/journal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['journal'] }); toast.success('Journal entry saved'); },
  });

  // Mindset/performance correlation (simple insight)
  const avgMindset = logs.length ? logs.reduce((s, l) => s + (l.mindsetRating ?? 0), 0) / logs.length : 0;

  return (
    <>
      <Header title="Journal" subtitle="Track your mindset, emotions, and discipline" />
      <div className="p-6 grid grid-cols-5 gap-6">
        {/* Form */}
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm normal-case font-semibold text-foreground">Today's Entry</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Date</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="flex h-9 w-full rounded-lg border border-input bg-background/50 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Session</label>
                  <Select value={form.sessionType} onValueChange={(v) => setForm({ ...form, sessionType: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PRE_MARKET">Pre-Market</SelectItem>
                      <SelectItem value="DAILY">Daily</SelectItem>
                      <SelectItem value="POST_MARKET">Post-Market</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Emotion Before</label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOTIONS.map((e) => (
                    <button key={e} type="button" onClick={() => setForm({ ...form, emotionBefore: e })}
                      className={cn('px-2.5 py-1 rounded-lg text-xs font-medium transition-colors', form.emotionBefore === e ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/70')}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <RatingPicker value={form.mindsetRating} onChange={(v) => setForm({ ...form, mindsetRating: v })} icon={Smile} />
                <RatingPicker value={form.energyLevel} onChange={(v) => setForm({ ...form, energyLevel: v })} icon={Battery} />
                <RatingPicker value={form.focusLevel} onChange={(v) => setForm({ ...form, focusLevel: v })} icon={Eye} />
              </div>

              <Textarea label="Notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="How did today go? What did you learn?" />

              <Button onClick={() => create.mutate()} loading={create.isPending} className="w-full">Save Entry</Button>
            </CardContent>
          </Card>

          {logs.length >= 3 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-primary mb-1">Insight</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your average mindset rating over the last {logs.length} entries is <strong className="text-foreground">{avgMindset.toFixed(1)}/10</strong>.
                  {avgMindset < 6 && ' Consider reviewing your pre-market routine — low mindset scores often correlate with lower win rates.'}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* History */}
        <div className="col-span-3 space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Recent Entries</p>
          {isLoading ? (
            [...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
          ) : logs.length === 0 ? (
            <EmptyState icon={<BookOpen className="h-8 w-8" />} title="No journal entries yet" description="Start logging your daily mindset to spot patterns in your trading psychology." />
          ) : logs.map((log) => (
            <Card key={log.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{format(new Date(log.date), 'EEE, MMM d')}</span>
                  <Badge variant="muted" className="text-[10px]">{log.sessionType.replace('_', ' ')}</Badge>
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground mb-2">
                  {log.mindsetRating && <span>Mindset <strong className="text-foreground tabular-nums">{log.mindsetRating}/10</strong></span>}
                  {log.energyLevel && <span>Energy <strong className="text-foreground tabular-nums">{log.energyLevel}/10</strong></span>}
                  {log.focusLevel && <span>Focus <strong className="text-foreground tabular-nums">{log.focusLevel}/10</strong></span>}
                </div>
                {log.notes && <p className="text-xs text-muted-foreground line-clamp-2">{log.notes}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
