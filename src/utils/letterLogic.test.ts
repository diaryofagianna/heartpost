import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeCardScaleMetrics,
  computeEnvelopeTilt,
  detectLetterLang,
  getFirstParagraphPreview,
  getLetterStorageKey,
  getScrollEdgeState,
  normalizeLetterDraft,
  parseLetterBody,
  parseStoredLang,
  parseStoredLetter,
  tryPersistLetter,
} from './letterLogic.ts';

describe('parseLetterBody', () => {
  it('parses paragraphs and supported inline [img:*] tokens in order', () => {
    const sample = [
      'First paragraph.',
      '',
      '[img:kiss]',
      'Second paragraph.',
      '[img:unknown]',
      '[img:tree]',
    ].join('\n');

    const blocks = parseLetterBody(sample);
    assert.deepEqual(blocks, [
      { type: 'paragraph', text: 'First paragraph.' },
      { type: 'image', key: 'kiss' },
      { type: 'paragraph', text: 'Second paragraph.' },
      { type: 'image', key: 'tree' },
    ]);
  });

  it('ignores blank lines and whitespace-only entries', () => {
    const blocks = parseLetterBody('   \n\n  Hello  \n   ');
    assert.deepEqual(blocks, [{ type: 'paragraph', text: 'Hello' }]);
  });

  it('keeps single newlines inside the same paragraph and splits paragraphs on blank lines', () => {
    const body = [
      'Line one',
      'Line two',
      '',
      'Second paragraph line 1',
      '   ',
      'Third paragraph',
    ].join('\n');

    const blocks = parseLetterBody(body);
    assert.deepEqual(blocks, [
      { type: 'paragraph', text: 'Line one\nLine two' },
      { type: 'paragraph', text: 'Second paragraph line 1' },
      { type: 'paragraph', text: 'Third paragraph' },
    ]);
  });

  it('keeps [img:*] markers as standalone blocks with or without surrounding blank lines', () => {
    const body = 'Before line\n[img:hug]\nAfter line\n\n[img:wave]';
    assert.deepEqual(parseLetterBody(body), [
      { type: 'paragraph', text: 'Before line' },
      { type: 'image', key: 'hug' },
      { type: 'paragraph', text: 'After line' },
      { type: 'image', key: 'wave' },
    ]);
  });
});

describe('getFirstParagraphPreview', () => {
  it('returns the first non-image paragraph', () => {
    const body = '[img:wave]\n\n  Warm holiday wishes!  \n\nSecond line.';
    assert.equal(getFirstParagraphPreview(body), 'Warm holiday wishes!');
  });

  it('returns empty string when body has only images', () => {
    assert.equal(getFirstParagraphPreview('[img:kiss]\n[img:hug]'), '');
  });
});

describe('detectLetterLang', () => {
  it('detects Russian Cyrillic text as ru and Latin/Vietnamese text as vi', () => {
    assert.equal(detectLetterLang('С Рождеством, любимый!'), 'ru');
    assert.equal(detectLetterLang('Giáng Sinh an lành!'), 'vi');
  });
});

describe('computeCardScaleMetrics', () => {
  it('computes centered scale and translation bounded at 2.4x max', () => {
    const metrics = computeCardScaleMetrics({
      slotLeft: 360,
      slotTop: 210,
      letterOffsetLeft: 26.6,
      letterOffsetTop: 120,
      letterWidth: 666.7,
      letterHeight: 833.4,
      viewportWidth: 1440,
      viewportHeight: 900,
    });
    assert.ok(metrics.scale > 0.8 && metrics.scale <= 2.4);
    assert.equal(typeof metrics.dx, 'number');
    assert.equal(typeof metrics.dy, 'number');
  });

  it('caps scale at 2.4 when card starts small in large viewport', () => {
    const metrics = computeCardScaleMetrics({
      slotLeft: 100,
      slotTop: 100,
      letterOffsetLeft: 0,
      letterOffsetTop: 0,
      letterWidth: 100,
      letterHeight: 125,
      viewportWidth: 1600,
      viewportHeight: 1000,
    });
    assert.equal(metrics.scale, 2.4);
  });
});

describe('computeEnvelopeTilt', () => {
  it('returns neutral 0deg tilt at viewport center', () => {
    assert.deepEqual(computeEnvelopeTilt(500, 400, 1000, 800), {
      rx: '0.00deg',
      ry: '0.00deg',
    });
  });

  it('tilts within expected bounds at edges', () => {
    assert.deepEqual(computeEnvelopeTilt(1000, 0, 1000, 800), {
      rx: '3.50deg',
      ry: '4.50deg',
    });
  });
});

describe('normalizeLetterDraft', () => {
  it('trims fields and rejects missing recipient or body', () => {
    assert.equal(
      normalizeLetterDraft({ title: 'Hi', to: '   ', body: 'Text', from: '' }),
      null
    );
    assert.equal(
      normalizeLetterDraft({ title: 'Hi', to: 'You', body: '\n ', from: '' }),
      null
    );
    assert.deepEqual(
      normalizeLetterDraft({
        title: '  Merry Christmas ',
        to: ' My Love ',
        body: '  Warm wishes  ',
        from: ' Forever ',
      }),
      {
        title: 'Merry Christmas',
        to: 'My Love',
        body: 'Warm wishes',
        from: 'Forever',
      }
    );
  });
});

describe('storage serialization helpers', () => {
  const fallback = {
    title: 'Default',
    to: 'Dear',
    body: 'Body',
    from: 'Me',
  };

  it('parses valid stored letter JSON and falls back on corrupt or incomplete data', () => {
    assert.equal(getLetterStorageKey('ru'), 'christmas-envelope:letter:v4:ru');
    assert.equal(parseStoredLang('vi'), 'vi');
    assert.equal(parseStoredLang('fr'), 'ru');
    assert.deepEqual(parseStoredLetter('not-json', fallback), fallback);
    assert.deepEqual(parseStoredLetter('{"to":"A"}', fallback), fallback);
    assert.deepEqual(parseStoredLetter('{"to":"   ","body":"Hello"}', fallback), fallback);
    assert.deepEqual(parseStoredLetter('{"to":"Bob","body":"   "}', fallback), fallback);
    assert.deepEqual(
      parseStoredLetter(JSON.stringify({ to: 'Bob', body: 'x'.repeat(25_000) }), fallback),
      fallback
    );
    assert.deepEqual(
      parseStoredLetter(
        JSON.stringify({ title: 'Custom', to: 'Bob', body: 'Hello', from: 'Alice' }),
        fallback
      ),
      { title: 'Custom', to: 'Bob', body: 'Hello', from: 'Alice' }
    );
  });

  it('reports false when browser storage rejects writes and true on success', () => {
    const store = new Map<string, string>();
    const workingStorage = {
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    const failingStorage = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };

    assert.equal(tryPersistLetter(workingStorage, 'vi', fallback), true);
    assert.ok(store.has('christmas-envelope:letter:v4:vi'));
    assert.equal(tryPersistLetter(failingStorage, 'vi', fallback), false);
    assert.equal(tryPersistLetter(null, 'vi', fallback), false);
  });
});

describe('getScrollEdgeState', () => {
  it('returns false flags when content fits inside container', () => {
    assert.deepEqual(getScrollEdgeState(0, 400, 400), {
      hasOverflow: false,
      canScrollUp: false,
      canScrollDown: false,
    });
  });

  it('tracks top, middle, and bottom scroll positions accurately', () => {
    assert.deepEqual(getScrollEdgeState(0, 400, 1200), {
      hasOverflow: true,
      canScrollUp: false,
      canScrollDown: true,
    });
    assert.deepEqual(getScrollEdgeState(300, 400, 1200), {
      hasOverflow: true,
      canScrollUp: true,
      canScrollDown: true,
    });
    assert.deepEqual(getScrollEdgeState(798, 400, 1200), {
      hasOverflow: true,
      canScrollUp: true,
      canScrollDown: false,
    });
  });
});
