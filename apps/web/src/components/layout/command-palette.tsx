'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from '@/components/ui/command';
import { LayoutDashboard, ArrowUpDown, BarChart3, BookOpen, Brain, Library, Settings, Zap, Plus } from 'lucide-react';

const PAGES = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard, shortcut: 'G O' },
  { label: 'Trades', href: '/dashboard/trades', icon: ArrowUpDown, shortcut: 'G T' },
  { label: 'Strategies', href: '/dashboard/strategies', icon: Zap, shortcut: 'G S' },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3, shortcut: 'G A' },
  { label: 'Journal', href: '/dashboard/journal', icon: BookOpen, shortcut: 'G J' },
  { label: 'Knowledge', href: '/dashboard/knowledge', icon: Library, shortcut: 'G K' },
  { label: 'Intelligence', href: '/dashboard/intelligence', icon: Brain, shortcut: 'G I' },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
];

const ACTIONS = [
  { label: 'Log New Trade', href: '/dashboard/trades/new', icon: Plus },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  function go(href: string) {
    router.push(href);
    setOpen(false);
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search pages, actions, trades…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Actions">
          {ACTIONS.map((a) => (
            <CommandItem key={a.href} onSelect={() => go(a.href)} className="gap-3">
              <a.icon className="h-4 w-4 text-primary" />
              {a.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Navigate">
          {PAGES.map((p) => (
            <CommandItem key={p.href} onSelect={() => go(p.href)} className="gap-3">
              <p.icon className="h-4 w-4 text-muted-foreground" />
              {p.label}
              {p.shortcut && <CommandShortcut>{p.shortcut}</CommandShortcut>}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
