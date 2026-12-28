import { createStore, unwrap } from 'solid-js/store';
import type {
  GameConfig,
  GameMode,
  LevelOutcome,
  ModalityType,
  Profile,
  Session,
  Trial,
} from '../types';
import { DEFAULT_CONFIG, GAME_MODE_CONFIGS, MAX_LEVEL, PLAYABLE_MODES } from '../types';
import {
  calculateSessionScore,
  countResponses,
  determineNextLevel,
  generateTrials,
} from '../utils/gameEngine';
import { normalizeConfig } from '../utils/config';
import { localDateKey } from '../utils/history';
import { debugLogger } from '../utils/debugLogger';

const PROFILES_KEY = 'brainworkshop-profiles';
const ACTIVE_PROFILE_KEY = 'brainworkshop-activeProfile';
const DAMAGED_PROFILES_KEY = 'brainworkshop-profiles-damaged';

interface GameStore {
  // Profiles
  profiles: Profile[];
  activeProfileId: string | null;

  // Current session
  currentSession: Session | null;
  currentTrialIndex: number;

  // UI state
  isPlaying: boolean;
  isPaused: boolean;
  pausedAt: number;
  showingResult: boolean;
  saveFailed: boolean; // the browser refused to store the latest changes
}

const [gameStore, setGameStore] = createStore<GameStore>({
  profiles: [],
  activeProfileId: null,
  currentSession: null,
  currentTrialIndex: 0,
  isPlaying: false,
  isPaused: false,
  pausedAt: 0,
  showingResult: false,
  saveFailed: false,
});

/** Repairs a stored profile, so missing or invalid values cannot break the game */
function normalizeProfile(profile: Profile): Profile {
  const level = Math.round(profile.currentNBackLevel);
  return {
    ...profile,
    currentNBackLevel: level >= 1 ? level : 2,
    currentGameMode: PLAYABLE_MODES.includes(profile.currentGameMode)
      ? profile.currentGameMode
      : 'dual-nback',
    strikeCount: profile.strikeCount || 0,
    dailyStats: profile.dailyStats ?? {},
    config: normalizeConfig(profile.config),
  };
}

/** Removes the trial-by-trial detail from saved sessions. Scores are kept. */
function withoutTrials(profiles: Profile[]): Profile[] {
  return profiles.map((profile) => ({
    ...profile,
    dailyStats: Object.fromEntries(
      Object.entries(profile.dailyStats).map(([date, day]) => [
        date,
        { ...day, sessions: day.sessions.map((session) => ({ ...session, trials: [] })) },
      ])
    ),
  }));
}

function updateActiveProfile(changes: Partial<Profile>) {
  if (!gameActions.getActiveProfile()) return;
  setGameStore('profiles', (p) => p.id === gameStore.activeProfileId, changes);
  gameActions.saveToLocalStorage();
}

function logStimulus(session: Session, index: number) {
  const t = session.trials[index];
  if (!t) return;
  debugLogger.logTrial(index, session.trials.length, t.position, t.sound, {
    color: t.color,
    shape: t.shape,
    visualCue: t.visualCue,
  });
}

// Game actions
export const gameActions = {
  // Profile management
  createProfile(name: string): string {
    const id = `profile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const newProfile: Profile = {
      id,
      name,
      createdAt: Date.now(),
      currentNBackLevel: 2,
      currentGameMode: 'dual-nback',
      strikeCount: 0,
      dailyStats: {},
      config: { ...DEFAULT_CONFIG },
    };

    setGameStore('profiles', (profiles) => [...profiles, newProfile]);
    gameActions.saveToLocalStorage();
    return id;
  },

  setActiveProfile(profileId: string) {
    // A running session belongs to the profile that started it
    if (gameStore.isPlaying) return;
    setGameStore('activeProfileId', profileId);
    gameActions.saveToLocalStorage();
  },

  getActiveProfile(): Profile | null {
    return gameStore.profiles.find((p) => p.id === gameStore.activeProfileId) || null;
  },

  updateProfileConfig(profileId: string, config: Partial<GameConfig>) {
    setGameStore(
      'profiles',
      (p) => p.id === profileId,
      'config',
      (current) => normalizeConfig({ ...current, ...config })
    );
    gameActions.saveToLocalStorage();
  },

  deleteProfile(profileId: string) {
    // There is always at least one profile, and never one missing mid-session
    if (gameStore.isPlaying || gameStore.profiles.length <= 1) return;

    setGameStore('profiles', (profiles) => profiles.filter((p) => p.id !== profileId));
    if (gameStore.activeProfileId === profileId) {
      setGameStore('activeProfileId', gameStore.profiles[0].id);
    }
    gameActions.saveToLocalStorage();
  },

  setNBackLevel(level: number) {
    updateActiveProfile({
      currentNBackLevel: Math.max(1, Math.min(MAX_LEVEL, level)),
      strikeCount: 0,
    });
  },

  setFixedLevel(fixedLevel: boolean) {
    updateActiveProfile({ fixedLevel });
  },

  setGameMode(mode: GameMode) {
    updateActiveProfile({ currentGameMode: mode });
  },

  // Session management
  startNewSession() {
    const profile = gameActions.getActiveProfile();
    if (!profile) return;

    const mode = profile.currentGameMode;
    const nBackLevel = profile.currentNBackLevel;
    const config = normalizeConfig(unwrap(profile).config);

    const session: Session = {
      id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      profileId: profile.id,
      gameMode: mode,
      nBackLevel,
      trials: generateTrials(mode, nBackLevel, config),
      startTime: Date.now(),
      pausedMs: 0,
      totalScore: 0,
      fixedLevel: profile.fixedLevel ?? false,
      config,
    };

    setGameStore({
      currentSession: session,
      currentTrialIndex: 0,
      isPlaying: true,
      isPaused: false,
      pausedAt: 0,
      showingResult: false,
    });

    debugLogger.logSessionStart(
      GAME_MODE_CONFIGS[mode].name,
      nBackLevel,
      session.trials.length,
      config.jaeggiMode
    );
    logStimulus(session, 0);
  },

  /** The first n trials have no trial to compare with, so answers don't count yet */
  canRespond(): boolean {
    const session = gameStore.currentSession;
    return (
      !!session &&
      gameStore.isPlaying &&
      !gameStore.isPaused &&
      gameStore.currentTrialIndex >= session.nBackLevel
    );
  },

  recordResponse(modality: ModalityType) {
    if (!gameActions.canRespond()) return;

    debugLogger.logUserInput(modality);
    setGameStore(
      'currentSession',
      'trials',
      gameStore.currentTrialIndex,
      `${modality}Match`,
      true
    );
  },

  recordArithmeticAnswer(answer: string) {
    if (!gameActions.canRespond()) return;
    setGameStore(
      'currentSession',
      'trials',
      gameStore.currentTrialIndex,
      'arithmeticAnswer',
      answer
    );
  },

  nextTrial() {
    const session = gameStore.currentSession;
    if (!session || !gameStore.isPlaying || gameStore.isPaused) return;

    const index = gameStore.currentTrialIndex;
    const trial = session.trials[index];
    if (index < session.nBackLevel) {
      debugLogger.logTrialSkipped(index);
    } else {
      debugLogger.logTrialResult(index, [
        { name: 'position', shouldMatch: trial.positionShouldMatch, userPressed: trial.positionMatch },
        { name: 'sound', shouldMatch: trial.soundShouldMatch, userPressed: trial.soundMatch },
        { name: 'color', shouldMatch: trial.colorShouldMatch, userPressed: trial.colorMatch },
        { name: 'visual', shouldMatch: trial.visualShouldMatch, userPressed: trial.visualMatch },
        { name: 'shape', shouldMatch: trial.shapeShouldMatch, userPressed: trial.shapeMatch },
      ]);
    }

    if (index + 1 >= session.trials.length) {
      gameActions.endSession();
    } else {
      setGameStore('currentTrialIndex', index + 1);
      logStimulus(session, index + 1);
    }
  },

  endSession() {
    if (!gameStore.currentSession || !gameStore.isPlaying) return;

    const session = unwrap(gameStore.currentSession);
    const scores = calculateSessionScore(session);
    // The session belongs to the profile that started it
    const profile = gameStore.profiles.find((p) => p.id === session.profileId);

    let nextLevel = session.nBackLevel;
    let strikeCount = profile?.strikeCount ?? 0;
    let levelOutcome: LevelOutcome = 'fixed';

    if (!session.fixedLevel) {
      const next = determineNextLevel(
        session.nBackLevel,
        scores.totalScore,
        strikeCount,
        session.config
      );
      nextLevel = next.nextLevel;
      if (nextLevel > session.nBackLevel) levelOutcome = 'up';
      else if (nextLevel < session.nBackLevel) levelOutcome = 'down';
      else if (next.newStrikeCount > strikeCount) levelOutcome = 'strike';
      else levelOutcome = 'stay';
      strikeCount = next.newStrikeCount;
    }

    const finished: Session = {
      ...session,
      ...scores,
      endTime: Date.now(),
      counts: countResponses(session),
      levelOutcome,
      nextLevel,
    };

    if (profile) {
      const date = localDateKey(finished.startTime);
      const sessions = [...(profile.dailyStats[date]?.sessions ?? []), { ...finished, trials: [] }];

      setGameStore('profiles', (p) => p.id === profile.id, {
        currentNBackLevel: nextLevel,
        strikeCount,
        dailyStats: {
          ...profile.dailyStats,
          [date]: {
            date,
            sessions,
            totalSessions: sessions.length,
            averageNBack: sessions.reduce((sum, s) => sum + s.nBackLevel, 0) / sessions.length,
          },
        },
      });
    }

    setGameStore({
      currentSession: finished,
      isPlaying: false,
      isPaused: false,
      showingResult: true,
    });

    debugLogger.logSessionEnd(
      scores.totalScore,
      scores.totalScore >= session.config.increaseThreshold,
      {
        position: scores.positionScore,
        sound: scores.soundScore,
        color: scores.colorScore,
        visual: scores.visualScore,
        arithmetic: scores.arithmeticScore,
      },
      session.config.jaeggiMode
    );

    gameActions.saveToLocalStorage();
  },

  pauseSession() {
    if (!gameStore.isPlaying || gameStore.isPaused) return;
    setGameStore({ isPaused: true, pausedAt: Date.now() });
  },

  resumeSession() {
    if (!gameStore.isPaused) return;
    const pausedFor = Date.now() - gameStore.pausedAt;
    setGameStore('currentSession', 'pausedMs', (ms) => (ms ?? 0) + pausedFor);
    setGameStore({ isPaused: false, pausedAt: 0 });
  },

  getCurrentTrial(): Trial | null {
    return gameStore.currentSession?.trials[gameStore.currentTrialIndex] || null;
  },

  // Load/save to localStorage
  saveToLocalStorage() {
    const write = (profiles: Profile[]) => {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
      localStorage.setItem(ACTIVE_PROFILE_KEY, gameStore.activeProfileId || '');
    };

    try {
      write(unwrap(gameStore.profiles));
      setGameStore('saveFailed', false);
    } catch (error) {
      // Sessions from older versions carry trial details that nothing reads
      try {
        write(withoutTrials(unwrap(gameStore.profiles)));
        setGameStore('saveFailed', false);
      } catch {
        console.error('Failed to save profiles:', error);
        setGameStore('saveFailed', true);
      }
    }
  },

  loadFromLocalStorage() {
    let profilesData: string | null = null;
    let activeProfileId: string | null = null;

    try {
      profilesData = localStorage.getItem(PROFILES_KEY);
      activeProfileId = localStorage.getItem(ACTIVE_PROFILE_KEY);
      if (profilesData) {
        setGameStore('profiles', (JSON.parse(profilesData) as Profile[]).map(normalizeProfile));
      }
    } catch (error) {
      console.error('Failed to load profiles:', error);
      // Keep the unreadable data instead of overwriting it with a new profile
      try {
        if (profilesData) localStorage.setItem(DAMAGED_PROFILES_KEY, profilesData);
      } catch {
        // Nothing more can be done without storage
      }
    }

    if (gameStore.profiles.length === 0) gameActions.createProfile('Player 1');

    const isKnown = gameStore.profiles.some((p) => p.id === activeProfileId);
    gameActions.setActiveProfile(isKnown ? activeProfileId! : gameStore.profiles[0].id);
  },

  // Reset to title screen
  returnToTitleScreen() {
    setGameStore({
      currentSession: null,
      currentTrialIndex: 0,
      isPlaying: false,
      isPaused: false,
      pausedAt: 0,
      showingResult: false,
    });
  },
};

export { gameStore };
