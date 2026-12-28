import { Show, createSignal } from 'solid-js';
import { gameActions } from '../stores/gameStore';
import Dialog from './Dialog';
import Settings from './Settings';

const PauseModal = () => {
  const [showSettings, setShowSettings] = createSignal(false);

  return (
    <Dialog title="Paused" narrow hideClose onClose={() => gameActions.resumeSession()}>
      <div class="button-stack">
        <button class="primary-button" autofocus onClick={() => gameActions.resumeSession()}>Resume</button>
        <button class="secondary-button" onClick={() => setShowSettings(true)}>Settings</button>
        <button class="secondary-button" onClick={() => gameActions.returnToTitleScreen()}>
          Quit without saving
        </button>
      </div>
      <Show when={showSettings()}>
        <Settings onClose={() => setShowSettings(false)} />
      </Show>
    </Dialog>
  );
};

export default PauseModal;
