'use client';
import React from 'react';
import { usePathname } from 'next/navigation';
import type { Season } from '@/lib/seasonalTheme';
import { ChristmasAnnouncementBar, SeasonContext } from './Season';
import Header from '@/components/Header';
import { StoreProvider } from '@/contexts/StoreContext';
import { MenuProvider } from '@/contexts/MenuContext';

export default function AppShellClient({ children, season }: { children: React.ReactNode; season?: Season }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  return (
    <SeasonContext.Provider value={season}>
      <MenuProvider>
        <StoreProvider>
          {isAdmin ? children : <div className="storefront" data-season={season}><ChristmasAnnouncementBar /><Header />{children}</div>}
        </StoreProvider>
      </MenuProvider>
    </SeasonContext.Provider>
  );
}

