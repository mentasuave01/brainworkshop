import { For, Show, createUniqueId } from 'solid-js';

interface SegmentedProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  hideLabel?: boolean;
}

/** A small set of choices shown side by side */
export function Segmented<T extends string>(props: SegmentedProps<T>) {
  const name = createUniqueId();
  return (
    <fieldset class="field segmented-field">
      <legend classList={{ 'visually-hidden': props.hideLabel }}>{props.label}</legend>
      <div class="segmented">
        <For each={props.options}>
          {(option) => (
            <label>
              <input
                type="radio"
                name={name}
                checked={props.value === option.value}
                onChange={() => props.onChange(option.value)}
              />
              <span>{option.label}</span>
            </label>
          )}
        </For>
      </div>
    </fieldset>
  );
}

interface SwitchFieldProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const SwitchField = (props: SwitchFieldProps) => (
  <label class="field">
    <span class="field-text">
      {props.label}
      <Show when={props.hint}><small>{props.hint}</small></Show>
    </span>
    <input
      type="checkbox"
      role="switch"
      class="switch"
      checked={props.checked}
      onChange={(e) => props.onChange(e.currentTarget.checked)}
    />
  </label>
);

interface NumberFieldProps {
  label: string;
  hint?: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}

export const NumberField = (props: NumberFieldProps) => (
  <label class="field">
    <span class="field-text">
      {props.label}
      <Show when={props.hint}><small>{props.hint}</small></Show>
    </span>
    <span class="number-input">
      <input
        type="number"
        inputmode="decimal"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(e) => {
          const { valueAsNumber } = e.currentTarget;
          if (Number.isFinite(valueAsNumber)) props.onChange(valueAsNumber);
          // Show what was really stored: empty and out-of-range input is corrected
          e.currentTarget.value = String(props.value);
        }}
      />
      <Show when={props.unit}><span class="unit">{props.unit}</span></Show>
    </span>
  </label>
);
