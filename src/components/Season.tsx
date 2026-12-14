'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { christmas, type Season } from '@/lib/seasonalTheme';

export const SeasonContext = createContext<Season>(undefined);
export const useSeason = () => useContext(SeasonContext);

export function ChristmasTrim({ className = '' }: { className?: string }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const update = () => setPaused(document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  return (
    <div className={`christmas-trim ${className}`} aria-hidden="true" data-paused={paused}>
      <div className="christmas-snow" />
    </div>
  );
}

export function ChristmasAnnouncementBar() {
  const season = useSeason();
  if (season !== 'natal') return null;

  return (
    <div className="christmas-ribbon" role="note" aria-label="Mensagem de Natal">
      <div className="christmas-ribbon-inner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/natal/azevinho.svg" alt="" aria-hidden="true" className="christmas-ribbon-holly" />
        <span className="christmas-ribbon-full">{christmas.bannerText}</span>
        <span className="christmas-ribbon-short">{christmas.bannerShort}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/natal/azevinho.svg"
          alt=""
          aria-hidden="true"
          className="christmas-ribbon-holly christmas-ribbon-holly-flip"
        />
      </div>
    </div>
  );
}

export function AdminTheme({ children }: { children: React.ReactNode }) {
  const season = useSeason();
  return (
    <div
      className="admin-theme min-h-dvh bg-[#09090B] text-zinc-100 antialiased"
      data-season={season}
    >
      {children}
    </div>
  );
}
