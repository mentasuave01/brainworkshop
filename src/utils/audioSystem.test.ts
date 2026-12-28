import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { LETTERS, NATO, NUMBERS } from '../types';

const spoken: string[] = [];
const original = {
  window: (globalThis as any).window,
  utterance: (globalThis as any).SpeechSynthesisUtterance,
};
let audioSystem: typeof import('./audioSystem').audioSystem;

beforeAll(async () => {
  (globalThis as any).window = {
    speechSynthesis: {
      getVoices: () => [{ lang: 'en-US' }],
      speak: (utterance: { text: string }) => spoken.push(utterance.text),
      cancel: () => {},
    },
  };
  (globalThis as any).SpeechSynthesisUtterance = class {
    constructor(public text: string) {}
  };
  ({ audioSystem } = await import('./audioSystem'));
});

afterAll(() => {
  (globalThis as any).window = original.window;
  (globalThis as any).SpeechSynthesisUtterance = original.utterance;
});

beforeEach(() => {
  spoken.length = 0;
});

test('letters are spoken in lowercase, so voices do not say "capital"', () => {
  LETTERS.forEach(audioSystem.speak);
  expect(spoken).toEqual(['c', 'h', 'k', 'l', 'q', 'r', 's', 't']);
});

test('numbers and NATO words are spoken as they are', () => {
  const texts = [...NUMBERS, ...NATO];
  texts.forEach(audioSystem.speak);
  expect(spoken).toEqual(texts);
});
