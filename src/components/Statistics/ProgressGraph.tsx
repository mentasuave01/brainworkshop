import { For, Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
import { dateFromKey, type DaySummary } from '../../utils/history';

const HEIGHT = 240;
const MARGIN = { top: 24, right: 28, bottom: 32, left: 28 };

const formatDate = (key: string) =>
  dateFromKey(key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const formatLevel = (level: number) => String(Math.round(level * 10) / 10);

const ProgressGraph = (props: { days: DaySummary[] }) => {
  let container!: HTMLDivElement;
  const [width, setWidth] = createSignal(600);
  const [selected, setSelected] = createSignal<number | null>(null);

  onMount(() => {
    const observer = new ResizeObserver(() => setWidth(container.clientWidth));
    observer.observe(container);
    onCleanup(() => observer.disconnect());
  });

  const right = () => width() - MARGIN.right;
  const bottom = HEIGHT - MARGIN.bottom;
  const maxLevel = () => Math.max(3, Math.ceil(Math.max(...props.days.map((d) => d.averageNBack))));
  const y = (level: number) => bottom - (level / maxLevel()) * (bottom - MARGIN.top);

  // Real distance in time, so breaks between training days stay visible
  const points = createMemo(() => {
    const times = props.days.map((d) => dateFromKey(d.date).getTime());
    const first = times[0];
    const span = times[times.length - 1] - first;
    return props.days.map((day, i) => ({
      ...day,
      x: span === 0
        ? (MARGIN.left + right()) / 2
        : MARGIN.left + ((times[i] - first) / span) * (right() - MARGIN.left),
      y: y(day.averageNBack),
    }));
  });
  const last = () => points()[points().length - 1];
  const active = () => {
    const index = selected();
    return index === null ? undefined : points()[index];
  };

  const selectNearest = (e: PointerEvent) => {
    const x = e.clientX - container.getBoundingClientRect().left;
    let nearest = 0;
    points().forEach((point, i) => {
      if (Math.abs(point.x - x) < Math.abs(points()[nearest].x - x)) nearest = i;
    });
    setSelected(nearest);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const current = selected() ?? points().length - 1;
    setSelected(Math.max(0, Math.min(points().length - 1, current + step)));
  };

  return (
    <>
      <div
        ref={container}
        class="graph"
        role="group"
        tabindex="0"
        aria-label="Average level per day. Use the left and right arrow keys to read each day."
        onPointerMove={selectNearest}
        onPointerDown={selectNearest}
        onPointerLeave={() => setSelected(null)}
        onFocus={() => setSelected((index) => index ?? points().length - 1)}
        onBlur={() => setSelected(null)}
        onKeyDown={handleKeyDown}
      >
        <svg width={width()} height={HEIGHT} aria-hidden="true">
          <For each={Array.from({ length: maxLevel() + 1 }, (_, level) => level)}>
            {(level) => (
              <>
                <line class="grid" x1={MARGIN.left} x2={right()} y1={y(level)} y2={y(level)} />
                <text x={MARGIN.left - 10} y={y(level)} dy="0.35em" text-anchor="end">{level}</text>
              </>
            )}
          </For>
          <Show when={active()}>
            {(point) => <line class="crosshair" x1={point().x} x2={point().x} y1={MARGIN.top} y2={bottom} />}
          </Show>
          <polyline class="series" points={points().map((p) => `${p.x},${p.y}`).join(' ')} />
          <circle class="dot" cx={last().x} cy={last().y} r="5" />
          <Show when={active()}>
            {(point) => <circle class="dot" cx={point().x} cy={point().y} r="6" />}
          </Show>
          <Show when={!active()}>
            <text class="end-label" x={last().x} y={last().y - 13} text-anchor="middle">
              {formatLevel(last().averageNBack)}
            </text>
          </Show>
          <Show when={points().length > 1} fallback={
            <text x={last().x} y={HEIGHT - 8} text-anchor="middle">{formatDate(last().date)}</text>
          }>
            <text x={MARGIN.left} y={HEIGHT - 8}>{formatDate(points()[0].date)}</text>
            <text x={right()} y={HEIGHT - 8} text-anchor="end">{formatDate(last().date)}</text>
          </Show>
        </svg>
        <Show when={active()}>
          {(point) => (
            <div
              class="graph-tooltip"
              role="status"
              style={{ left: `${Math.max(70, Math.min(width() - 70, point().x))}px` }}
            >
              <strong>{formatLevel(point().averageNBack)}-back</strong>
              <span>
                {formatDate(point().date)}, {point().sessions} {point().sessions === 1 ? 'session' : 'sessions'}
              </span>
            </div>
          )}
        </Show>
      </div>

      <details class="graph-table">
        <summary>Show as table</summary>
        <table>
          <thead><tr><th>Day</th><th>Sessions</th><th>Average level</th></tr></thead>
          <tbody>
            <For each={[...props.days].reverse()}>
              {(day) => (
                <tr>
                  <th scope="row">{dateFromKey(day.date).toLocaleDateString()}</th>
                  <td>{day.sessions}</td>
                  <td>{formatLevel(day.averageNBack)}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </details>
    </>
  );
};

export default ProgressGraph;
