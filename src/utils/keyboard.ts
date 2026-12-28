/**
 * True when Enter already means something for the focused element, such as
 * pressing a button. Radio buttons don't react to Enter, so they don't count.
 */
export function usesEnter(e: KeyboardEvent): boolean {
  const target = e.target;
  return (
    target instanceof Element &&
    !!target.closest('button, a, summary, select, textarea, dialog, input:not([type="radio"])')
  );
}

export const hasModifier = (e: KeyboardEvent): boolean => e.ctrlKey || e.metaKey || e.altKey;
