/**
 * Debug Logger for Brain Workshop
 * Outputs structured session/trial/input logs to the browser console.
 */

const PREFIX = '%c[BW-DEBUG]';
const STYLE_SESSION = 'color: #00bcd4; font-weight: bold';
const STYLE_TRIAL = 'color: #9c27b0; font-weight: bold';
const STYLE_INPUT = 'color: #ff9800; font-weight: bold';
const STYLE_RESULT = 'color: #4caf50; font-weight: bold';
const STYLE_FAIL = 'color: #f44336; font-weight: bold';

export const debugLogger = {
  /** Log when a new session starts */
  logSessionStart(mode: string, nBackLevel: number, trialCount: number, jaeggiMode: boolean = true) {
    const scoringLabel = jaeggiMode ? 'Jaeggi' : 'Normal';
    const scoringFormula = jaeggiMode
      ? '(TP+TN) / (TP+TN+FP+FN)'
      : 'TP / (TP+FP+FN)';
    console.log(
      `${PREFIX} ━━━ SESSION START ━━━`,
      STYLE_SESSION,
    );
    console.log(
      `${PREFIX} Mode: ${mode} | N-Back: ${nBackLevel} | Trials: ${trialCount} | Scoring: ${scoringLabel} [${scoringFormula}]`,
      STYLE_SESSION,
    );
  },

  /** Log the stimulus shown for a trial */
  logTrial(
    index: number,
    total: number,
    position: number,
    sound: string,
    extras?: { color?: string; shape?: string; visualCue?: string },
  ) {
    const parts = [`Position: ${position}`, `Sound/Letter: "${sound}"`];
    if (extras?.color) parts.push(`Color: ${extras.color}`);
    if (extras?.shape) parts.push(`Shape: ${extras.shape}`);
    if (extras?.visualCue) parts.push(`Visual: ${extras.visualCue}`);

    console.log(
      `${PREFIX} TRIAL ${index + 1}/${total} → ${parts.join(' | ')}`,
      STYLE_TRIAL,
    );
  },

  /** Log when the user presses a feedback button */
  logUserInput(modality: string) {
    console.log(
      `${PREFIX} USER INPUT ▶ ${modality.toUpperCase()} match`,
      STYLE_INPUT,
    );
  },

  /** Log per-trial correctness when advancing to the next trial */
  logTrialResult(
    index: number,
    modalities: Array<{
      name: string;
      shouldMatch: boolean | undefined;
      userPressed: boolean | null | undefined;
    }>,
  ) {
    const entries: string[] = [];
    let hasError = false;

    for (const m of modalities) {
      if (m.shouldMatch === undefined) continue;
      const pressed = m.userPressed === true;

      if (m.shouldMatch && pressed) {
        entries.push(`${m.name}: TP ✓`);
      } else if (!m.shouldMatch && !pressed) {
        entries.push(`${m.name}: TN –`);
      } else if (!m.shouldMatch && pressed) {
        entries.push(`${m.name}: FP ✗`);
        hasError = true;
      } else {
        entries.push(`${m.name}: FN ✗`);
        hasError = true;
      }
    }

    const style = hasError ? STYLE_FAIL : STYLE_RESULT;
    console.log(
      `${PREFIX} TRIAL ${index + 1} RESULT → ${entries.join(' | ')}`,
      style,
    );
  },

  /** Log session end with final scores and pass/fail */
  logSessionEnd(totalScore: number, passed: boolean, scores: Record<string, number | undefined>, jaeggiMode: boolean = true) {
    const scoreEntries = Object.entries(scores)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}: ${v!.toFixed(1)}%`)
      .join(' | ');

    const scoringLabel = jaeggiMode ? 'Jaeggi' : 'Normal';
    const verdict = passed ? 'PASS ✓' : 'FAIL ✗';
    const style = passed ? STYLE_RESULT : STYLE_FAIL;

    console.log(
      `${PREFIX} ━━━ SESSION END ━━━`,
      style,
    );
    console.log(
      `${PREFIX} Scoring: ${scoringLabel} | ${scoreEntries}`,
      style,
    );
    console.log(
      `${PREFIX} Total: ${totalScore.toFixed(1)}% → ${verdict}`,
      style,
    );
  },

  /** Log when a trial is skipped (first N trials are non-scoreable) */
  logTrialSkipped(index: number) {
    console.log(
      `${PREFIX} TRIAL ${index + 1} → SKIPPED (non-scoreable, no n-back reference)`,
      STYLE_TRIAL,
    );
  },

  /** Log feedback button presses on ResultScreen */
  logButtonPress(button: string) {
    console.log(
      `${PREFIX} BUTTON ▶ ${button}`,
      STYLE_INPUT,
    );
  },
};
