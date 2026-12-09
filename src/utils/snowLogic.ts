export interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  opacity: number;
}

/**
 * Computes an unobtrusive snowflake count scaled gently to viewport area
 * so both mobile and wide desktop frames stay light and readable.
 */
export function getSnowflakeCount(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 0;
  const area = width * height;
  const scaled = Math.round(area / 19000);
  return Math.max(32, Math.min(72, scaled));
}

/**
 * Generates an initial set of snowflakes distributed across the viewport.
 */
export function createSnowflakes(
  width: number,
  height: number,
  rand: () => number = Math.random
): Snowflake[] {
  const count = getSnowflakeCount(width, height);
  const flakes: Snowflake[] = [];
  for (let i = 0; i < count; i++) {
    const depth = rand(); // 0 = distant/small/slow, 1 = closer/larger/faster
    flakes.push({
      x: rand() * width,
      y: rand() * height,
      radius: 1.4 + depth * 2.6,
      speedY: 16 + depth * 28,
      driftX: (rand() - 0.45) * 8,
      swayAmp: 6 + depth * 12,
      swaySpeed: 0.45 + rand() * 0.75,
      phase: rand() * Math.PI * 2,
      opacity: 0.42 + depth * 0.43,
    });
  }
  return flakes;
}

/**
 * Advances a snowflake by `dtSeconds` with gentle vertical fall and sinusoidal
 * horizontal sway, wrapping smoothly when exiting viewport edges.
 */
export function stepSnowflake(
  flake: Snowflake,
  dtSeconds: number,
  width: number,
  height: number,
  elapsedSeconds: number
): Snowflake {
  if (width <= 0 || height <= 0 || dtSeconds <= 0) {
    return flake;
  }

  const clampedDt = Math.min(dtSeconds, 0.1);
  const margin = flake.radius * 2 + 8;

  let nextX =
    flake.x +
    (flake.driftX +
      Math.sin(elapsedSeconds * flake.swaySpeed + flake.phase) * flake.swayAmp) *
      clampedDt;
  let nextY = flake.y + flake.speedY * clampedDt;

  if (nextY > height + margin) {
    nextY = -margin;
  }
  if (nextX > width + margin) {
    nextX = -margin;
  } else if (nextX < -margin) {
    nextX = width + margin;
  }

  return {
    ...flake,
    x: nextX,
    y: nextY,
  };
}
