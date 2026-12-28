import type { GameMode, ModalityType } from '../types';
import { GAME_MODE_CONFIGS } from '../types';

/** Name and answer key of each thing the player can match */
export const MODALITY_INFO: Record<ModalityType, { label: string; key: string }> = {
  position: { label: 'Position', key: 'A' },
  sound: { label: 'Sound', key: 'L' },
  color: { label: 'Color', key: 'F' },
  shape: { label: 'Shape', key: 'J' },
  visual: { label: 'Visual', key: 'S' },
};

/** "Dual N-Back" -> "Dual" */
export const shortModeName = (mode: GameMode): string =>
  (GAME_MODE_CONFIGS[mode]?.name ?? mode).replace(' N-Back', '');
