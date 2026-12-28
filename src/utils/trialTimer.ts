interface TrialTimerOptions {
  /** Wait before the stimulus appears */
  delay: number;
  /** How long the stimulus stays visible */
  stimulusDuration: number;
  /** Time from the stimulus appearing to the next trial */
  timePerTrial: number;
  onShow: () => void;
  onHide: () => void;
  onEnd: () => void;
}

/**
 * Runs the timing of one trial. Returns a function that cancels everything
 * still pending, so a paused or abandoned trial can never advance the game.
 */
export function startTrialTimer(options: TrialTimerOptions): () => void {
  const timers = [
    setTimeout(options.onShow, options.delay),
    setTimeout(options.onHide, options.delay + options.stimulusDuration),
    setTimeout(options.onEnd, options.delay + options.timePerTrial),
  ];
  return () => timers.forEach(clearTimeout);
}
