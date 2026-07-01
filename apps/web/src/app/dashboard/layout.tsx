'use client';
import { useState } from 'react';
import { Sidebar } from '@/components/layout/sidebar';
import { CommandPalette } from '@/components/layout/command-palette';
import { Toaster } from '@/components/ui/sonner';
import { MobileSidebarContext } from '@/components/layout/mobile-sidebar-context';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <MobileSidebarContext.Provider value={{ open: mobileOpen, setOpen: setMobileOpen }}>
      <div className="flex min-h-screen bg-background">
        <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
        <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden min-w-0">
          {children}
        </main>
        <CommandPalette />
        <Toaster position="bottom-right" richColors />
      </div>
    </MobileSidebarContext.Provider>
  );
}
