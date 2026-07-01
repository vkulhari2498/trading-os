'use client';
import { createContext, useContext } from 'react';

interface MobileSidebarContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const MobileSidebarContext = createContext<MobileSidebarContextValue>({
  open: false,
  setOpen: () => {},
});

export function useMobileSidebar() {
  return useContext(MobileSidebarContext);
}
