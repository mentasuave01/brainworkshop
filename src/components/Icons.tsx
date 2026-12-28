import type { JSX } from 'solid-js';
import type { ModalityType } from '../types';

const PATHS: Record<string, () => JSX.Element> = {
  position: () => (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <rect x="13" y="6" width="5" height="5" rx="1" fill="currentColor" />
    </>
  ),
  sound: () => (
    <>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
      <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6" />
    </>
  ),
  color: () => <path d="M12 3.2s6.3 6.6 6.3 11.2a6.3 6.3 0 0 1-12.6 0C5.7 9.8 12 3.2 12 3.2zM12 17.5a3.2 3.2 0 0 0 3.2-3.2" />,
  shape: () => (
    <>
      <path d="M8.5 3.5 13.5 12h-10z" />
      <circle cx="16" cy="16" r="4.7" />
    </>
  ),
  visual: () => (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  settings: () => (
    <>
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle cx="16" cy="7" r="2.6" />
      <circle cx="8" cy="17" r="2.6" />
    </>
  ),
  statistics: () => <path d="M4 20V11M12 20V4M20 20v-6" />,
  profile: () => (
    <>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5" />
    </>
  ),
  pause: () => <path d="M8.5 5v14M15.5 5v14" />,
  close: () => <path d="m6 6 12 12M18 6 6 18" />,
  back: () => <path d="M19 12H5M11 6l-6 6 6 6" />,
  trash: () => <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5" />,
  download: () => <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
  share: () => <path d="M12 15V3.5M8 7l4-3.5L16 7M8 10.5H5.5V20.5h13V10.5H16" />,
  check: () => <path d="m5 12.5 4.5 4.5L19 7.5" />,
};

export type IconName =
  | ModalityType
  | 'settings' | 'statistics' | 'profile' | 'pause' | 'close' | 'back' | 'trash' | 'download' | 'share' | 'check';

export const Icon = (props: { name: IconName; size?: number }) => (
  <svg
    class="icon"
    viewBox="0 0 24 24"
    width={props.size ?? 22}
    height={props.size ?? 22}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    {PATHS[props.name]()}
  </svg>
);
