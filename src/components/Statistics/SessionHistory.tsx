import { For, Show, createMemo, createSignal } from 'solid-js';
import type { Session } from '../../types';
import { dateFromKey, levelModeName, localDateKey } from '../../utils/history';
import { shortModeName } from '../../utils/modalities';

const PAGE_SIZE = 10;

const SessionHistory = (props: { sessions: Session[] }) => {
  const [limit, setLimit] = createSignal(PAGE_SIZE);

  // Newest first, grouped by day
  const days = createMemo(() => {
    const groups = new Map<string, Session[]>();
    for (const session of props.sessions.slice(-limit()).reverse()) {
      const key = localDateKey(session.startTime);
      groups.set(key, [...(groups.get(key) ?? []), session]);
    }
    return [...groups];
  });

  const formatDay = (key: string) =>
    dateFromKey(key).toLocaleDateString(undefined, {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
  const formatTime = (timestamp: number) =>
    new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <For each={days()}>
        {([date, sessions]) => (
          <div class="history-day">
            <h3>{formatDay(date)}</h3>
            <ul>
              <For each={sessions}>
                {(session) => (
                  <li>
                    <span class="history-time">{formatTime(session.startTime)}</span>
                    <span class="history-mode">
                      {shortModeName(session.gameMode)} {session.nBackLevel}-back
                      <small>{levelModeName(session)}, {session.config?.jaeggiMode ? 'Jaeggi' : 'Standard'}</small>
                    </span>
                    <strong>{Math.round(session.totalScore)}%</strong>
                  </li>
                )}
              </For>
            </ul>
          </div>
        )}
      </For>
      <Show when={props.sessions.length > limit()}>
        <button class="secondary-button" onClick={() => setLimit(limit() + 50)}>Show more</button>
      </Show>
    </>
  );
};

export default SessionHistory;
