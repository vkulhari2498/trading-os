'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Plus, Library, Pin } from 'lucide-react';
import { format } from 'date-fns';

interface Note { id: string; title: string; content: string; type: string; tags: string[]; isPinned: boolean; updatedAt: string; }

const TYPES = ['ALL', 'NOTE', 'LESSON', 'CONCEPT', 'RESEARCH'];
const TYPE_VARIANT: Record<string, 'default' | 'profit' | 'warning' | 'muted'> = {
  NOTE: 'default', LESSON: 'profit', CONCEPT: 'warning', RESEARCH: 'muted',
};

export default function KnowledgePage() {
  const qc = useQueryClient();
  const { data: notes = [], isLoading } = useQuery<Note[]>({
    queryKey: ['knowledge'],
    queryFn: async () => { const r = await fetch('/api/knowledge'); const d = await r.json() as { data: Note[] }; return d.data ?? []; },
  });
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['knowledge'] });
      toast.success('Note saved');
      setShowForm(false);
      setForm({ title: '', content: '', type: 'NOTE', tags: '' });
    },
  });

  const filtered = filter === 'ALL' ? notes : notes.filter((n) => n.type === filter);

  return (
    <>
      <Header title="Knowledge" subtitle={`${notes.length} notes`} actions={
        <Button size="sm" onClick={() => setShowForm(true)} className="gap-1.5"><Plus className="h-3.5 w-3.5" />New Note</Button>
      } />
      <div className="p-6 grid grid-cols-5 gap-6 h-[calc(100vh-3.5rem)]">
        <div className="col-span-2 space-y-3 overflow-y-auto pr-1">
          <div className="flex gap-1.5 flex-wrap">
            {TYPES.map((t) => (
              <button key={t} onClick={() => setFilter(t)}
                className={cn('px-2.5 py-1 rounded-lg text-xs font-medium transition-colors', filter === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/70')}>
                {t}
              </button>
            ))}
          </div>

          {showForm && (
            <Card>
              <CardContent className="p-4 space-y-3">
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" />
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['NOTE', 'LESSON', 'CONCEPT', 'RESEARCH'].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
                <Textarea rows={3} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Content…" />
                <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Tags (comma separated)" />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => create.mutate()} loading={create.isPending} disabled={!form.title || !form.content}>Save</Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {isLoading ? [...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />) :
           filtered.length === 0 ? (
            <div className="py-12 text-center">
              <Library className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No notes in this category</p>
            </div>
           ) : filtered.map((n) => (
            <button key={n.id} onClick={() => setSelected(n)}
              className={cn('w-full text-left rounded-xl border p-4 transition-colors', selected?.id === n.id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-muted/30')}>
              <div className="flex items-center gap-2 mb-1.5">
                <Badge variant={TYPE_VARIANT[n.type] ?? 'default'} className="text-[10px]">{n.type}</Badge>
                {n.isPinned && <Pin className="h-3 w-3 text-warning" />}
              </div>
              <p className="text-sm font-medium line-clamp-1">{n.title}</p>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{n.content}</p>
            </button>
          ))}
        </div>

        <Card className="col-span-3 overflow-y-auto">
          <CardContent className="p-6">
            {selected ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant={TYPE_VARIANT[selected.type] ?? 'default'}>{selected.type}</Badge>
                  <span className="text-xs text-muted-foreground ml-auto">{format(new Date(selected.updatedAt), 'MMM d, yyyy')}</span>
                </div>
                <h2 className="text-lg font-semibold">{selected.title}</h2>
                <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{selected.content}</p>
                {selected.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-border">
                    {selected.tags.map((tag) => <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>)}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center min-h-[300px]">
                <p className="text-sm text-muted-foreground">Select a note to read</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
