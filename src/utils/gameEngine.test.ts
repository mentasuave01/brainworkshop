import { describe, it, expect } from 'bun:test';
import { calculateSessionScore, countResponses, determineNextLevel, generateTrials, sessionLength } from './gameEngine';
import { DEFAULT_CONFIG, GAME_MODE_CONFIGS, MAX_LEVEL, PLAYABLE_MODES } from '../types';
import type { GameConfig, GameMode, Session, Trial } from '../types';

describe('Game Scoring', () => {
    const createMockSession = (
        gameMode: string,
        jaeggiMode: boolean,
        trials: Partial<Trial>[]
    ): Session => {
        return {
            id: 'test-session',
            profileId: 'test-profile',
            gameMode: gameMode as any,
            nBackLevel: 2,
            trials: trials as Trial[],
            startTime: Date.now(),
            totalScore: 0,
            isManualMode: false,
            config: {
                jaeggiMode,
                timePerTrial: 3000,
                trialsPerSession: trials.length,
                variableNBack: false,
                soundSets: ['letters'],
                arithmeticOperations: {
                    addition: true,
                    subtraction: true,
                    multiplication: true,
                    division: true,
                },
                arithmeticMaxNumber: 10,
                increaseThreshold: 80,
                maintainThreshold: 50,
                decreaseStrikes: 3,
            } as any,
        };
    };

    it('calculates Standard mode score correctly (TP / (TP + FP + FN))', () => {
        const trials: Partial<Trial>[] = [
            // Trial 0: n-back level (2) - ignore
            { index: 0, position: 1, sound: 'A', nBackLevel: 2, positionShouldMatch: false, positionMatch: null },
            // Trial 1: n-back level (2) - ignore
            { index: 1, position: 2, sound: 'B', nBackLevel: 2, positionShouldMatch: false, positionMatch: null },

            // Trial 2: TP (Match & Input) - Correct
            {
                index: 2,
                position: 1, // Matches Trial 0
                sound: 'C',
                nBackLevel: 2,
                positionShouldMatch: true,
                positionMatch: true, // User input
            },
            // Trial 3: FP (No Match & Input) - Wrong
            {
                index: 3,
                position: 3, // No match
                sound: 'D',
                nBackLevel: 2,
                positionShouldMatch: false,
                positionMatch: true, // User input
            },
            // Trial 4: FN (Match & No Input) - Wrong
            {
                index: 4,
                position: 1, // Matches Trial 2
                sound: 'E',
                nBackLevel: 2,
                positionShouldMatch: true,
                positionMatch: null, // User no input
            },
            // Trial 5: TN (No Match & No Input) - Ignored in Standard
            {
                index: 5,
                position: 4, // No match
                sound: 'F',
                nBackLevel: 2,
                positionShouldMatch: false,
                positionMatch: null, // User no input
            },
        ];

        const session = createMockSession('dual-nback', false, trials);
        const scores = calculateSessionScore(session);

        // Position Score Calculation:
        // TP = 1 (Trial 2)
        // FP = 1 (Trial 3)
        // FN = 1 (Trial 4)
        // TN = 1 (Trial 5) - Ignored
        // Total considered = TP + FP + FN = 3
        // Score = 1 / 3 = 33.33%

        expect(scores.positionScore).toBeCloseTo(33.33, 1);
    });

    it('calculates Jaeggi mode score correctly (average of hit rate and rejection rate)', () => {
        const trials: Partial<Trial>[] = [
            // Trial 0: n-back level (2) - ignore
            { index: 0, position: 1, sound: 'A', nBackLevel: 2, positionShouldMatch: false, positionMatch: null },
            // Trial 1: n-back level (2) - ignore
            { index: 1, position: 2, sound: 'B', nBackLevel: 2, positionShouldMatch: false, positionMatch: null },

            // Trial 2: TP (Match & Input) - Correct
            {
                index: 2,
                position: 1, // Matches Trial 0
                sound: 'C',
                nBackLevel: 2,
                positionShouldMatch: true,
                positionMatch: true,
            },
            // Trial 3: FP (No Match & Input) - Wrong
            {
                index: 3,
                position: 3, // No match
                sound: 'D',
                nBackLevel: 2,
                positionShouldMatch: false,
                positionMatch: true,
            },
            // Trial 4: FN (Match & No Input) - Wrong
            {
                index: 4,
                position: 1, // Matches Trial 2
                sound: 'E',
                nBackLevel: 2,
                positionShouldMatch: true,
                positionMatch: null,
            },
            // Trial 5: TN (No Match & No Input) - Correct in Jaeggi
            {
                index: 5,
                position: 4, // No match
                sound: 'F',
                nBackLevel: 2,
                positionShouldMatch: false,
                positionMatch: null,
            },
        ];

        const session = createMockSession('dual-nback', true, trials);
        const scores = calculateSessionScore(session);

        // Position Score Calculation:
        // TP = 1 (Trial 2)
        // FP = 1 (Trial 3)
        // FN = 1 (Trial 4)
        // TN = 1 (Trial 5)
        // Hit rate = 1 / 2, rejection rate = 1 / 2
        // Score = (50% + 50%) / 2 = 50%

        expect(scores.positionScore).toBe(50);
    });
});

const play = (
    gameMode: GameMode,
    nBackLevel: number,
    config: Partial<GameConfig> = {},
    answer: (trial: Trial) => void = () => {}
): Session => {
    const fullConfig = { ...DEFAULT_CONFIG, ...config };
    const trials = generateTrials(gameMode, nBackLevel, fullConfig);
    trials.slice(nBackLevel).forEach(answer);
    return { id: 's', profileId: 'p', gameMode, nBackLevel, trials, startTime: 0, totalScore: 0, config: fullConfig };
};

const answerPerfectly = (trial: Trial) => {
    trial.positionMatch = trial.positionShouldMatch || null;
    trial.soundMatch = trial.soundShouldMatch || null;
    trial.colorMatch = trial.colorShouldMatch || null;
    trial.shapeMatch = trial.shapeShouldMatch || null;
};

const pressEverything = (trial: Trial) => {
    trial.positionMatch = trial.soundMatch = trial.colorMatch = trial.shapeMatch = true;
};

describe('Session length', () => {
    const lengths = (config: Partial<GameConfig>) =>
        [1, 2, 3, 4, 9].map((level) => {
            const length = sessionLength(level, { ...DEFAULT_CONFIG, ...config });
            expect(play('dual-nback', level, config).trials).toHaveLength(length);
            return length;
        });

    it('adds n trials in Jaeggi mode', () => {
        expect(lengths({ jaeggiMode: true })).toEqual([21, 22, 23, 24, 29]);
    });

    it('adds n² trials in Standard mode', () => {
        expect(lengths({ jaeggiMode: false })).toEqual([21, 24, 29, 36, 101]);
    });

    it('starts from the configured number of trials', () => {
        expect(lengths({ jaeggiMode: true, trialsPerSession: 10 })).toEqual([11, 12, 13, 14, 19]);
    });
});

describe('Match generation', () => {
    for (const mode of PLAYABLE_MODES) {
        const { modalities } = GAME_MODE_CONFIGS[mode];

        it(`gives every modality 4 matches in Jaeggi mode at every level (${mode})`, () => {
            for (let level = 1; level <= MAX_LEVEL; level++) {
                for (const trialsPerSession of [10, 20, 50]) {
                    const counts = countResponses(play(mode, level, { trialsPerSession }));
                    expect(Object.keys(counts).sort()).toEqual([...modalities].sort());
                    for (const modality of modalities) expect(counts[modality]!.misses).toBe(4);
                }
            }
        });

        it(`gives every modality at least one match in Standard mode (${mode})`, () => {
            for (let i = 0; i < 200; i++) {
                const counts = countResponses(play(mode, 2, { jaeggiMode: false, trialsPerSession: 10 }));
                for (const modality of modalities) expect(counts[modality]!.misses).toBeGreaterThan(0);
            }
        });

        it(`flags exactly the trials that repeat the one n steps back (${mode})`, () => {
            for (const jaeggiMode of [true, false]) {
                const { trials } = play(mode, 3, { jaeggiMode });
                trials.slice(3).forEach((trial, i) => {
                    expect(trial.positionShouldMatch).toBe(trial.position === trials[i].position);
                    expect(trial.soundShouldMatch).toBe(trial.sound === trials[i].sound);
                    if (trial.color) expect(trial.colorShouldMatch).toBe(trial.color === trials[i].color);
                    if (trial.shape) expect(trial.shapeShouldMatch).toBe(trial.shape === trials[i].shape);
                });
            }
        });
    }

    it('shares 2 position and sound matches in Jaeggi mode', () => {
        const { trials } = play('dual-nback', 2);
        expect(trials.filter((t) => t.positionShouldMatch && t.soundShouldMatch)).toHaveLength(2);
    });
});

describe('Passing a session', () => {
    for (const mode of PLAYABLE_MODES) {
        for (const jaeggiMode of [true, false]) {
            const label = `${mode}, ${jaeggiMode ? 'Jaeggi' : 'Standard'}`;

            it(`scores 100% for perfect answers (${label})`, () => {
                expect(calculateSessionScore(play(mode, 2, { jaeggiMode }, answerPerfectly)).totalScore).toBe(100);
            });

            it(`never passes by doing nothing or pressing everything (${label})`, () => {
                for (const trialsPerSession of [10, 20, 30, 50]) {
                    const config = { jaeggiMode, trialsPerSession };
                    expect(calculateSessionScore(play(mode, 2, config)).totalScore).toBe(0);
                    expect(calculateSessionScore(play(mode, 2, config, pressEverything)).totalScore)
                        .toBeLessThan(DEFAULT_CONFIG.increaseThreshold);
                }
            });
        }
    }
});

describe('Level changes', () => {
    it('stops at the maximum level', () => {
        expect(determineNextLevel(MAX_LEVEL - 1, 100, 0, DEFAULT_CONFIG).nextLevel).toBe(MAX_LEVEL);
        expect(determineNextLevel(MAX_LEVEL, 100, 0, DEFAULT_CONFIG).nextLevel).toBe(MAX_LEVEL);
    });

    it('goes down only after three weak sessions, and never below 1', () => {
        expect(determineNextLevel(3, 40, 1, DEFAULT_CONFIG)).toEqual({ nextLevel: 3, newStrikeCount: 2 });
        expect(determineNextLevel(3, 40, 2, DEFAULT_CONFIG)).toEqual({ nextLevel: 2, newStrikeCount: 0 });
        expect(determineNextLevel(1, 40, 2, DEFAULT_CONFIG).nextLevel).toBe(1);
    });
});
