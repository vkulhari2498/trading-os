'use client';

import { SessionProvider as AuthSessionProvider } from 'next-auth/react';
import type { ReactNode } from 'react';

interface SessionProviderProps {
  children: ReactNode;
}

export const SessionProvider = ({ children }: SessionProviderProps) => (
  <AuthSessionProvider>
    {children}
  </AuthSessionProvider>
);
