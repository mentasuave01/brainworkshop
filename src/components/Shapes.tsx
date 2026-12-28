import { Match, Switch } from 'solid-js';

/** The colored shape shown in Quad mode */
export const Shape = (props: { shape: string; color: string }) => (
  <svg class="stimulus-shape" viewBox="0 0 100 100" style={{ fill: props.color }} aria-hidden="true">
    <Switch fallback={<circle cx="50" cy="50" r="44" />}>
      <Match when={props.shape === 'triangle'}>
        <polygon points="50,6 96,92 4,92" />
      </Match>
      <Match when={props.shape === 'square'}>
        <rect x="9" y="9" width="82" height="82" />
      </Match>
      <Match when={props.shape === 'diamond'}>
        <polygon points="50,2 98,50 50,98 2,50" />
      </Match>
    </Switch>
  </svg>
);
