import { createSignal } from 'solid-js';

/** Chrome, Edge and Samsung Internet offer installation through this event */
interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const [installPrompt, setInstallPrompt] = createSignal<InstallPromptEvent | null>(null);

const isInstalled =
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;

// iPads present themselves as Macs, but Macs have no touch screen
const isAppleMobile =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  setInstallPrompt(event as InstallPromptEvent);
});
window.addEventListener('appinstalled', () => setInstallPrompt(null));

/** How this browser can install the app, or null if it can't or already did */
export const installMethod = (): 'prompt' | 'instructions' | null => {
  if (isInstalled) return null;
  if (installPrompt()) return 'prompt';
  // Apple has no install event: people add the app from the Share menu
  return isAppleMobile ? 'instructions' : null;
};

export async function promptInstall(): Promise<void> {
  const event = installPrompt();
  // The browser allows each event to be used once
  setInstallPrompt(null);
  await event?.prompt();
}

/** Offline support. Left out in development, where it would serve stale files. */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch((error) => console.warn('Offline support is unavailable:', error));
  });
}
