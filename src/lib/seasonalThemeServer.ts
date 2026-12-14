import 'server-only';

import { connection } from 'next/server';
import { unstable_cache } from 'next/cache';
import { resolveSeason, type Season } from './seasonalTheme';

export const themeCacheTag = 'settings-seasonal-theme';

// Cache only the choice. The dates of the automatic season are evaluated on each request.
const readMode = unstable_cache(async () => {
    const [{ connectDB }, { Settings }] = await Promise.all([
        import('./menuModel'), import('./settingsModel'),
    ]);
    await connectDB();
    const doc = await Settings.findOne({}, { seasonalTheme: 1, _id: 0 })
        .maxTimeMS(500).lean<{ seasonalTheme?: string }>();
    return doc?.seasonalTheme ?? 'off';
}, [themeCacheTag], { tags: [themeCacheTag], revalidate: 60 });

export async function getSeason(): Promise<Season> {
    await connection();
    // Never let connection retries or a cold cache block rendering indefinitely.
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        const mode = await Promise.race([
            readMode(),
            new Promise<'off'>(resolve => { timer = setTimeout(() => resolve('off'), 650); }),
        ]);
        return resolveSeason(mode);
    } catch {
        return undefined;
    } finally {
        clearTimeout(timer);
    }
}
