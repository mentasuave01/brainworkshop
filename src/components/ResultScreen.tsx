import { For, Show, onCleanup, onMount } from 'solid-js';
import { gameStore, gameActions } from '../stores/gameStore';
import { audioSystem } from '../utils/audioSystem';
import { musicSystem } from '../utils/musicSystem';
import { debugLogger } from '../utils/debugLogger';
import { sessionSeconds, totalCounts } from '../utils/history';
import { MODALITY_INFO, shortModeName } from '../utils/modalities';
import { usesEnter } from '../utils/keyboard';
import { GAME_MODE_CONFIGS, MAX_LEVEL, type Session } from '../types';
import { Icon } from './Icons';
import './ResultScreen.css';

/** What the result means for the next session */
function outcomeText(session: Session, strikes: number): { title: string; detail: string } {
  const { increaseThreshold, maintainThreshold, decreaseStrikes } = session.config;
  const next = `${session.nextLevel}-back`;

  switch (session.levelOutcome) {
    case 'up':
      return { title: 'Level up', detail: `Your next session is ${next}.` };
    case 'down':
      return { title: `Back to ${next}`, detail: 'A step down to build it up again.' };
    case 'strike':
      return {
        title: `Staying at ${next}`,
        detail: `Weak session ${strikes} of ${decreaseStrikes} (below ${maintainThreshold}%). After ${decreaseStrikes}, the level goes down.`,
      };
    case 'fixed':
      return { title: 'Session complete', detail: `Your level is fixed at ${next}.` };
    default:
      return session.nBackLevel >= MAX_LEVEL && session.totalScore >= increaseThreshold
        ? { title: 'Top level passed', detail: `${next} is the highest level.` }
        : { title: `Staying at ${next}`, detail: `Score ${increaseThreshold}% or more to level up.` };
  }
}

const ResultScreen = () => {
  let heading!: HTMLHeadingElement;

  // This screen is only shown after a finished session
  const session = () => gameStore.currentSession!;
  const profile = () => gameActions.getActiveProfile();
  const outcome = () => outcomeText(session(), profile()?.strikeCount ?? 0);
  const totals = () => totalCounts(session().counts);
  const percent = (score: number | undefined) => (score === undefined ? '–' : `${Math.round(score)}%`);

  const playAgain = () => {
    debugLogger.logButtonPress('Play again');
    gameActions.startNewSession();
  };

  const goHome = () => {
    debugLogger.logButtonPress('Home');
    gameActions.returnToTitleScreen();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    if (e.key === 'Enter' && !usesEnter(e)) playAgain();
    if (e.key === 'Escape') goHome();
  };

  onMount(() => {
    window.addEventListener('keydown', handleKeyDown);
    heading.focus();

    if (session().totalScore >= session().config.increaseThreshold) audioSystem.playApplause();

    const config = profile()?.config;
    if (config) {
      musicSystem.setEnabled(config.useMusic);
      musicSystem.setVolume(config.musicVolume);
      const categories = ['advance', 'good', 'great'] as const;
      musicSystem.play(categories[Math.floor(Math.random() * categories.length)]);
    }
  });

  onCleanup(() => {
    window.removeEventListener('keydown', handleKeyDown);
    musicSystem.stop();
  });

  return (
    <main class="page result">
      <p class="result-context">
        {shortModeName(session().gameMode)} {session().nBackLevel}-back, {sessionSeconds(session())} seconds
      </p>
      <p class="result-score" classList={{ passed: session().totalScore >= session().config.increaseThreshold }}>
        {percent(session().totalScore)}
      </p>
      <h1 ref={heading} tabindex="-1">{outcome().title}</h1>
      <p class="result-detail">{outcome().detail}</p>

      <div class="table-scroll">
        <table class="result-table">
          <thead>
            <tr><th></th><th>Found</th><th>Missed</th><th>False alarms</th><th>Score</th></tr>
          </thead>
          <tbody>
            <For each={GAME_MODE_CONFIGS[session().gameMode].modalities}>
              {(modality) => (
                <tr>
                  <th scope="row"><span class="row-label"><Icon name={modality} />{MODALITY_INFO[modality].label}</span></th>
                  <td>{session().counts?.[modality]?.hits}</td>
                  <td>{session().counts?.[modality]?.misses}</td>
                  <td>{session().counts?.[modality]?.falseAlarms}</td>
                  <td>{percent(session()[`${modality}Score`])}</td>
                </tr>
              )}
            </For>
          </tbody>
          <Show when={totals()}>
            {(total) => (
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td>{total().hits}</td>
                  <td>{total().misses}</td>
                  <td>{total().falseAlarms}</td>
                  <td>{percent(session().totalScore)}</td>
                </tr>
              </tfoot>
            )}
          </Show>
        </table>
      </div>
      <Show when={session().config.jaeggiMode}>
        <p class="hint">With Jaeggi scoring, your weakest type decides the total.</p>
      </Show>

      <div class="result-actions">
        <button class="primary-button" onClick={playAgain}>Play again</button>
        <button class="secondary-button" onClick={goHome}>Home</button>
      </div>
    </main>
  );
};

export default ResultScreen;
