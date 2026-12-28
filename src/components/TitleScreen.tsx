import { For, Show, createSignal, onCleanup, onMount } from 'solid-js';
import { gameActions } from '../stores/gameStore';
import { GAME_MODE_CONFIGS, MAX_LEVEL, PLAYABLE_MODES } from '../types';
import { MODALITY_INFO, shortModeName } from '../utils/modalities';
import { sessionLength } from '../utils/gameEngine';
import { installMethod, promptInstall } from '../utils/install';
import { usesEnter } from '../utils/keyboard';
import { Icon } from './Icons';
import { Segmented } from './Controls';
import Dialog from './Dialog';
import NBackGuide from './NBackGuide';
import ProfileManager from './ProfileManager';
import Settings from './Settings';
import './TitleScreen.css';

const TitleScreen = (props: { onShowStatistics: () => void }) => {
  const [openDialog, setOpenDialog] = createSignal<'settings' | 'profiles' | 'install' | null>(null);

  // App always loads or creates a profile before showing this screen
  const profile = () => gameActions.getActiveProfile()!;
  const level = () => profile().currentNBackLevel;
  const modalities = () => GAME_MODE_CONFIGS[profile().currentGameMode].modalities;
  const trials = () => sessionLength(level(), profile().config);
  const minutes = () =>
    Math.max(1, Math.round((trials() * profile().config.timePerTrial) / 60_000));

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.repeat && !openDialog() && !usesEnter(e)) {
      gameActions.startNewSession();
    }
  };
  onMount(() => window.addEventListener('keydown', handleKeyDown));
  onCleanup(() => window.removeEventListener('keydown', handleKeyDown));

  return (
    <div class="page">
      <header class="topbar">
        <div class="brand">
          <img src="/brainworkshop_logo.webp" alt="" width="36" height="36" />
          <span>Brain Workshop</span>
        </div>
        <nav aria-label="Main">
          <button class="quiet-button" onClick={props.onShowStatistics}>
            <Icon name="statistics" /><span>Statistics</span>
          </button>
          <button class="quiet-button" onClick={() => setOpenDialog('settings')}>
            <Icon name="settings" /><span>Settings</span>
          </button>
          <button
            class="quiet-button"
            aria-label={`Profile: ${profile().name}`}
            onClick={() => setOpenDialog('profiles')}
          >
            <Icon name="profile" /><span class="profile-name">{profile().name}</span>
          </button>
        </nav>
      </header>

      <main class="home">
        <h1>New session</h1>

        <fieldset class="mode-cards">
          <legend class="visually-hidden">Mode</legend>
          <For each={PLAYABLE_MODES}>
            {(mode) => (
              <label class="mode-card">
                <input
                  type="radio"
                  name="mode"
                  checked={profile().currentGameMode === mode}
                  onChange={() => gameActions.setGameMode(mode)}
                />
                <span class="mode-icons">
                  <For each={GAME_MODE_CONFIGS[mode].modalities}>
                    {(modality) => <Icon name={modality} size={26} />}
                  </For>
                </span>
                <span class="mode-name">{shortModeName(mode)}</span>
                <span class="mode-detail">
                  {GAME_MODE_CONFIGS[mode].modalities.map((m) => MODALITY_INFO[m].label).join(', ')}
                </span>
              </label>
            )}
          </For>
        </fieldset>

        <section class="level-panel" aria-label="Level">
          <div class="level-control">
            <div class="stepper">
              <button
                class="step-button"
                aria-label="Lower level"
                disabled={level() <= 1}
                onClick={() => gameActions.setNBackLevel(level() - 1)}
              >−</button>
              <output class="level-value">{level()}-back</output>
              <button
                class="step-button"
                aria-label="Higher level"
                disabled={level() >= MAX_LEVEL}
                onClick={() => gameActions.setNBackLevel(level() + 1)}
              >+</button>
            </div>
            <Segmented
              label="Level changes"
              hideLabel
              options={[{ value: 'automatic', label: 'Automatic' }, { value: 'fixed', label: 'Fixed' }]}
              value={profile().fixedLevel ? 'fixed' : 'automatic'}
              onChange={(value) => gameActions.setFixedLevel(value === 'fixed')}
            />
            <p class="hint">
              {profile().fixedLevel
                ? 'Stays at this level until you change it.'
                : 'Moves up or down with your results.'}
            </p>
          </div>
          <NBackGuide level={level()} />
        </section>

        <button class="primary-button start-button" onClick={() => gameActions.startNewSession()}>
          Start
          <small>{trials()} trials, about {minutes()} min</small>
        </button>

        <details class="how-to">
          <summary>How to play</summary>
          <p>
            Squares light up one at a time while a letter is spoken. Answer each time something is the
            same as it was {level()} {level() === 1 ? 'step' : 'steps'} earlier. More than one can match
            at once. If nothing matches, do nothing.
          </p>
          <ul class="key-list">
            <For each={modalities()}>
              {(modality) => (
                <li><kbd>{MODALITY_INFO[modality].key}</kbd>{MODALITY_INFO[modality].label} matches</li>
              )}
            </For>
            <li><kbd>Esc</kbd>Pause</li>
            <li><kbd>Enter</kbd>Start</li>
          </ul>
          <p>On a phone or tablet, tap the answer buttons instead.</p>
        </details>

        <Show when={installMethod()}>
          {(method) => (
            <button
              class="secondary-button install-button"
              onClick={() => (method() === 'prompt' ? promptInstall() : setOpenDialog('install'))}
            >
              <Icon name="download" />Install app
            </button>
          )}
        </Show>
      </main>

      <footer class="footer">
        Made by mentasuave01 · <a href="https://github.com/mentasuave01/brainworkshop" target="_blank" rel="noopener noreferrer">Source on GitHub</a>
      </footer>

      <Show when={openDialog() === 'settings'}>
        <Settings onClose={() => setOpenDialog(null)} />
      </Show>
      <Show when={openDialog() === 'profiles'}>
        <Dialog title="Profiles" narrow onClose={() => setOpenDialog(null)}>
          <ProfileManager />
        </Dialog>
      </Show>
      <Show when={openDialog() === 'install'}>
        <Dialog title="Install the app" narrow onClose={() => setOpenDialog(null)}>
          <ol class="install-steps">
            <li>Tap <strong>Share</strong> <Icon name="share" size={20} /> in your browser. It may be inside the ••• menu.</li>
            <li>Choose <strong>Add to Home Screen</strong>. You may need to scroll or tap <strong>View More</strong>.</li>
            <li>Tap <strong>Add</strong>.</li>
          </ol>
          <p class="hint">
            The installed app keeps its own profiles. Progress made in the browser stays in the browser.
          </p>
        </Dialog>
      </Show>
    </div>
  );
};

export default TitleScreen;
