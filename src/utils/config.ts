import type { GameConfig, SoundSet } from '../types';
import { DEFAULT_CONFIG } from '../types';

/** Allowed range of every numeric setting. Times are in milliseconds. */
export const CONFIG_LIMITS = {
  trialsPerSession: { min: 10, max: 50 },
  timePerTrial: { min: 1000, max: 10000 },
  stimulusDuration: { min: 100, max: 2000 },
  increaseThreshold: { min: 50, max: 100 },
  maintainThreshold: { min: 0, max: 100 },
  decreaseStrikes: { min: 1, max: 5 },
  musicVolume: { min: 0, max: 1 },
} as const;

/** Sound sets the game can play */
export const SOUND_SETS: SoundSet[] = ['letters', 'numbers', 'nato'];

/** Blank time between two stimuli, so repeated positions stay distinguishable */
const MIN_BLANK_MS = 200;

/**
 * Returns a complete, playable config: missing or invalid values fall back to
 * the defaults and numbers are kept within their limits.
 */
export function normalizeConfig(config: Partial<GameConfig> | undefined): GameConfig {
  const result: GameConfig = { ...DEFAULT_CONFIG, ...config };

  for (const key of Object.keys(CONFIG_LIMITS) as (keyof typeof CONFIG_LIMITS)[]) {
    const { min, max } = CONFIG_LIMITS[key];
    const value = result[key];
    result[key] = Number.isFinite(value)
      ? Math.min(max, Math.max(min, value))
      : DEFAULT_CONFIG[key];
  }
  result.trialsPerSession = Math.round(result.trialsPerSession);
  result.decreaseStrikes = Math.round(result.decreaseStrikes);
  result.stimulusDuration = Math.min(result.stimulusDuration, result.timePerTrial - MIN_BLANK_MS);
  result.maintainThreshold = Math.min(result.maintainThreshold, result.increaseThreshold);

  // Only the first set was ever played, and sets without sounds played letters
  const soundSet = result.soundSets?.[0];
  result.soundSets = [SOUND_SETS.includes(soundSet) ? soundSet : 'letters'];

  return result;
}
