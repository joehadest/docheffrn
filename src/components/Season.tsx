'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { Season } from '@/lib/seasonalTheme';

export const SeasonContext = createContext<Season>(undefined);
export const useSeason = () => useContext(SeasonContext);

export function ChristmasTrim() {
    const [paused, setPaused] = useState(false);
    useEffect(() => {
        const update = () => setPaused(document.hidden);
        update();
        document.addEventListener('visibilitychange', update);
        return () => document.removeEventListener('visibilitychange', update);
    }, []);

    return (
        <div className="christmas-trim" aria-hidden="true" data-paused={paused}>
            <div className="christmas-snow" />
        </div>
    );
}

export function AdminTheme({ children }: { children: React.ReactNode }) {
    const season = useSeason();
    return <div className="admin-theme" data-season={season}>{children}</div>;
}
