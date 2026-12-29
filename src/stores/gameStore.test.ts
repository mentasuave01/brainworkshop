import { beforeEach, describe, expect, it } from 'bun:test';
import type { Profile, Session } from '../types';

const stored = new Map<string, string>();
let quota = Infinity;
globalThis.localStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => {
        if (value.length > quota) throw new Error('QuotaExceededError');
        stored.set(key, value);
    },
} as Storage;
console.log = () => {};
console.error = () => {};

const { gameStore, gameActions } = await import('./gameStore');
const PROFILES = 'brainworkshop-profiles';

const active = () => gameActions.getActiveProfile()!;
const sessionsOf = (profile: Profile): Session[] =>
    Object.values(profile.dailyStats).flatMap((day) => day.sessions);
const playToEnd = () => {
    while (gameStore.isPlaying) gameActions.nextTrial();
};

beforeEach(() => {
    quota = Infinity;
    gameActions.returnToTitleScreen();
    gameActions.setActiveProfile(gameActions.createProfile('Test'));
});

describe('pausing', () => {
    it('does not advance or accept answers while paused', () => {
        gameActions.startNewSession();
        gameActions.nextTrial();
        gameActions.nextTrial();
        gameActions.pauseSession();
        gameActions.nextTrial();
        gameActions.recordResponse('position');
        expect(gameStore.currentTrialIndex).toBe(2);
        expect(gameActions.getCurrentTrial()!.positionMatch).toBeNull();

        gameActions.resumeSession();
        gameActions.recordResponse('position');
        expect(gameActions.getCurrentTrial()!.positionMatch).toBe(true);
        gameActions.nextTrial();
        expect(gameStore.currentTrialIndex).toBe(3);
    });

    it('records the time spent paused', async () => {
        gameActions.startNewSession();
        gameActions.pauseSession();
        await Bun.sleep(30);
        gameActions.resumeSession();
        expect(gameStore.currentSession!.pausedMs).toBeGreaterThanOrEqual(25);
    });
});

describe('saving sessions', () => {
    it('saves fixed-level sessions, keeps the level, and stays fixed next time', () => {
        gameActions.setNBackLevel(3);
        gameActions.setFixedLevel(true);
        for (let i = 1; i <= 4; i++) {
            gameActions.startNewSession();
            playToEnd();
            expect(sessionsOf(active())).toHaveLength(i);
            expect(gameStore.currentSession!.levelOutcome).toBe('fixed');
        }
        expect(active().currentNBackLevel).toBe(3);
        expect(active().strikeCount).toBe(0);
    });

    it('lowers an automatic level after three weak sessions', () => {
        gameActions.setNBackLevel(3);
        const outcomes = [1, 2, 3].map(() => {
            gameActions.startNewSession();
            playToEnd();
            return gameStore.currentSession!.levelOutcome;
        });
        expect(outcomes).toEqual(['strike', 'strike', 'down']);
        expect(active().currentNBackLevel).toBe(2);
    });

    it('keeps the session with the profile that started it', () => {
        const owner = active().id;
        const other = gameActions.createProfile('Other');
        gameActions.startNewSession();
        gameActions.setActiveProfile(other);
        gameActions.deleteProfile(owner);
        expect(active().id).toBe(owner);
        playToEnd();
        expect(sessionsOf(active())).toHaveLength(1);
        expect(sessionsOf(gameStore.profiles.find((p) => p.id === other)!)).toHaveLength(0);
    });

    it('stores a summary without the trials', () => {
        gameActions.startNewSession();
        playToEnd();
        expect(gameStore.currentSession!.trials.length).toBeGreaterThan(0);
        const [saved] = sessionsOf(active());
        expect(saved.trials).toEqual([]);
        expect(saved.counts!.position!.misses).toBe(4);
        expect(JSON.stringify(saved).length).toBeLessThan(1500);
    });
});

describe('storage', () => {
    it('makes room by dropping old trial details, and reports a full storage', () => {
        const heavy = { ...active(), id: 'heavy', dailyStats: { '2026-01-01': {
            date: '2026-01-01', averageNBack: 2, totalSessions: 1,
            sessions: [{ id: 'old', startTime: 0, nBackLevel: 2, totalScore: 90, trials: Array(500).fill({ sound: 'C' }) }],
        } } };
        stored.set(PROFILES, JSON.stringify([heavy]));
        gameActions.loadFromLocalStorage();

        quota = 3000;
        gameActions.setNBackLevel(4);
        expect(gameStore.saveFailed).toBe(false);
        const [saved] = JSON.parse(stored.get(PROFILES)!);
        expect(saved.currentNBackLevel).toBe(4);
        expect(saved.dailyStats['2026-01-01'].sessions[0]).toMatchObject({ totalScore: 90, trials: [] });

        quota = 10;
        gameActions.setNBackLevel(5);
        expect(gameStore.saveFailed).toBe(true);
    });

    it('repairs a profile saved by the old settings screen', () => {
        const broken = { ...active(), config: { trialsPerSession: null, crabBack: true } };
        stored.set(PROFILES, JSON.stringify([broken]));
        gameActions.loadFromLocalStorage();
        gameActions.startNewSession();
        const { nBackLevel, trials } = gameStore.currentSession!;
        expect(trials).toHaveLength(20 + nBackLevel);
    });

    it('keeps a copy of data it cannot read', () => {
        stored.set(PROFILES, '{not json');
        gameActions.loadFromLocalStorage();
        expect(stored.get('brainworkshop-profiles-damaged')).toBe('{not json');
    });
});
