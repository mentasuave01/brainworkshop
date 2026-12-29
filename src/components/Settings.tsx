import { Show } from 'solid-js';
import { gameStore, gameActions } from '../stores/gameStore';
import { CONFIG_LIMITS } from '../utils/config';
import { sessionLength } from '../utils/gameEngine';
import type { GameConfig, SoundSet, Theme } from '../types';
import { NumberField, Segmented, SwitchField } from './Controls';
import Dialog from './Dialog';
import './Settings.css';

const Settings = (props: { onClose: () => void }) => {
  const config = () => gameActions.getActiveProfile()!.config;
  const level = () => gameActions.getActiveProfile()!.currentNBackLevel;
  const update = (changes: Partial<GameConfig>) =>
    gameActions.updateProfileConfig(gameStore.activeProfileId!, changes);
  const limits = CONFIG_LIMITS;

  return (
    <Dialog title="Settings" onClose={props.onClose}>
      <Show when={gameStore.isPlaying}>
        <p class="hint">Session, scoring and timing changes apply from your next session.</p>
      </Show>

      <div class="settings-group">
        <Segmented<Theme>
          label="Appearance"
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
          value={config().theme}
          onChange={(theme) => update({ theme })}
        />
        <Segmented<SoundSet>
          label="Spoken sounds"
          options={[
            { value: 'letters', label: 'Letters' },
            { value: 'numbers', label: 'Numbers' },
            { value: 'nato', label: 'NATO words' },
          ]}
          value={config().soundSets[0]}
          onChange={(soundSet) => update({ soundSets: [soundSet] })}
        />
        <Segmented
          label="Scoring"
          options={[{ value: 'jaeggi', label: 'Jaeggi' }, { value: 'standard', label: 'Standard' }]}
          value={config().jaeggiMode ? 'jaeggi' : 'standard'}
          onChange={(scoring) => update({ jaeggiMode: scoring === 'jaeggi' })}
        />
        <p class="hint">
          {config().jaeggiMode
            ? '4 matches of each type per session. Your weakest type decides the score, and leaving non-matches alone counts too.'
            : 'A varying number of matches. The score is the share you found, reduced by false alarms.'}
        </p>
      </div>

      <div class="settings-group">
        <NumberField
          label="Base trials per session"
          hint={`Level ${level()} adds ${sessionLength(level(), config()) - config().trialsPerSession}. Higher levels add more.`}
          value={config().trialsPerSession}
          {...limits.trialsPerSession}
          onChange={(trialsPerSession) => update({ trialsPerSession })}
        />
        <SwitchField
          label="Show sounds as text"
          hint="Displays each letter or word in the middle of the board"
          checked={config().auditoryImpairment}
          onChange={(auditoryImpairment) => update({ auditoryImpairment })}
        />
        <SwitchField
          label="Highlight my answers"
          checked={!config().disableVisualInputConfirmation}
          onChange={(highlight) => update({ disableVisualInputConfirmation: !highlight })}
        />
        <SwitchField
          label="Music on the results screen"
          checked={config().useMusic}
          onChange={(useMusic) => update({ useMusic })}
        />
        <Show when={config().useMusic}>
          <label class="field">
            <span class="field-text">Music volume</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={config().musicVolume}
              onChange={(e) => update({ musicVolume: e.currentTarget.valueAsNumber })}
            />
          </label>
        </Show>
      </div>

      <details class="settings-group">
        <summary>Advanced</summary>
        <NumberField
          label="Time per trial"
          unit="sec"
          step={0.5}
          value={config().timePerTrial / 1000}
          min={limits.timePerTrial.min / 1000}
          max={limits.timePerTrial.max / 1000}
          onChange={(seconds) => update({ timePerTrial: seconds * 1000 })}
        />
        <NumberField
          label="Time a square stays lit"
          unit="ms"
          step={50}
          value={config().stimulusDuration}
          {...limits.stimulusDuration}
          onChange={(stimulusDuration) => update({ stimulusDuration })}
        />
        <NumberField
          label="Score to level up"
          unit="%"
          value={config().increaseThreshold}
          {...limits.increaseThreshold}
          onChange={(increaseThreshold) => update({ increaseThreshold })}
        />
        <NumberField
          label="Weak session below"
          unit="%"
          value={config().maintainThreshold}
          {...limits.maintainThreshold}
          onChange={(maintainThreshold) => update({ maintainThreshold })}
        />
        <NumberField
          label="Weak sessions before level down"
          value={config().decreaseStrikes}
          {...limits.decreaseStrikes}
          onChange={(decreaseStrikes) => update({ decreaseStrikes })}
        />
        <SwitchField
          label="Variable N-back"
          hint="Changes how far back to compare on every trial, and shows it on the board"
          checked={config().variableNBack}
          onChange={(variableNBack) => update({ variableNBack })}
        />
      </details>
    </Dialog>
  );
};

export default Settings;
