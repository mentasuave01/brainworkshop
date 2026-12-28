/**
 * Audio system for Brain Workshop
 * Uses Web Speech API for text-to-speech
 * Follows MDN patterns: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis
 */

// Not every browser can speak; the recorded sounds are used in that case
const synthesis: SpeechSynthesis | undefined = window.speechSynthesis;
let enabled = true;
let audioContext: AudioContext | null = null;
let voices: SpeechSynthesisVoice[] = [];
let speechUnlocked = false;
let recording: HTMLAudioElement | null = null;

const loadVoices = () => {
  voices = synthesis?.getVoices() ?? [];
};

// Initialize voices
loadVoices();
if (synthesis && synthesis.onvoiceschanged !== undefined) {
  synthesis.onvoiceschanged = loadVoices;
}

const initAudioContext = () => {
  try {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  } catch (e) {
    console.warn('AudioContext not supported:', e);
  }
};

/**
 * Initializes or resumes the AudioContext.
 * Should be called on user interaction.
 */
const resume = async (): Promise<void> => {
  if (!enabled) return;

  // iPhones only allow timed speech after something was spoken during a tap
  if (synthesis && !speechUnlocked) {
    const silence = new SpeechSynthesisUtterance(' ');
    silence.volume = 0;
    synthesis.speak(silence);
    speechUnlocked = true;
  }

  if (!audioContext) {
    initAudioContext();
  }

  if (audioContext && audioContext.state === 'suspended') {
    try {
      await audioContext.resume();
    } catch (e) {
      console.warn('Failed to resume AudioContext:', e);
    }
  }
};

/**
 * Plays a beep sound (for feedback)
 */
const playBeep = (frequency: number = 440, duration: number = 100): void => {
  if (!enabled) return;

  if (!audioContext) {
    initAudioContext();
  }

  if (!audioContext) return;

  try {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    const currentTime = audioContext.currentTime;
    gainNode.gain.setValueAtTime(0.3, currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      currentTime + duration / 1000
    );

    oscillator.start(currentTime);
    oscillator.stop(currentTime + duration / 1000);
  } catch (e) {
    console.warn('Error playing beep:', e);
  }
};

/**
 * Maps text to a sound file path for fallback
 */
const getFallbackSoundPath = (text: string): string | null => {
  const lowerText = text.toLowerCase();

  // Numbers
  if (!isNaN(Number(text))) {
    // Check if we have the number file (0-13 based on file list)
    const num = Number(text);
    if (num >= 0 && num <= 13) {
      return `/sounds/numbers/${num}.wav`;
    }
    return null;
  }

  // Operations
  if (['+', 'plus', 'add'].includes(lowerText)) return '/sounds/operations/add.wav';
  if (['-', 'minus', 'subtract'].includes(lowerText)) return '/sounds/operations/subtract.wav';
  if (['*', 'x', 'times', 'multiply'].includes(lowerText)) return '/sounds/operations/multiply.wav';
  if (['/', 'divide'].includes(lowerText)) return '/sounds/operations/divide.wav';

  // Single letters
  if (text.length === 1 && /^[a-z]$/i.test(text)) {
    // Known files in letters directory
    const lettersWithFiles = ['c', 'h', 'k', 'l', 'q', 'r', 's', 't'];
    if (lettersWithFiles.includes(lowerText)) {
      return `/sounds/letters/${lowerText}.wav`;
    }
    // Fallback to nato for others
    return `/sounds/nato/${lowerText}.wav`;
  }

  // NATO words (assume they start with the letter they represent)
  // e.g. "Alpha" -> "a.wav"
  const natoWords = [
    'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel',
    'india', 'juliett', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa',
    'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'whiskey',
    'x-ray', 'yankee', 'zulu'
  ];

  if (natoWords.includes(lowerText)) {
    return `/sounds/nato/${lowerText.charAt(0)}.wav`;
  }

  return null;
};

/**
 * Plays the recorded version of a sound, or a beep if there is none
 */
const playRecording = (text: string): void => {
  const soundPath = getFallbackSoundPath(text);
  if (!soundPath) {
    playBeep(440, 200);
    return;
  }
  recording = new Audio(soundPath);
  recording.play().catch(e => console.warn('Fallback audio playback failed:', e));
};

/**
 * Downloads the recordings a session needs, if this browser cannot speak
 */
const preload = (texts: string[]): void => {
  if (voices.length > 0) return;
  for (const text of new Set(texts)) {
    const soundPath = getFallbackSoundPath(text);
    if (soundPath) fetch(soundPath).catch(() => { /* loaded again when played */ });
  }
};

/**
 * Speaks the given text using standard SpeechSynthesis pattern
 */
const speak = (text: string): void => {
  if (!enabled) return;

  // Always cancel before speaking to prevent queue buildup
  cancel();

  // Voices can load late
  if (voices.length === 0) loadVoices();

  if (!synthesis || voices.length === 0) {
    playRecording(text);
    return;
  }

  // Many voices, Apple's above all, read a single uppercase letter as "capital A"
  const utterance = new SpeechSynthesisUtterance(text.length === 1 ? text.toLowerCase() : text);
  utterance.lang = 'en-US';
  utterance.voice =
    voices.find(v => v.lang === 'en-US') ??
    voices.find(v => v.lang.startsWith('en')) ??
    voices.find(v => v.lang === navigator.language) ??
    voices[0];

  utterance.onerror = (event) => {
    // Being cut off by the next sound or by a pause is not a failure
    if (event.error === 'interrupted' || event.error === 'canceled') return;
    console.warn('[Audio] Speech synthesis error:', event.error);
    playRecording(text);
  };

  synthesis.speak(utterance);
};

const speakLetter = (letter: string) => speak(letter);
const speakNumber = (number: string) => speak(number);
const speakNATO = (word: string) => speak(word);
const speakOperation = (operation: string) => speak(operation);

const playSuccess = () => playBeep(800, 150);
const playError = () => playBeep(200, 150);

const cancel = () => {
  synthesis?.cancel();
  recording?.pause();
  recording = null;
};

const setEnabled = (newEnabled: boolean) => {
  enabled = newEnabled;
  if (!enabled) {
    cancel();
    if (audioContext) {
      audioContext.suspend();
    }
  } else {
    resume();
  }
};

const playApplause = () => {
  if (!enabled) return;
  const audio = new Audio('/sounds/misc/applause.wav');
  audio.volume = 0.5;
  audio.play().catch(e => console.warn('Applause playback failed:', e));
};

export const audioSystem = {
  resume,
  speak,
  speakLetter,
  speakNumber,
  speakNATO,
  speakOperation,
  playBeep,
  playSuccess,
  playError,
  playApplause,
  cancel,
  setEnabled,
  preload
};

