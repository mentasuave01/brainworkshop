import type {
  Trial,
  GameMode,
  GameConfig,
  Session,
  ModalityType,
  ResponseCounts,
} from '../types';
import {
  LETTERS,
  NUMBERS,
  NATO,
  COLORS,
  SHAPES,
  POSITIONS,
  GAME_MODE_CONFIGS,
  MAX_LEVEL,
} from '../types';

/** Matches per modality in Jaeggi mode */
const JAEGGI_MATCHES = 4;

/**
 * Number of trials in a session, as in the original Brain Workshop: the
 * configured base plus n in Jaeggi mode, or plus n² in Standard mode. The first
 * n have nothing to match, so at least the base number of trials always count.
 */
export function sessionLength(nBackLevel: number, config: GameConfig): number {
  return config.trialsPerSession + (config.jaeggiMode ? nBackLevel : nBackLevel ** 2);
}

/**
 * Generates a sequence of trials for an n-back session
 */
export function generateTrials(
  gameMode: GameMode,
  nBackLevel: number,
  config: GameConfig
): Trial[] {
  const trials: Trial[] = [];
  const numTrials = sessionLength(nBackLevel, config);
  const modalities = GAME_MODE_CONFIGS[gameMode].modalities;

  // Get sound set
  const soundSet = getSoundSet(config.soundSets[0] || 'letters');

  const matchPatterns = config.jaeggiMode
    ? generateJaeggiMatchPattern(numTrials, nBackLevel, modalities)
    : generateRandomMatchPattern(numTrials, nBackLevel, modalities);

  for (let i = 0; i < numTrials; i++) {
    const trial: Trial = {
      index: i,
      position: Math.floor(Math.random() * POSITIONS),
      sound: soundSet[Math.floor(Math.random() * soundSet.length)],
      nBackLevel: config.variableNBack
        ? Math.floor(Math.random() * nBackLevel) + 1
        : nBackLevel,
      positionMatch: null,
      soundMatch: null,
      colorMatch: null,
      visualMatch: null,
      shapeMatch: null,
      positionShouldMatch: false,
      soundShouldMatch: false,
      timestamp: 0,
    };

    // Add color for triple/quadruple modes
    if (modalities.includes('color')) {
      trial.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      trial.colorShouldMatch = false;
    }

    // Add shape for quad mode
    if (modalities.includes('shape')) {
      trial.shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      trial.shapeShouldMatch = false;
    }

    // Add visual cue for combination modes
    if (modalities.includes('visual')) {
      trial.visualCue = soundSet[Math.floor(Math.random() * soundSet.length)];
      trial.visualShouldMatch = false;
    }

    // Add arithmetic for arithmetic modes
    if (gameMode.includes('arithmetic')) {
      const operations = getEnabledOperations(config.arithmeticOperations);
      trial.arithmeticOperation = operations[Math.floor(Math.random() * operations.length)];
      trial.arithmeticNumber = Math.floor(
        Math.random() * (config.arithmeticMaxNumber + 1)
      );
    }

    // Apply match patterns
    if (i >= trial.nBackLevel) {
      const nBackTrial = trials[i - trial.nBackLevel];

      if (matchPatterns.position?.[i]) {
        trial.position = nBackTrial.position;
        trial.positionShouldMatch = true;
      } else {
        while (trial.position === nBackTrial.position) {
          trial.position = Math.floor(Math.random() * POSITIONS);
        }
      }

      if (matchPatterns.sound?.[i]) {
        trial.sound = nBackTrial.sound;
        trial.soundShouldMatch = true;
      } else {
        while (trial.sound === nBackTrial.sound) {
          trial.sound = soundSet[Math.floor(Math.random() * soundSet.length)];
        }
      }

      if (matchPatterns.color?.[i] && trial.color && nBackTrial.color) {
        trial.color = nBackTrial.color;
        trial.colorShouldMatch = true;
      } else if (trial.color && nBackTrial.color) {
        while (trial.color === nBackTrial.color) {
          trial.color = COLORS[Math.floor(Math.random() * COLORS.length)];
        }
      }

      if (matchPatterns.shape?.[i] && trial.shape && nBackTrial.shape) {
        trial.shape = nBackTrial.shape;
        trial.shapeShouldMatch = true;
      } else if (trial.shape && nBackTrial.shape) {
        while (trial.shape === nBackTrial.shape) {
          trial.shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        }
      }

      if (matchPatterns.visual?.[i] && trial.visualCue && nBackTrial.visualCue) {
        trial.visualCue = nBackTrial.visualCue;
        trial.visualShouldMatch = true;
      } else if (trial.visualCue && nBackTrial.visualCue) {
        while (trial.visualCue === nBackTrial.visualCue) {
          trial.visualCue = soundSet[Math.floor(Math.random() * soundSet.length)];
        }
      }
    }

    // Calculate arithmetic answer
    if (trial.arithmeticOperation && trial.arithmeticNumber !== undefined && i >= trial.nBackLevel) {
      const nBackTrial = trials[i - trial.nBackLevel];
      if (nBackTrial.arithmeticNumber !== undefined) {
        trial.arithmeticCorrectAnswer = calculateArithmetic(
          nBackTrial.arithmeticNumber,
          trial.arithmeticNumber,
          trial.arithmeticOperation
        ).toString();
      }
    }

    trials.push(trial);
  }

  return trials;
}

type MatchPattern = Partial<Record<ModalityType, boolean[]>>;

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Indices of the trials that have a trial n steps before them */
function matchableIndices(numTrials: number, nBackLevel: number): number[] {
  return Array.from(
    { length: Math.max(0, numTrials - nBackLevel) },
    (_, i) => i + nBackLevel
  );
}

/**
 * Generates match pattern for Jaeggi mode: exactly 4 matches in every active
 * modality. Position and sound share 2 of theirs, as in the original protocol.
 */
function generateJaeggiMatchPattern(
  numTrials: number,
  nBackLevel: number,
  modalities: ModalityType[]
): MatchPattern {
  const available = matchableIndices(numTrials, nBackLevel);
  const pattern: MatchPattern = {};
  const mark = (modality: ModalityType, indices: number[]) => {
    const matches = Array(numTrials).fill(false);
    for (const index of indices) matches[index] = true;
    pattern[modality] = matches;
  };

  const order = shuffle(available);
  for (const modality of modalities) {
    if (modality === 'position') {
      mark(modality, order.slice(0, JAEGGI_MATCHES));
    } else if (modality === 'sound') {
      mark(modality, order.slice(JAEGGI_MATCHES - 2, JAEGGI_MATCHES * 2 - 2));
    } else {
      mark(modality, shuffle(available).slice(0, JAEGGI_MATCHES));
    }
  }

  return pattern;
}

/**
 * Generates a random match pattern: each trial has a 25% chance of a match in
 * each active modality, and every modality gets at least one.
 */
function generateRandomMatchPattern(
  numTrials: number,
  nBackLevel: number,
  modalities: ModalityType[]
): MatchPattern {
  const available = matchableIndices(numTrials, nBackLevel);
  const pattern: MatchPattern = {};

  for (const modality of modalities) {
    const matches = Array(numTrials).fill(false);
    for (const index of available) matches[index] = Math.random() < 0.25;
    if (!matches.includes(true)) {
      matches[available[Math.floor(Math.random() * available.length)]] = true;
    }
    pattern[modality] = matches;
  }

  return pattern;
}

/**
 * Gets the sound set based on configuration
 */
function getSoundSet(soundSetName: string): string[] {
  switch (soundSetName) {
    case 'numbers':
      return NUMBERS.slice(0, 8);
    case 'nato':
      return NATO;
    case 'letters':
    default:
      return LETTERS;
  }
}

/**
 * Gets enabled arithmetic operations
 */
function getEnabledOperations(operations: {
  addition: boolean;
  subtraction: boolean;
  multiplication: boolean;
  division: boolean;
}): string[] {
  const enabled: string[] = [];
  if (operations.addition) enabled.push('plus');
  if (operations.subtraction) enabled.push('minus');
  if (operations.multiplication) enabled.push('times');
  if (operations.division) enabled.push('divide');
  return enabled.length > 0 ? enabled : ['plus'];
}

/**
 * Calculates arithmetic result
 */
function calculateArithmetic(
  nBackNumber: number,
  currentNumber: number,
  operation: string
): number {
  switch (operation) {
    case 'plus':
      return nBackNumber + currentNumber;
    case 'minus':
      return nBackNumber - currentNumber;
    case 'times':
      return nBackNumber * currentNumber;
    case 'divide':
      return currentNumber !== 0
        ? Math.round((nBackNumber / currentNumber) * 100) / 100
        : 0;
    default:
      return 0;
  }
}

/**
 * Counts hits, misses, false alarms and correct rejections for each active
 * modality. The first n trials cannot be matches, so they are skipped.
 */
export function countResponses(
  session: Pick<Session, 'gameMode' | 'nBackLevel' | 'trials'>
): Partial<Record<ModalityType, ResponseCounts>> {
  const counts: Partial<Record<ModalityType, ResponseCounts>> = {};

  for (const modality of GAME_MODE_CONFIGS[session.gameMode].modalities) {
    const count: ResponseCounts = { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0 };

    for (const trial of session.trials) {
      if (trial.index < session.nBackLevel) continue;
      const isMatch = trial[`${modality}ShouldMatch`] === true;
      const pressed = trial[`${modality}Match`] === true;

      if (isMatch && pressed) count.hits++;
      else if (isMatch) count.misses++;
      else if (pressed) count.falseAlarms++;
      else count.correctRejections++;
    }

    counts[modality] = count;
  }

  return counts;
}

/**
 * Standard score: hits / (hits + misses + false alarms).
 * Undefined when there was nothing to score.
 */
function standardScore({ hits, misses, falseAlarms }: ResponseCounts): number | undefined {
  const total = hits + misses + falseAlarms;
  return total > 0 ? (hits / total) * 100 : undefined;
}

/**
 * Jaeggi score: the average of the share of matches found and the share of
 * non-matches left alone. Weighing both equally means neither doing nothing nor
 * pressing on every trial can pass. Finding no match at all scores 0.
 */
function jaeggiScore(count: ResponseCounts): number | undefined {
  const { hits, misses, falseAlarms, correctRejections } = count;
  const matches = hits + misses;
  const nonMatches = falseAlarms + correctRejections;
  if (matches + nonMatches === 0) return undefined;
  if (hits === 0) return 0;

  const hitRate = hits / matches;
  const rejectionRate = nonMatches > 0 ? correctRejections / nonMatches : 1;
  return ((hitRate + rejectionRate) / 2) * 100;
}

/**
 * Calculates session score
 */
export function calculateSessionScore(session: Session): {
  positionScore?: number;
  soundScore?: number;
  colorScore?: number;
  visualScore?: number;
  shapeScore?: number;
  arithmeticScore?: number;
  totalScore: number;
} {
  const { jaeggiMode } = session.config;
  const { modalities } = GAME_MODE_CONFIGS[session.gameMode];
  const counts = countResponses(session);
  const scores: ReturnType<typeof calculateSessionScore> = { totalScore: 0 };

  for (const modality of modalities) {
    const score = jaeggiMode ? jaeggiScore(counts[modality]!) : standardScore(counts[modality]!);
    if (score !== undefined) scores[`${modality}Score`] = score;
  }

  const arithmetic = { correct: 0, total: 0 };
  for (const trial of session.trials) {
    if (trial.index < session.nBackLevel || !trial.arithmeticCorrectAnswer) continue;
    arithmetic.total++;
    if (trial.arithmeticAnswer === trial.arithmeticCorrectAnswer) arithmetic.correct++;
  }
  if (arithmetic.total > 0) {
    scores.arithmeticScore = (arithmetic.correct / arithmetic.total) * 100;
  }

  if (jaeggiMode) {
    // The weakest modality decides
    scores.totalScore = Math.min(...modalities.map((modality) => scores[`${modality}Score`] ?? 0));
  } else {
    // All modalities pooled together
    let correct = arithmetic.correct;
    let total = arithmetic.total;
    for (const modality of modalities) {
      const { hits, misses, falseAlarms } = counts[modality]!;
      correct += hits;
      total += hits + misses + falseAlarms;
    }
    scores.totalScore = total > 0 ? (correct / total) * 100 : 0;
  }

  return scores;
}

/**
 * Determines the next n-back level based on performance
 */
export function determineNextLevel(
  currentLevel: number,
  score: number,
  strikeCount: number,
  config: GameConfig
): {
  nextLevel: number;
  newStrikeCount: number;
} {
  let nextLevel = currentLevel;
  let newStrikeCount = strikeCount;

  if (score >= config.increaseThreshold) {
    // Increase level, up to the maximum
    nextLevel = Math.max(currentLevel, Math.min(MAX_LEVEL, currentLevel + 1));
    newStrikeCount = 0;
  } else if (score < config.maintainThreshold) {
    // Add a strike
    newStrikeCount++;
    if (newStrikeCount >= config.decreaseStrikes) {
      // Decrease level
      nextLevel = Math.max(1, currentLevel - 1);
      newStrikeCount = 0;
    }
  } else {
    // Maintain level
    // Don't reset strike count in standard mode
  }

  return { nextLevel, newStrikeCount };
}
