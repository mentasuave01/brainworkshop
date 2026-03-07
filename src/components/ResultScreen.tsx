import { onMount, onCleanup } from 'solid-js';
import { gameStore, gameActions } from '../stores/gameStore';
import { audioSystem } from '../utils/audioSystem';
import { musicSystem } from '../utils/musicSystem';
import { debugLogger } from '../utils/debugLogger';
import { GAME_MODE_CONFIGS } from '../types';
import './ResultScreen.css';

const ResultScreen = () => {
  const session = () => gameStore.currentSession;
  const profile = () => gameActions.getActiveProfile();

  onMount(() => {
    const s = session();
    if (s && s.totalScore >= 80) {
      audioSystem.playApplause();
    }

    // Play music if enabled
    const p = profile();
    if (p && p.config.useMusic) {
      const categories = ['advance', 'good', 'great'] as const;
      const category = categories[Math.floor(Math.random() * categories.length)];
      musicSystem.play(category);
    }
  });

  onCleanup(() => {
    musicSystem.stop();
  });

  const handleContinue = () => {
    debugLogger.logButtonPress('Next Session');
    gameActions.startNewSession(session()?.gameMode, gameStore.isManualMode);
  };

  const handleBackToMenu = () => {
    debugLogger.logButtonPress('Back to Menu');
    gameActions.returnToTitleScreen();
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#4CAF50';
    if (score >= 50) return '#FFC107';
    return '#f44336';
  };

  const getDuration = () => {
    const s = session();
    if (s?.endTime && s?.startTime) {
      return Math.floor((s.endTime - s.startTime) / 1000);
    }
    return 0;
  };

  const getMatchesText = () => {
    const s = session();
    if (!s) return '0 / 0';

    const modalities = GAME_MODE_CONFIGS[s.gameMode].modalities;
    let totalMatches = 0;
    let correctMatches = 0;

    for (const trial of s.trials) {
      if (trial.index < s.nBackLevel) continue;

      const checkModality = (shouldMatch: boolean | undefined, match: boolean | null | undefined) => {
        if (shouldMatch === true) {
          totalMatches++;
          if (match === true) {
            correctMatches++;
          }
        }
      };

      if (modalities.includes('position')) checkModality(trial.positionShouldMatch, trial.positionMatch);
      if (modalities.includes('sound')) checkModality(trial.soundShouldMatch, trial.soundMatch);
      if (modalities.includes('color')) checkModality(trial.colorShouldMatch, trial.colorMatch);
      if (modalities.includes('visual')) checkModality(trial.visualShouldMatch, trial.visualMatch);
      if (modalities.includes('shape')) checkModality(trial.shapeShouldMatch, trial.shapeMatch);

      if (s.gameMode.includes('arithmetic')) {
        if (trial.arithmeticCorrectAnswer) {
          totalMatches++;
          if (trial.arithmeticAnswer === trial.arithmeticCorrectAnswer) {
            correctMatches++;
          }
        }
      }
    }

    return `${correctMatches} / ${totalMatches}`;
  };

  return (
    <div class="result-screen">

      <div class="results-container">


        <div class="scores">
          <div class="total-score" style={{ color: getScoreColor(session()?.totalScore || 0) }}>
            <div class="score-value">{session()?.totalScore.toFixed(1)}%</div>
            <div class="score-label">Total Score</div>
          </div>

          <div class="modalities">

            {session()?.positionScore !== undefined && (
              <div class="modality-score">
                <div class="score-value">{session()!.positionScore!.toFixed(1)}%</div>
                <div class="score-label">Position</div>
              </div>
            )}

            {session()?.soundScore !== undefined && (
              <div class="modality-score">
                <div class="score-value">{session()!.soundScore!.toFixed(1)}%</div>
                <div class="score-label">Sound</div>
              </div>
            )}

            {session()?.colorScore !== undefined && (
              <div class="modality-score">
                <div class="score-value">{session()!.colorScore!.toFixed(1)}%</div>
                <div class="score-label">Color</div>
              </div>
            )}

            {session()?.arithmeticScore !== undefined && (
              <div class="modality-score">
                <div class="score-value">{session()!.arithmeticScore!.toFixed(1)}%</div>
                <div class="score-label">Arithmetic</div>
              </div>
            )}

          </div>
        </div>

        {!gameStore.isManualMode && (
          <div class="level-change">
            <p>Next session: {profile()?.currentNBackLevel}-back</p>
            {profile()?.strikeCount && profile()!.strikeCount > 0 && (
              <p class="strikes">Strikes: {profile()?.strikeCount} / {profile()?.config.decreaseStrikes}</p>
            )}
          </div>
        )}

        <div class="session-stats">
          <p>Matches: {getMatchesText()}</p>
          <p>Duration: {getDuration()}s</p>
        </div>
        <div class="button-group">
          <button onClick={handleContinue}>Next Session</button>
          <button onClick={handleBackToMenu}>Back to Menu</button>
        </div>
      </div>


    </div>
  );
};

export default ResultScreen;
