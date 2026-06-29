'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';

interface JournalLog {
  id: string; date: string; sessionType: string;
  emotionBefore?: string; emotionAfter?: string;
  mindsetRating?: number; energyLevel?: number; focusLevel?: number;
  notes?: string;
}

const EMOTIONS = ['Calm', 'Confident', 'Anxious', 'Excited', 'Frustrated', 'Focused', 'Tired', 'Fearful'];

async function fetchLogs(): Promise<JournalLog[]> {
  const res = await fetch('/api/journal');
  const d = await res.json() as { data: JournalLog[] };
  return d.data ?? [];
}

function RatingPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[...Array(10)].map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i + 1)}
          className={`w-7 h-7 rounded text-xs font-medium transition-colors ${value === i + 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
}

export default function JournalPage() {
  const qc = useQueryClient();
  const { data: logs = [] } = useQuery({ queryKey: ['journal'], queryFn: fetchLogs });
  const today = new Date().toISOString().split('T')[0]!;
  const [form, setForm] = useState({
    date: today, sessionType: 'DAILY',
    emotionBefore: '', emotionAfter: '',
    mindsetRating: 7, energyLevel: 7, focusLevel: 7, notes: '',
  });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['journal'] }),
  });

  return (
    <>
      <Header title="Journal" />
      <div className="p-6 grid grid-cols-5 gap-6">
        {/* Form */}
        <div className="col-span-2 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <p className="text-sm font-medium">Today's Entry</p>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Session</label>
                <select value={form.sessionType} onChange={(e) => setForm({ ...form, sessionType: e.target.value })}
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                  <option value="PRE_MARKET">Pre-Market</option>
                  <option value="DAILY">Daily</option>
                  <option value="POST_MARKET">Post-Market</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Emotion Before</label>
              <div className="flex flex-wrap gap-1.5">
                {EMOTIONS.map((e) => (
                  <button key={e} type="button" onClick={() => setForm({ ...form, emotionBefore: e })}
                    className={`px-2 py-1 rounded text-xs transition-colors ${form.emotionBefore === e ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Mindset ({form.mindsetRating}/10)</label>
              <RatingPicker value={form.mindsetRating} onChange={(v) => setForm({ ...form, mindsetRating: v })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Energy ({form.energyLevel}/10)</label>
              <RatingPicker value={form.energyLevel} onChange={(v) => setForm({ ...form, energyLevel: v })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Focus ({form.focusLevel}/10)</label>
              <RatingPicker value={form.focusLevel} onChange={(v) => setForm({ ...form, focusLevel: v })} />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Notes</label>
              <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="How did today go? What did you learn?"
                className="flex w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>

            <button onClick={() => create.mutate()} disabled={create.isPending}
              className="w-full h-9 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors">
              {create.isPending ? 'Saving…' : 'Save Entry'}
            </button>
          </div>
        </div>

        {/* Log history */}
        <div className="col-span-3 space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Recent Entries</p>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No journal entries yet.</p>
          ) : logs.map((log) => (
            <div key={log.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{new Date(log.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                <span className="text-xs text-muted-foreground">{log.sessionType.replace('_', ' ')}</span>
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground">
                {log.mindsetRating && <span>Mindset <strong className="text-foreground">{log.mindsetRating}/10</strong></span>}
                {log.energyLevel && <span>Energy <strong className="text-foreground">{log.energyLevel}/10</strong></span>}
                {log.focusLevel && <span>Focus <strong className="text-foreground">{log.focusLevel}/10</strong></span>}
              </div>
              {log.notes && <p className="text-xs text-muted-foreground line-clamp-2">{log.notes}</p>}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
