import type { EnvelopeState } from '../types/christmas';

export type WaxSealPhase = 'idle' | 'breaking' | 'unsealed' | 'sealing';
export type WaxAction = 'none' | 'breaking' | 'sealing';

export const WAX_SEAL_ANCHOR = {
  leftPct: 49.38,
  topPct: 68.44,
  widthPct: 10.6,
} as const;

export const WAX_SEAL_TIMINGS = {
  crackWaitMs: 280,
  unsealSettleMs: 320,
  flapOpenMs: 540,
  zoomInMs: 760,
  zoomOutMs: 680,
  flapTuckMs: 40,
  flapCloseMs: 300,
  sealStampMs: 1120,
} as const;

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
