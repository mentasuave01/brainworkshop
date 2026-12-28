import { describe, expect, it } from 'bun:test';
import { DEFAULT_CONFIG } from '../types';
import type { Profile, Session } from '../types';
import { allSessions, dailyLevels, dateFromKey, localDateKey, sessionSeconds, sessionsToTsv } from './history';

const session = (startTime: number, changes: Partial<Session> = {}): Session => ({
    id: `s${startTime}`,
    profileId: 'p',
    gameMode: 'dual-nback',
    nBackLevel: 2,
    trials: [],
    startTime,
    endTime: startTime + 60_000,
    totalScore: 77.777,
    config: DEFAULT_CONFIG,
    ...changes,
});

describe('history', () => {
    it('uses the local day, early and late', () => {
        for (const hour of [0, 7, 21, 23]) {
            const time = new Date(2026, 11, 28, hour, 30).getTime();
            expect(localDateKey(time)).toBe('2026-12-28');
        }
        expect(dateFromKey('2026-12-28').getDate()).toBe(28);
    });

    it('regroups sessions that were filed under another day', () => {
        const evening = new Date(2026, 11, 28, 21).getTime();
        const profile = {
            dailyStats: { '2026-12-29': { date: '2026-12-29', sessions: [session(evening)], averageNBack: 2, totalSessions: 1 } },
        } as unknown as Profile;
        expect(dailyLevels(allSessions(profile))).toEqual([{ date: '2026-12-28', averageNBack: 2, sessions: 1 }]);
    });

    it('leaves pauses out of the duration', () => {
        expect(sessionSeconds(session(0, { pausedMs: 15_000 }))).toBe(45);
    });

    it('exports one row per session', () => {
        const rows = sessionsToTsv([session(0), session(1000, { shapeScore: 50 })]).split('\n');
        expect(rows).toHaveLength(3);
        expect(new Set(rows.map((row) => row.split('\t').length)).size).toBe(1);
        expect(rows[1]).toContain('77.8');
    });
});
