import { For, Show, createMemo, onCleanup, onMount } from 'solid-js';
import { gameActions } from '../stores/gameStore';
import {
  allSessions,
  dailyLevels,
  localDateKey,
  modalityAverages,
  sessionsToTsv,
} from '../utils/history';
import { MODALITY_INFO } from '../utils/modalities';
import { Icon } from './Icons';
import ProgressGraph from './Statistics/ProgressGraph';
import SessionHistory from './Statistics/SessionHistory';
import SummaryCards from './Statistics/SummaryCards';
import './StatisticsScreen.css';

const StatisticsScreen = (props: { onBack: () => void }) => {
  let heading!: HTMLHeadingElement;
  const profile = () => gameActions.getActiveProfile();
  const sessions = createMemo(() => allSessions(profile()));
  const averages = createMemo(() => modalityAverages(sessions()));

  const handleKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && props.onBack();
  onMount(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.scrollTo(0, 0);
    heading.focus();
  });
  onCleanup(() => window.removeEventListener('keydown', handleKeyDown));

  const exportSessions = () => {
    const blob = new Blob([sessionsToTsv(sessions())], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `brainworkshop_sessions_${localDateKey(Date.now())}.tsv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main class="page statistics">
      <header class="statistics-header">
        <button class="icon-button" aria-label="Back" onClick={props.onBack}><Icon name="back" /></button>
        <h1 ref={heading} tabindex="-1">Statistics</h1>
        <Show when={sessions().length > 0}>
          <button class="quiet-button" onClick={exportSessions}>
            <Icon name="download" />Export<span class="visually-hidden"> all sessions for a spreadsheet</span>
          </button>
        </Show>
      </header>

      <Show when={sessions().length > 0} fallback={
        <div class="no-sessions">
          <h2>No sessions yet</h2>
          <p class="hint">Finish a session and your progress will show up here.</p>
          <button class="primary-button" onClick={props.onBack}>Go to training</button>
        </div>
      }>
        <SummaryCards sessions={sessions()} level={profile()!.currentNBackLevel} />

        <section>
          <h2>Average level per day</h2>
          <ProgressGraph days={dailyLevels(sessions())} />
        </section>

        <section>
          <h2>Average score by type</h2>
          <ul class="type-scores">
            <For each={averages()}>
              {({ modality, average }) => (
                <li>
                  <span class="row-label"><Icon name={modality} />{MODALITY_INFO[modality].label}</span>
                  <span class="bar"><span style={{ width: `${average}%` }} /></span>
                  <span class="bar-value">{Math.round(average)}%</span>
                </li>
              )}
            </For>
          </ul>
        </section>

        <section>
          <h2>Sessions</h2>
          <SessionHistory sessions={sessions()} />
        </section>
      </Show>
    </main>
  );
};

export default StatisticsScreen;
