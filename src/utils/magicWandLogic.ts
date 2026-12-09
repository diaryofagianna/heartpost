export type DustParticleKind = 'orb' | 'spark4' | 'star5';

export interface MagicDustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vr: number;
  life: number;
  maxLife: number;
  kind: DustParticleKind;
  color: string;
  glowColor: string;
  twinklePhase: number;
  twinkleSpeed: number;
}

export const MAX_MAGIC_DUST_PARTICLES = 150;

const DUST_PALETTE: ReadonlyArray<{ color: string; glowColor: string }> = [
  { color: '#FFF7D1', glowColor: 'rgba(250, 210, 130, 0.85)' },
  { color: '#FAD282', glowColor: 'rgba(244, 184, 68, 0.8)' },
  { color: '#FFE49E', glowColor: 'rgba(246, 178, 92, 0.78)' },
  { color: '#FFD1CE', glowColor: 'rgba(241, 95, 87, 0.62)' },
  { color: '#FFFDF5', glowColor: 'rgba(250, 210, 130, 0.76)' },
];

function pickKind(roll: number): DustParticleKind {
  if (roll < 0.44) return 'orb';
  if (roll < 0.78) return 'spark4';
  return 'star5';
}

function createSingleDustParticle(
  x: number,
  y: number,
  driftVx: number,
  driftVy: number,
  rand: () => number,
  burst = false
): MagicDustParticle {
  const palette =
    DUST_PALETTE[Math.floor(rand() * DUST_PALETTE.length)] ?? DUST_PALETTE[0];
  const kind = pickKind(rand());
  const angle = rand() * Math.PI * 2;
  const speed = burst ? 28 + rand() * 68 : 6 + rand() * 24;
  const jitter = burst ? 3 : 4.5;

  const baseSize =
    kind === 'orb'
      ? 1.5 + rand() * 2.2
      : kind === 'spark4'
        ? 3.2 + rand() * 3.4
        : 3.4 + rand() * 3.2;

  return {
    x: x + (rand() - 0.5) * jitter,
    y: y + (rand() - 0.5) * jitter,
    vx: Math.cos(angle) * speed + driftVx,
    vy: Math.sin(angle) * speed + driftVy,
    size: baseSize,
    rotation: rand() * Math.PI * 2,
    vr: (rand() - 0.5) * (kind === 'orb' ? 0 : 2.8),
    life: 0,
    maxLife: burst ? 0.5 + rand() * 0.45 : 0.45 + rand() * 0.5,
    kind,
    color: palette.color,
    glowColor: palette.glowColor,
    twinklePhase: rand() * Math.PI * 2,
    twinkleSpeed: 7 + rand() * 9,
  };
}

/**
 * Spawns glowing fairy-dust orbs and tiny stars along the wand's movement path,
 * trailing smoothly behind the direction of motion.
 */
export function spawnMagicDustTrail(
  prevX: number,
  prevY: number,
  nextX: number,
  nextY: number,
  rand: () => number = Math.random
): MagicDustParticle[] {
  const dx = nextX - prevX;
  const dy = nextY - prevY;
  const distance = Math.hypot(dx, dy);

  if (!Number.isFinite(distance) || distance < 1.5) {
    return [];
  }

  const count = Math.min(8, Math.max(1, Math.floor(distance / 8) + 1));
  // Gentle trailing velocity opposite the wand movement direction
  const trailScale = Math.min(0.18, 12 / Math.max(distance, 12)) * 0.6;
  const driftVx = -dx * trailScale;
  const driftVy = -dy * trailScale + 4;

  const particles: MagicDustParticle[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const px = prevX + dx * t;
    const py = prevY + dy * t;
    particles.push(createSingleDustParticle(px, py, driftVx, driftVy, rand, false));
  }
  return particles;
}

/**
 * Spawns a radial burst of tiny stars and light specks when clicking with the wand.
 */
export function spawnMagicBurst(
  x: number,
  y: number,
  count = 10,
  rand: () => number = Math.random
): MagicDustParticle[] {
  const safeCount = Math.max(0, Math.min(24, Math.round(count)));
  const particles: MagicDustParticle[] = [];
  for (let i = 0; i < safeCount; i++) {
    particles.push(createSingleDustParticle(x, y, 0, -6, rand, true));
  }
  return particles;
}

/**
 * Advances a single magic dust particle by `dtSeconds`. Returns `null` once expired.
 */
export function stepMagicDustParticle(
  particle: MagicDustParticle,
  dtSeconds: number
): MagicDustParticle | null {
  if (dtSeconds <= 0) return particle;
  const dt = Math.min(dtSeconds, 0.06);
  const nextLife = particle.life + dt;
  if (nextLife >= particle.maxLife) {
    return null;
  }

  const drag = Math.pow(0.28, dt);
  const nextVx = particle.vx * drag;
  const nextVy = particle.vy * drag + 16 * dt;

  return {
    ...particle,
    x: particle.x + nextVx * dt,
    y: particle.y + nextVy * dt,
    vx: nextVx,
    vy: nextVy,
    rotation: particle.rotation + particle.vr * dt,
    life: nextLife,
  };
}

/**
 * Computes smooth fade-out opacity with gentle fairy-dust shimmer.
 */
export function getParticleAlpha(particle: MagicDustParticle): number {
  if (particle.maxLife <= 0) return 0;
  const progress = Math.max(0, Math.min(1, particle.life / particle.maxLife));
  const fade = Math.pow(1 - progress, 1.55);
  const shimmer =
    0.72 +
    0.28 *
      Math.sin(particle.life * particle.twinkleSpeed + particle.twinklePhase);
  return Math.max(0, Math.min(1, fade * shimmer));
}
