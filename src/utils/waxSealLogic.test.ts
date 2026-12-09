import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getWaxSealPhase,
  isEnvelopeTransitioning,
  WAX_SEAL_ANCHOR,
  WAX_SEAL_PARTICLES,
  WAX_SEAL_TIMINGS,
} from './waxSealLogic.ts';

describe('getWaxSealPhase', () => {
  it('maps closed, opening, reading, and closing states to physical wax phases', () => {
    assert.equal(getWaxSealPhase('closed', false), 'idle');
    assert.equal(getWaxSealPhase('opening', false), 'breaking');
    assert.equal(getWaxSealPhase('opening', true, 'breaking'), 'breaking');
    assert.equal(getWaxSealPhase('opening', true, 'none'), 'unsealed');
    assert.equal(getWaxSealPhase('reading', true), 'unsealed');
    assert.equal(getWaxSealPhase('closing', true), 'unsealed');
    assert.equal(getWaxSealPhase('closing', false, 'sealing'), 'sealing');
    assert.equal(getWaxSealPhase('closing', false), 'sealing');
  });
});

describe('isEnvelopeTransitioning', () => {
  it('flags only active opening and closing transitions', () => {
    assert.equal(isEnvelopeTransitioning('closed'), false);
    assert.equal(isEnvelopeTransitioning('opening'), true);
    assert.equal(isEnvelopeTransitioning('reading'), false);
    assert.equal(isEnvelopeTransitioning('closing'), true);
  });
});

describe('WAX_SEAL_ANCHOR and WAX_SEAL_TIMINGS', () => {
  it('defines normalized anchor coordinates and positive animation timings', () => {
    assert.ok(WAX_SEAL_ANCHOR.leftPct > 40 && WAX_SEAL_ANCHOR.leftPct < 60);
    assert.ok(WAX_SEAL_ANCHOR.topPct > 55 && WAX_SEAL_ANCHOR.topPct < 80);
    assert.ok(WAX_SEAL_ANCHOR.widthPct > 5 && WAX_SEAL_ANCHOR.widthPct < 20);
    for (const ms of Object.values(WAX_SEAL_TIMINGS)) {
      assert.ok(ms > 0);
    }
  });
});

describe('WAX_SEAL_PARTICLES', () => {
  it('defines delicate chips, dust motes, and slivers that finish fading before breaking settles', () => {
    const breakWindowMs =
      WAX_SEAL_TIMINGS.crackWaitMs + WAX_SEAL_TIMINGS.unsealSettleMs;
    const kinds = new Set(WAX_SEAL_PARTICLES.map((p) => p.kind));
    assert.ok(kinds.has('chip') && kinds.has('dust') && kinds.has('sliver'));
    for (const particle of WAX_SEAL_PARTICLES) {
      assert.ok(particle.sizePct > 0 && particle.sizePct <= 5.5);
      assert.ok(particle.delayMs + particle.durationMs <= breakWindowMs);
    }
  });
});
