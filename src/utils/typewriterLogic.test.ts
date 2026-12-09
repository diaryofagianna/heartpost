import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { LetterBlock } from '../types/christmas.ts';
import {
  buildTypewriterTimeline,
  getNextTypewriterDelayMs,
  getTypewriterSnapshot,
  splitTypewriterChars,
} from './typewriterLogic.ts';

describe('splitTypewriterChars', () => {
  it('keeps multi-byte emojis and Vietnamese/Cyrillic characters intact', () => {
    const chars = splitTypewriterChars('Hi ❤️ yêu');
    assert.deepEqual(chars, ['H', 'i', ' ', '❤️', ' ', 'y', 'ê', 'u']);
  });

  it('returns empty array for empty input', () => {
    assert.deepEqual(splitTypewriterChars(''), []);
  });
});

describe('buildTypewriterTimeline and getTypewriterSnapshot', () => {
  const letter = { to: 'Anh,', from: 'Em' };
  const blocks: LetterBlock[] = [
    { type: 'paragraph', text: 'Chào' },
    { type: 'image', key: 'kiss' },
    { type: 'paragraph', text: 'Yêu' },
  ];
  const timeline = buildTypewriterTimeline(letter, blocks);

  it('counts greeting, paragraphs, images, and signature units in order', () => {
    assert.equal(timeline.totalUnits, 4 + 4 + 1 + 3 + 2);
  });

  it('reveals greeting first, keeps remaining content pending', () => {
    const snap = getTypewriterSnapshot(timeline, blocks, 2);
    assert.equal(snap.to.typed, 'An');
    assert.equal(snap.to.pending, 'h,');
    assert.equal(snap.to.active, true);
    assert.equal(snap.blocks[0].type, 'paragraph');
    if (snap.blocks[0].type === 'paragraph') {
      assert.equal(snap.blocks[0].typed, '');
      assert.equal(snap.blocks[0].pending, 'Chào');
    }
    if (snap.blocks[1].type === 'image') {
      assert.equal(snap.blocks[1].revealed, false);
    }
    assert.equal(snap.isComplete, false);
  });

  it('reveals illustrations at their exact step and marks completion at end', () => {
    // 4 ('Anh,') + 4 ('Chào') + 1 ([img:kiss]) = 9
    const midSnap = getTypewriterSnapshot(timeline, blocks, 9);
    if (midSnap.blocks[1].type === 'image') {
      assert.equal(midSnap.blocks[1].revealed, true);
    }
    assert.equal(midSnap.lastRevealedChar, '[img]');
    assert.equal(midSnap.isComplete, false);

    const endSnap = getTypewriterSnapshot(timeline, blocks, timeline.totalUnits);
    assert.equal(endSnap.isComplete, true);
    assert.equal(endSnap.to.typed, 'Anh,');
    assert.equal(endSnap.from.typed, 'Em');
    assert.equal(endSnap.from.active, false);
  });
});

describe('getNextTypewriterDelayMs', () => {
  it('adds gentle pauses on punctuation, newlines, and illustrations', () => {
    assert.ok(getNextTypewriterDelayMs('a') < getNextTypewriterDelayMs(','));
    assert.ok(getNextTypewriterDelayMs(',') < getNextTypewriterDelayMs('.'));
    assert.ok(getNextTypewriterDelayMs('.') < getNextTypewriterDelayMs('[img]'));
    assert.ok(getNextTypewriterDelayMs('a') < getNextTypewriterDelayMs('\n'));
  });
});
