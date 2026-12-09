import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeSafeExportCanvasSize,
  getExportTypography,
  wrapTextLines,
} from './letterLogic.ts';

describe('wrapTextLines', () => {
  const fixedCharWidth = (text: string) => text.length * 10;

  it('wraps long paragraphs cleanly without exceeding maxWidth', () => {
    const lines = wrapTextLines(
      'Giáng Sinh an lành và ấm áp bên gia đình yêu thương',
      160,
      fixedCharWidth
    );
    assert.ok(lines.length > 1);
    for (const line of lines) {
      assert.ok(fixedCharWidth(line) <= 160);
    }
    assert.equal(
      lines.join(' '),
      'Giáng Sinh an lành và ấm áp bên gia đình yêu thương'
    );
  });

  it('preserves intentional line breaks and breaks oversized single words safely', () => {
    const lines = wrapTextLines(
      'Dòng một\nDòng hai\nABCDEFGHIJKLMN',
      80,
      fixedCharWidth
    );
    assert.deepEqual(lines, ['Dòng một', 'Dòng hai', 'ABCDEFGH', 'IJKLMN']);
  });

  it('returns empty array for blank input', () => {
    assert.deepEqual(wrapTextLines('   \n  ', 200, fixedCharWidth), []);
  });
});

describe('getExportTypography', () => {
  it('selects Cormorant Garamond for Vietnamese letters and Marck Script/Patrick Hand for Russian', () => {
    const vi = getExportTypography('vi', 'Giáng Sinh an lành!');
    assert.equal(vi.effectiveLang, 'vi');
    assert.match(vi.titleFont, /Cormorant Garamond/);
    assert.match(vi.bodyFont, /Cormorant Garamond/);

    const ru = getExportTypography('ru', 'С Рождеством, любимый!');
    assert.equal(ru.effectiveLang, 'ru');
    assert.match(ru.titleFont, /Marck Script/);
    assert.match(ru.bodyFont, /Patrick Hand/);
  });
});

describe('computeSafeExportCanvasSize', () => {
  it('keeps normal-sized exports unscaled and downscales ultra-tall exports safely within browser pixel limits', () => {
    assert.deepEqual(computeSafeExportCanvasSize(1160, 3600), {
      width: 1160,
      height: 3600,
      scale: 1,
    });

    const oversized = computeSafeExportCanvasSize(1160, 20000);
    assert.ok(oversized.scale < 1);
    assert.ok(oversized.width * oversized.height <= 15_500_000);
  });
});
