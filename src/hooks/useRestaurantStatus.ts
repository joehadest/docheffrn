'use client';

import { useEffect, useMemo, useState } from 'react';
import { getRestaurantStatus, type BusinessHoursConfig } from '@/utils/timeUtils';

export function useRestaurantStatus(hours: BusinessHoursConfig | null) {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        if (!hours) return;
        let timer: ReturnType<typeof setTimeout>;
        function refresh() {
            clearTimeout(timer);
            if (document.hidden) return;
            const current = new Date();
            setNow(current);
            // Alinha o status ao início do minuto, inclusive ao voltar de outra aba.
            timer = setTimeout(refresh, 60_000 - current.getTime() % 60_000);
        }
        refresh();
        document.addEventListener('visibilitychange', refresh);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, [hours]);

    return useMemo(() => getRestaurantStatus(hours, now), [hours, now]);
}
