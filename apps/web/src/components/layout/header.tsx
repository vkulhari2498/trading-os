'use client';
import { signOut, useSession } from 'next-auth/react';
import { Bell, Search, LogOut, Menu } from 'lucide-react';
import { useMobileSidebar } from '@/components/layout/mobile-sidebar-context';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface HeaderProps { title: string; subtitle?: string; actions?: React.ReactNode; }

export function Header({ title, subtitle, actions }: HeaderProps) {
  const { data: session } = useSession();
  const { setOpen } = useMobileSidebar();
  const initials = session?.user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase() ?? 'T';

  return (
    <header className="h-14 border-b border-border flex items-center justify-between px-4 lg:px-6 bg-background/95 backdrop-blur-sm sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button onClick={() => setOpen(true)} className="lg:hidden shrink-0 text-muted-foreground hover:text-foreground">
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-sm font-semibold text-foreground leading-none truncate">{title}</h1>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5 truncate">{subtitle}</p>}
        </div>
        {actions && <div className="hidden sm:flex items-center gap-2 ml-4">{actions}</div>}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="hidden md:flex items-center gap-2 h-8 px-3 rounded-lg border border-border bg-muted/50 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <Search className="h-3 w-3" />
          <span>Search</span>
          <kbd className="ml-2 text-[10px] font-mono border border-border rounded px-1">⌘K</kbd>
        </button>

        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-4 w-4" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="outline-none">
              <Avatar className="h-7 w-7 cursor-pointer ring-2 ring-border hover:ring-primary/50 transition-all">
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{initials}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="font-normal">
              <p className="text-sm font-medium">{session?.user?.name}</p>
              <p className="text-xs text-muted-foreground truncate">{session?.user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/auth/login' })} className="text-destructive focus:text-destructive gap-2">
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
