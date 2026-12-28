import { For, Show, createEffect, createSignal, on, onCleanup, onMount } from 'solid-js';
import { gameStore, gameActions } from '../stores/gameStore';
import { audioSystem } from '../utils/audioSystem';
import { startTrialTimer } from '../utils/trialTimer';
import { MODALITY_INFO, shortModeName } from '../utils/modalities';
import { hasModifier } from '../utils/keyboard';
import { GAME_MODE_CONFIGS, type ModalityType } from '../types';
import { Icon } from './Icons';
import { Shape } from './Shapes';
import PauseModal from './PauseModal';
import './GameBoard.css';

/** Time to get ready before the first trial and after a pause */
const GET_READY_MS = 1000;

/** Grid cells in reading order. The center has no position of its own. */
const CELLS = [0, 1, 2, 3, null, 4, 5, 6, 7];

const GameBoard = () => {
  const [isStimulusVisible, setIsStimulusVisible] = createSignal(false);

  // This screen is only shown while a session is running
  const session = () => gameStore.currentSession!;
  const trial = () => gameActions.getCurrentTrial();
  const config = () => gameActions.getActiveProfile()?.config;
  const modalities = () => GAME_MODE_CONFIGS[session().gameMode].modalities;
  const stimulusColor = () => {
    const color = trial()?.color;
    return color ? `var(--stimulus-${color})` : undefined;
  };

  const answer = (modality: ModalityType) => {
    if (modalities().includes(modality)) gameActions.recordResponse(modality);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.repeat || hasModifier(e) || gameStore.isPaused) return;
    if (e.key === 'Escape') {
      // Without this the browser would close the pause dialog it just opened
      e.preventDefault();
      gameActions.pauseSession();
      return;
    }
    const key = e.key.toUpperCase();
    const modality = modalities().find((m) => MODALITY_INFO[m].key === key);
    if (modality) answer(modality);
  };

  onMount(() => {
    window.addEventListener('keydown', handleKeyDown);
    audioSystem.resume();
    audioSystem.preload(session().trials.map((t) => t.sound));
  });
  onCleanup(() => window.removeEventListener('keydown', handleKeyDown));

  // Run one trial at a time. Pausing cancels it; resuming shows it again.
  createEffect(
    on(
      () => [session().id, gameStore.currentTrialIndex, gameStore.isPaused] as const,
      ([, index, isPaused], previous) => {
        const current = trial();
        if (isPaused || !current) return;

        const needsPreparation = index === 0 || previous?.[2] === true;
        const cancelTimer = startTrialTimer({
          delay: needsPreparation ? GET_READY_MS : 0,
          stimulusDuration: session().config.stimulusDuration,
          timePerTrial: session().config.timePerTrial,
          onShow: () => {
            setIsStimulusVisible(true);
            audioSystem.speak(current.sound);
          },
          onHide: () => setIsStimulusVisible(false),
          onEnd: () => gameActions.nextTrial(),
        });

        onCleanup(() => {
          cancelTimer();
          setIsStimulusVisible(false);
          audioSystem.cancel();
        });
      }
    )
  );

  return (
    <div class="game" classList={{ colored: modalities().includes('color'), quad: modalities().includes('shape') }}>
      <header class="game-header">
        <button class="icon-button" aria-label="Pause" onClick={() => gameActions.pauseSession()}>
          <Icon name="pause" />
        </button>
        <h1>{shortModeName(session().gameMode)} {session().nBackLevel}-back</h1>
        <span class="trial-count">
          {gameStore.currentTrialIndex + 1} / {session().trials.length}
        </span>
        <progress
          aria-label="Session progress"
          max={session().trials.length}
          value={gameStore.currentTrialIndex + 1}
        />
      </header>

      <main class="board-area">
        <div class="board">
          <For each={CELLS}>
            {(position) => (
              <Show when={position !== null} fallback={
                <div class="board-center">
                  <Show when={isStimulusVisible() && config()?.auditoryImpairment}>
                    <span class="caption">{trial()?.sound}</span>
                  </Show>
                  <Show when={session().config.variableNBack && gameActions.canRespond()}>
                    <span class="variable-level">{trial()?.nBackLevel}-back</span>
                  </Show>
                </div>
              }>
                {(() => {
                  const isActive = () => isStimulusVisible() && trial()?.position === position;
                  return (
                    <div
                      class="cell"
                      classList={{ active: isActive() }}
                      style={{ '--stimulus': stimulusColor() }}
                    >
                      <Show when={isActive() && trial()?.shape}>
                        <Shape shape={trial()!.shape!} color={stimulusColor()!} />
                      </Show>
                    </div>
                  );
                })()}
              </Show>
            )}
          </For>
        </div>
      </main>

      <p class="game-status" aria-live="polite">
        {gameStore.currentTrialIndex < session().nBackLevel ? 'Just remember, nothing to match yet' : ''}
      </p>

      <div class="answers" style={{ '--answers': modalities().length }}>
        <For each={modalities()}>
          {(modality) => (
            <button
              class="answer"
              classList={{
                pressed: !config()?.disableVisualInputConfirmation && !!trial()?.[`${modality}Match`],
              }}
              disabled={gameStore.currentTrialIndex < session().nBackLevel}
              onClick={() => answer(modality)}
            >
              <Icon name={modality} size={26} />
              <span>{MODALITY_INFO[modality].label}</span>
              <kbd>{MODALITY_INFO[modality].key}</kbd>
            </button>
          )}
        </For>
      </div>

      <Show when={gameStore.isPaused}>
        <PauseModal />
      </Show>
    </div>
  );
};

export default GameBoard;
