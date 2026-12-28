import type { ModalityType, Profile, ResponseCounts, Session } from '../types';
import { GAME_MODE_CONFIGS } from '../types';

export const MODALITIES: ModalityType[] = ['position', 'sound', 'color', 'shape', 'visual'];

/** The local calendar day of a timestamp, as YYYY-MM-DD */
export function localDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Turns YYYY-MM-DD into a local date. `new Date(key)` would read it as UTC. */
export function dateFromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Every session of a profile, oldest first */
export function allSessions(profile: Profile | null): Session[] {
  if (!profile) return [];
  return Object.values(profile.dailyStats)
    .flatMap((day) => day.sessions)
    .sort((a, b) => a.startTime - b.startTime);
}

export interface DaySummary {
  date: string;
  averageNBack: number;
  sessions: number;
}

/**
 * Average level per local day, oldest first. Days come from each session's start
 * time because older versions filed sessions under the UTC day.
 */
export function dailyLevels(sessions: Session[]): DaySummary[] {
  const days = new Map<string, number[]>();
  for (const session of sessions) {
    const key = localDateKey(session.startTime);
    days.set(key, [...(days.get(key) ?? []), session.nBackLevel]);
  }
  return [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, levels]) => ({
      date,
      averageNBack: levels.reduce((sum, level) => sum + level, 0) / levels.length,
      sessions: levels.length,
    }));
}

/** Average score per modality, for the modalities that were played */
export function modalityAverages(
  sessions: Session[]
): { modality: ModalityType; average: number }[] {
  return MODALITIES.flatMap((modality) => {
    const scores = sessions
      .map((session) => session[`${modality}Score`])
      .filter((score): score is number => typeof score === 'number');
    if (scores.length === 0) return [];
    return [{ modality, average: scores.reduce((sum, score) => sum + score, 0) / scores.length }];
  });
}

/** Active playing time in seconds, without pauses */
export function sessionSeconds(session: Session): number {
  if (!session.endTime) return 0;
  return Math.max(0, Math.round((session.endTime - session.startTime - (session.pausedMs ?? 0)) / 1000));
}

export function levelModeName(session: Session): string {
  if (session.fixedLevel) return 'Fixed';
  return session.isManualMode ? 'Manual' : 'Automatic';
}

export function totalCounts(counts: Session['counts']): ResponseCounts | null {
  if (!counts) return null;
  const total: ResponseCounts = { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0 };
  for (const count of Object.values(counts)) {
    total.hits += count.hits;
    total.misses += count.misses;
    total.falseAlarms += count.falseAlarms;
    total.correctRejections += count.correctRejections;
  }
  return total;
}

/** One tab-separated row per session, oldest first */
export function sessionsToTsv(sessions: Session[]): string {
  const percent = (score: number | undefined) => (score === undefined ? '' : score.toFixed(1));
  const header = [
    'Date', 'Time', 'Mode', 'N-Back', 'Level', 'Scoring', 'Total score',
    'Position', 'Sound', 'Color', 'Shape', 'Hits', 'Misses', 'False alarms', 'Duration (s)',
  ];

  const rows = sessions.map((session) => {
    const counts = totalCounts(session.counts);
    return [
      localDateKey(session.startTime),
      new Date(session.startTime).toTimeString().slice(0, 5),
      GAME_MODE_CONFIGS[session.gameMode]?.name ?? session.gameMode,
      session.nBackLevel,
      levelModeName(session),
      session.config?.jaeggiMode ? 'Jaeggi' : 'Standard',
      percent(session.totalScore),
      percent(session.positionScore),
      percent(session.soundScore),
      percent(session.colorScore),
      percent(session.shapeScore),
      counts?.hits ?? '',
      counts?.misses ?? '',
      counts?.falseAlarms ?? '',
      sessionSeconds(session),
    ];
  });

  return [header, ...rows].map((row) => row.join('\t')).join('\n');
}
