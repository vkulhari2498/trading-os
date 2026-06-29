'use client';

import { signOut, useSession } from 'next-auth/react';

export function Header({ title }: { title: string }) {
  const { data: session } = useSession();
  return (
    <header className="h-14 border-b border-border flex items-center justify-between px-6">
      <h1 className="text-sm font-semibold text-foreground">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">{session?.user?.email}</span>
        <button
          onClick={() => signOut({ callbackUrl: '/auth/login' })}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
