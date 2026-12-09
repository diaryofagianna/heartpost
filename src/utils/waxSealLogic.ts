import type { EnvelopeState } from '../types/christmas';

export type WaxSealPhase = 'idle' | 'breaking' | 'unsealed' | 'sealing';
export type WaxAction = 'none' | 'breaking' | 'sealing';

export type WaxParticleKind = 'chip' | 'dust' | 'sliver';

export interface WaxSealParticle {
  id: string;
  kind: WaxParticleKind;
  xPct: number;
  yPct: number;
  dxPct: number;
  dyPct: number;
  rotDeg: number;
  sizePct: number;
  delayMs: number;
  durationMs: number;
  color: string;
}

export const WAX_SEAL_ANCHOR = {
  leftPct: 49.38,
  topPct: 68.44,
  widthPct: 10.6,
} as const;

export const WAX_SEAL_TIMINGS = {
  crackWaitMs: 300,
  unsealSettleMs: 460,
  flapOpenMs: 520,
  zoomInMs: 880,
  zoomOutMs: 720,
  flapTuckMs: 40,
  flapCloseMs: 300,
  sealStampMs: 1120,
} as const;

export const WAX_SEAL_PARTICLES: readonly WaxSealParticle[] = [
  // Fine faceted wax chips drifting from the central fracture seam
  { id: 'chip-1', kind: 'chip', xPct: 48, yPct: 33, dxPct: -42, dyPct: -34, rotDeg: -42, sizePct: 4.1, delayMs: 55, durationMs: 620, color: '#7c9852' },
  { id: 'chip-2', kind: 'chip', xPct: 54, yPct: 42, dxPct: 48, dyPct: -26, rotDeg: 54, sizePct: 3.6, delayMs: 75, durationMs: 610, color: '#95b169' },
  { id: 'chip-3', kind: 'chip', xPct: 46, yPct: 58, dxPct: -46, dyPct: 24, rotDeg: -68, sizePct: 3.4, delayMs: 95, durationMs: 590, color: '#5f783a' },
  { id: 'chip-4', kind: 'chip', xPct: 53, yPct: 67, dxPct: 44, dyPct: 32, rotDeg: 46, sizePct: 3.8, delayMs: 80, durationMs: 620, color: '#86a25b' },
  { id: 'chip-5', kind: 'chip', xPct: 51, yPct: 21, dxPct: 26, dyPct: -48, rotDeg: 34, sizePct: 2.9, delayMs: 110, durationMs: 580, color: '#a2bc77' },
  { id: 'chip-6', kind: 'chip', xPct: 49, yPct: 81, dxPct: -28, dyPct: 42, rotDeg: -38, sizePct: 3.1, delayMs: 120, durationMs: 590, color: '#6b8544' },

  // Luminous parchment & honey-gold dust motes floating softly outward
  { id: 'dust-1', kind: 'dust', xPct: 51, yPct: 36, dxPct: -24, dyPct: -52, rotDeg: 0, sizePct: 2.2, delayMs: 40, durationMs: 660, color: '#fff6da' },
  { id: 'dust-2', kind: 'dust', xPct: 50, yPct: 48, dxPct: 36, dyPct: -44, rotDeg: 0, sizePct: 1.9, delayMs: 65, durationMs: 650, color: '#fad98c' },
  { id: 'dust-3', kind: 'dust', xPct: 47, yPct: 52, dxPct: -54, dyPct: -12, rotDeg: 0, sizePct: 1.7, delayMs: 90, durationMs: 620, color: '#f5dfb0' },
  { id: 'dust-4', kind: 'dust', xPct: 54, yPct: 54, dxPct: 56, dyPct: -6, rotDeg: 0, sizePct: 2.1, delayMs: 75, durationMs: 640, color: '#fff4d2' },
  { id: 'dust-5', kind: 'dust', xPct: 49, yPct: 64, dxPct: -34, dyPct: 38, rotDeg: 0, sizePct: 1.6, delayMs: 115, durationMs: 610, color: '#f7d586' },
  { id: 'dust-6', kind: 'dust', xPct: 52, yPct: 72, dxPct: 30, dyPct: 46, rotDeg: 0, sizePct: 1.8, delayMs: 105, durationMs: 620, color: '#fff7e0' },
  { id: 'dust-7', kind: 'dust', xPct: 52, yPct: 26, dxPct: -16, dyPct: -58, rotDeg: 0, sizePct: 1.5, delayMs: 135, durationMs: 600, color: '#fce8b6' },
  { id: 'dust-8', kind: 'dust', xPct: 48, yPct: 44, dxPct: 22, dyPct: -62, rotDeg: 0, sizePct: 1.4, delayMs: 150, durationMs: 590, color: '#fff8e6' },

  // Slender hairline wax slivers peeling cleanly from the branch cracks
  { id: 'sliver-1', kind: 'sliver', xPct: 44, yPct: 31, dxPct: -52, dyPct: -22, rotDeg: -58, sizePct: 4.8, delayMs: 65, durationMs: 600, color: '#849f59' },
  { id: 'sliver-2', kind: 'sliver', xPct: 57, yPct: 49, dxPct: 54, dyPct: -14, rotDeg: 62, sizePct: 4.5, delayMs: 85, durationMs: 590, color: '#9ab66f' },
  { id: 'sliver-3', kind: 'sliver', xPct: 43, yPct: 66, dxPct: -48, dyPct: 16, rotDeg: -48, sizePct: 4.2, delayMs: 105, durationMs: 580, color: '#75904c' },
  { id: 'sliver-4', kind: 'sliver', xPct: 54, yPct: 78, dxPct: 38, dyPct: 38, rotDeg: 52, sizePct: 4.0, delayMs: 125, durationMs: 570, color: '#eed8a4' },
];

/**
 * Derives the physical wax-seal phase from the envelope state, active wax action,
 * and flap open flag.
 */
export function getWaxSealPhase(
  state: EnvelopeState,
  isOpen: boolean,
  waxAction: WaxAction = 'none'
): WaxSealPhase {
  if (waxAction === 'breaking') return 'breaking';
  if (waxAction === 'sealing') return 'sealing';
  if (state === 'closed') return 'idle';
  if (state === 'opening') return isOpen ? 'unsealed' : 'breaking';
  if (state === 'closing') return isOpen ? 'unsealed' : 'sealing';
  return 'unsealed';
}

/**
 * Returns true while an interactive opening or closing transition is in progress.
 */
export function isEnvelopeTransitioning(state: EnvelopeState): boolean {
  return state === 'opening' || state === 'closing';
}
