import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createSnowflakes,
  getSnowflakeCount,
  stepSnowflake,
  type Snowflake,
} from './snowLogic.ts';

describe('getSnowflakeCount', () => {
  it('returns zero for empty dimensions and scales gently between 32 and 72', () => {
    assert.equal(getSnowflakeCount(0, 900), 0);
    assert.equal(getSnowflakeCount(1440, 0), 0);

    const mobileCount = getSnowflakeCount(390, 844);
    assert.ok(mobileCount >= 32 && mobileCount <= 72);

    const desktopCount = getSnowflakeCount(1440, 900);
    assert.ok(desktopCount >= 32 && desktopCount <= 72);
    assert.ok(desktopCount > mobileCount);
  });
});

describe('createSnowflakes', () => {
  it('places flakes inside viewport bounds with gentle opacity and size', () => {
    let seed = 0.25;
    const deterministicRand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    const flakes = createSnowflakes(1200, 800, deterministicRand);
    assert.ok(flakes.length >= 32);
    for (const flake of flakes) {
      assert.ok(flake.x >= 0 && flake.x <= 1200);
      assert.ok(flake.y >= 0 && flake.y <= 800);
      assert.ok(flake.radius >= 1.4 && flake.radius <= 4.0);
      assert.ok(flake.speedY >= 16 && flake.speedY <= 44);
      assert.ok(flake.opacity >= 0.42 && flake.opacity <= 0.85);
    }
  });
});

describe('stepSnowflake', () => {
  const baseFlake: Snowflake = {
    x: 100,
    y: 200,
    radius: 2.5,
    speedY: 30,
    driftX: 4,
    swayAmp: 10,
    swaySpeed: 1,
    phase: 0,
    opacity: 0.7,
  };

  it('moves snowflake downward and horizontally over time', () => {
    const next = stepSnowflake(baseFlake, 0.05, 800, 600, 0.5);
    assert.ok(next.y > baseFlake.y);
    assert.notEqual(next.x, baseFlake.x);
  });

  it('wraps snowflake cleanly to top when falling past bottom edge', () => {
    const nearBottom: Snowflake = { ...baseFlake, y: 615 };
    const next = stepSnowflake(nearBottom, 0.05, 800, 600, 0);
    assert.ok(next.y < 0);
  });

  it('wraps snowflake horizontally across left and right edges', () => {
    const offRight: Snowflake = { ...baseFlake, x: 820, driftX: 20 };
    const wrappedLeft = stepSnowflake(offRight, 0.05, 800, 600, 0);
    assert.ok(wrappedLeft.x < 0);

    const offLeft: Snowflake = { ...baseFlake, x: -20, driftX: -20, swayAmp: 0 };
    const wrappedRight = stepSnowflake(offLeft, 0.05, 800, 600, 0);
    assert.ok(wrappedRight.x > 800);
  });
});
