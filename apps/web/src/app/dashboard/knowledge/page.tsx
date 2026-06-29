'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';

interface Note { id: string; title: string; content: string; type: string; tags: string[]; isPinned: boolean; updatedAt: string; }

const TYPES = ['ALL', 'NOTE', 'LESSON', 'CONCEPT', 'RESEARCH'];
const TYPE_COLORS: Record<string, string> = {
  NOTE: 'bg-blue-500/10 text-blue-500',
  LESSON: 'bg-green-500/10 text-green-500',
  CONCEPT: 'bg-purple-500/10 text-purple-500',
  RESEARCH: 'bg-yellow-500/10 text-yellow-500',
};

async function fetchNotes(): Promise<Note[]> {
  const res = await fetch('/api/knowledge');
  const d = await res.json() as { data: Note[] };
  return d.data ?? [];
}

export default function KnowledgePage() {
  const qc = useQueryClient();
  const { data: notes = [] } = useQuery({ queryKey: ['knowledge'], queryFn: fetchNotes });
  const [filter, setFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Note | null>(null);
  const [form, setForm] = useState({ title: '', content: '', type: 'NOTE', tags: '' });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/knowledge', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) }),
      });
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['knowledge'] }); setShowForm(false); setForm({ title: '', content: '', type: 'NOTE', tags: '' }); },
  });

  const filtered = filter === 'ALL' ? notes : notes.filter((n) => n.type === filter);

  return (
    <>
      <Header title="Knowledge" />
      <div className="p-6 grid grid-cols-5 gap-6 h-[calc(100vh-3.5rem)]">
        {/* Sidebar list */}
        <div className="col-span-2 space-y-3 overflow-y-auto">
          <div className="flex items-center gap-2">
            <div className="flex gap-1 flex-wrap">
              {TYPES.map((t) => (
                <button key={t} onClick={() => setFilter(t)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-colors ${filter === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                  {t}
                </button>
              ))}
            </div>
            <button onClick={() => setShowForm(true)} className="ml-auto px-2 py-1 rounded text-xs font-medium bg-primary text-primary-foreground">+</button>
          </div>

          {showForm && (
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="flex h-8 w-full rounded-lg border border-input bg-card px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring">
                {['NOTE', 'LESSON', 'CONCEPT', 'RESEARCH'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <textarea rows={3} placeholder="Content…" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="flex w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
              <input placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              <div className="flex gap-2">
                <button onClick={() => create.mutate()} disabled={!form.title || !form.content} className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium disabled:opacity-50">Save</button>
                <button onClick={() => setShowForm(false)} className="px-3 py-1.5 rounded-lg border border-border text-xs">Cancel</button>
              </div>
            </div>
          )}

          {filtered.map((n) => (
            <button key={n.id} onClick={() => setSelected(n)} className={`w-full text-left rounded-xl border p-4 transition-colors ${selected?.id === n.id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-muted/30'}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs px-1.5 py-0.5 rounded ${TYPE_COLORS[n.type] ?? ''}`}>{n.type}</span>
                {n.isPinned && <span className="text-xs text-yellow-500">📌</span>}
              </div>
              <p className="text-sm font-medium line-clamp-1">{n.title}</p>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{n.content}</p>
            </button>
          ))}
        </div>

        {/* Detail view */}
        <div className="col-span-3 rounded-xl border border-border bg-card p-6 overflow-y-auto">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded ${TYPE_COLORS[selected.type] ?? ''}`}>{selected.type}</span>
                <span className="text-xs text-muted-foreground ml-auto">
                  {new Date(selected.updatedAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="text-lg font-semibold">{selected.title}</h2>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{selected.content}</p>
              {selected.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border">
                  {selected.tags.map((tag) => (
                    <span key={tag} className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">{tag}</span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <p className="text-sm text-muted-foreground">Select a note to read</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
