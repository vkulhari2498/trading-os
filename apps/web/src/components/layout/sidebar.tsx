'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@tradingos/ui';

const nav = [
  { href: '/dashboard', label: 'Overview', icon: '▦' },
  { href: '/dashboard/trades', label: 'Trades', icon: '↕' },
  { href: '/dashboard/strategies', label: 'Strategies', icon: '◈' },
  { href: '/dashboard/analytics', label: 'Analytics', icon: '∿' },
  { href: '/dashboard/journal', label: 'Journal', icon: '✎' },
  { href: '/dashboard/knowledge', label: 'Knowledge', icon: '◎' },
  { href: '/dashboard/intelligence', label: 'Intelligence', icon: '✦' },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="w-56 shrink-0 border-r border-border bg-card flex flex-col h-screen sticky top-0">
      <div className="h-14 flex items-center px-4 border-b border-border">
        <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center mr-2.5">
          <span className="text-primary-foreground font-bold text-sm">T</span>
        </div>
        <span className="font-semibold text-sm tracking-tight">TradingOS</span>
      </div>

      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
              path === item.href
                ? 'bg-primary/10 text-primary font-medium'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted',
            )}
          >
            <span className="text-base leading-none">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="p-2 border-t border-border">
        <Link
          href="/dashboard/settings"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <span>⚙</span> Settings
        </Link>
      </div>
    </aside>
  );
}
