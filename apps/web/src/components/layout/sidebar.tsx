'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, ArrowUpDown, BarChart3, BookOpen,
  Brain, Library, Settings, Zap, ChevronRight, X,
} from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/trades', label: 'Trades', icon: ArrowUpDown },
  { href: '/dashboard/strategies', label: 'Strategies', icon: Zap },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/dashboard/journal', label: 'Journal', icon: BookOpen },
  { href: '/dashboard/knowledge', label: 'Knowledge', icon: Library },
  { href: '/dashboard/intelligence', label: 'Intelligence', icon: Brain },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const path = usePathname();

  function isActive(href: string, exact?: boolean) {
    return exact ? path === href : path === href || path.startsWith(href + '/');
  }

  const content = (
    <>
      {/* Logo */}
      <div className="h-14 flex items-center justify-between gap-3 px-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-sm">
            <span className="text-primary-foreground font-black text-sm tracking-tight">T</span>
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">TradingOS</p>
            <p className="text-[10px] text-muted-foreground leading-none">v0.7 · Alpha</p>
          </div>
        </div>
        <button onClick={onMobileClose} className="lg:hidden text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto scrollbar-none">
        <div className="px-2 pt-2 pb-1">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Workspace</p>
        </div>
        {NAV.map(({ href, label, icon: Icon, exact }) => {
          const active = isActive(href, exact);
          return (
            <Link
              key={href}
              href={href}
              onClick={onMobileClose}
              className={cn(
                'group flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
                active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0 transition-colors', active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight className="h-3 w-3 text-primary/60" />}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-2 border-t border-border space-y-0.5">
        <Link
          href="/dashboard/settings"
          onClick={onMobileClose}
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
            path.startsWith('/dashboard/settings') ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          )}
        >
          <Settings className="h-4 w-4 shrink-0" />
          Settings
        </Link>
        <div className="flex items-center gap-3 px-3 py-2 mt-1">
          <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
            <span className="text-xs font-semibold text-primary">D</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">Demo Trader</p>
            <p className="text-[10px] text-muted-foreground truncate">PRO</p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <TooltipProvider delayDuration={0}>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 border-r border-border bg-card flex-col h-screen sticky top-0 z-30">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" onClick={onMobileClose} />
          <aside className="relative w-72 max-w-[80vw] bg-card border-r border-border flex flex-col h-screen animate-in slide-in-from-left duration-200">
            {content}
          </aside>
        </div>
      )}
    </TooltipProvider>
  );
}
