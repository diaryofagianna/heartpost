import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  getParticleAlpha,
  spawnMagicBurst,
  spawnMagicDustTrail,
  stepMagicDustParticle,
} from './magicWandLogic.ts';

function createDeterministicRand(seed = 0.25): () => number {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

describe('spawnMagicDustTrail', () => {
  test('ignores tiny sub-threshold movements and emits dust along larger strokes', () => {
    const rand = createDeterministicRand();
    assert.equal(spawnMagicDustTrail(100, 100, 100.5, 100.5, rand).length, 0);

    const particles = spawnMagicDustTrail(100, 100, 148, 124, rand);
    assert.ok(particles.length >= 2 && particles.length <= 8);

    for (const p of particles) {
      assert.ok(p.x >= 95 && p.x <= 155);
      assert.ok(p.y >= 95 && p.y <= 130);
      assert.ok(p.maxLife > 0);
      assert.ok(['orb', 'spark4', 'star5'].includes(p.kind));
    }
  });
});

describe('spawnMagicBurst', () => {
  test('creates requested burst count around the wand tip', () => {
    const burst = spawnMagicBurst(250, 180, 9, createDeterministicRand(0.7));
    assert.equal(burst.length, 9);
    for (const p of burst) {
      assert.ok(Math.hypot(p.x - 250, p.y - 180) < 10);
    }
  });
});

describe('stepMagicDustParticle and getParticleAlpha', () => {
  test('advances particle position, fades over time, and expires after maxLife', () => {
    const [particle] = spawnMagicBurst(100, 100, 1, createDeterministicRand(0.4));
    assert.ok(particle);

    const startAlpha = getParticleAlpha(particle);
    assert.ok(startAlpha > 0.4);

    const mid = stepMagicDustParticle(particle, particle.maxLife * 0.5);
    assert.ok(mid !== null);
    assert.ok(mid.life > particle.life);

    const nearEnd = stepMagicDustParticle(
      { ...particle, life: particle.maxLife * 0.92 },
      0.01
    );
    assert.ok(nearEnd !== null);
    assert.ok(getParticleAlpha(nearEnd) < startAlpha);

    const expired = stepMagicDustParticle(
      { ...particle, life: particle.maxLife - 0.01 },
      0.05
    );
    assert.equal(expired, null);
  });
});
