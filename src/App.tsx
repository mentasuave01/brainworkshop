import { Match, Show, Switch, createEffect, createSignal } from 'solid-js';
import { gameActions, gameStore } from './stores/gameStore';
import TitleScreen from './components/TitleScreen';
import GameBoard from './components/GameBoard';
import ResultScreen from './components/ResultScreen';
import StatisticsScreen from './components/StatisticsScreen';
import './App.css';

const App = () => {
  gameActions.loadFromLocalStorage();
  const [showStatistics, setShowStatistics] = createSignal(false);

  createEffect(() => {
    const theme = gameActions.getActiveProfile()?.config.theme ?? 'system';
    if (theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  });

  return (
    <>
      <Show when={gameStore.saveFailed && !gameStore.isPlaying}>
        <p class="save-warning" role="alert">
          Your browser's storage is full or blocked, so new progress is not being saved.
          Export your statistics to keep a copy.
        </p>
      </Show>
      <Switch fallback={<TitleScreen onShowStatistics={() => setShowStatistics(true)} />}>
        <Match when={gameStore.isPlaying}>
          <GameBoard />
        </Match>
        <Match when={gameStore.showingResult}>
          <ResultScreen />
        </Match>
        <Match when={showStatistics()}>
          <StatisticsScreen onBack={() => setShowStatistics(false)} />
        </Match>
      </Switch>
    </>
  );
};

export default App;
