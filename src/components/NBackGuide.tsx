import { For } from 'solid-js';
import './NBackGuide.css';

// The square lit in each step between the first and the last
const STEPS_BETWEEN = [6, 1, 5, 0, 7, 3, 1, 6];
const MATCH = 2;

/** Shows what "n back" means: the first and last boards light the same square */
const NBackGuide = (props: { level: number }) => {
  const boards = () => [MATCH, ...STEPS_BETWEEN.slice(0, props.level - 1), MATCH];
  const steps = () => (props.level === 1 ? '1 step' : `${props.level} steps`);

  return (
    <figure class="guide">
      <div class="guide-strip" style={{ '--boards': props.level + 1 }} aria-hidden="true">
        <div class="guide-bridge" />
        <For each={boards()}>
          {(lit, i) => (
            <div class="guide-step" classList={{ match: i() === 0 || i() === props.level }}>
              <div class="guide-board">
                <For each={[0, 1, 2, 3, null, 4, 5, 6, 7]}>
                  {(cell) => <i classList={{ lit: cell === lit, hole: cell === null }} />}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>
      <figcaption>
        Same square as <strong>{steps()} ago</strong>? That's a position match.
      </figcaption>
    </figure>
  );
};

export default NBackGuide;
