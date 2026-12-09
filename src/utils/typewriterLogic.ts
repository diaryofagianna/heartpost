import type { LetterBlock, LetterData } from '../types/christmas';

export type TypewriterStep =
  | { kind: 'to'; chars: string[] }
  | { kind: 'paragraph'; blockIndex: number; chars: string[] }
  | { kind: 'image'; blockIndex: number }
  | { kind: 'from'; chars: string[] };

export interface TypewriterTimeline {
  steps: TypewriterStep[];
  totalUnits: number;
}

export interface TextRevealState {
  typed: string;
  pending: string;
  active: boolean;
  started: boolean;
  done: boolean;
}

export interface TypewriterSnapshot {
  to: TextRevealState;
  blocks: Array<
    | ({ type: 'paragraph' } & TextRevealState)
    | { type: 'image'; revealed: boolean; active: boolean }
  >;
  from: TextRevealState;
  isComplete: boolean;
  lastRevealedChar: string;
  prevRevealedChar: string;
}

/**
 * Splits a string into user-perceived grapheme clusters so multi-byte emojis
 * (such as ❤️) and accented Cyrillic/Vietnamese glyphs are never split
 * mid-sequence during typing.
 */
export function splitTypewriterChars(text: string): string[] {
  if (!text) return [];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (item) => item.segment);
  }
  return Array.from(text);
}

/**
 * Builds an ordered timeline of typing and illustration-reveal steps for a letter.
 */
export function buildTypewriterTimeline(
  letter: Pick<LetterData, 'to' | 'from'>,
  blocks: LetterBlock[]
): TypewriterTimeline {
  const steps: TypewriterStep[] = [];
  let totalUnits = 0;

  const toChars = splitTypewriterChars(letter.to);
  if (toChars.length > 0) {
    steps.push({ kind: 'to', chars: toChars });
    totalUnits += toChars.length;
  }

  blocks.forEach((block, blockIndex) => {
    if (block.type === 'paragraph') {
      const chars = splitTypewriterChars(block.text);
      if (chars.length > 0) {
        steps.push({ kind: 'paragraph', blockIndex, chars });
        totalUnits += chars.length;
      }
    } else {
      steps.push({ kind: 'image', blockIndex });
      totalUnits += 1;
    }
  });

  const fromChars = splitTypewriterChars(letter.from);
  if (fromChars.length > 0) {
    steps.push({ kind: 'from', chars: fromChars });
    totalUnits += fromChars.length;
  }

  return { steps, totalUnits };
}

function emptyTextState(): TextRevealState {
  return {
    typed: '',
    pending: '',
    active: false,
    started: false,
    done: true,
  };
}

/**
 * Computes the typed/pending text slices and illustration visibility for a given
 * number of revealed timeline units (`0..timeline.totalUnits`).
 */
export function getTypewriterSnapshot(
  timeline: TypewriterTimeline,
  blocks: LetterBlock[],
  revealedUnits: number
): TypewriterSnapshot {
  const clamped = Math.max(0, Math.min(timeline.totalUnits, Math.floor(revealedUnits)));
  const isComplete = clamped >= timeline.totalUnits;

  let toState = emptyTextState();
  let fromState = emptyTextState();
  const blockStates: TypewriterSnapshot['blocks'] = blocks.map((block) =>
    block.type === 'paragraph'
      ? { type: 'paragraph', ...emptyTextState() }
      : { type: 'image', revealed: false, active: false }
  );

  let consumed = 0;
  let lastRevealedChar = '';
  let prevRevealedChar = '';
  let foundActive = false;

  for (const step of timeline.steps) {
    const stepLen = step.kind === 'image' ? 1 : step.chars.length;
    const available = Math.max(0, Math.min(stepLen, clamped - consumed));
    const isCurrentActive = !isComplete && !foundActive && clamped < consumed + stepLen;
    if (isCurrentActive) {
      foundActive = true;
    }

    if (step.kind === 'image') {
      const revealed = available >= 1;
      blockStates[step.blockIndex] = {
        type: 'image',
        revealed,
        active: isCurrentActive,
      };
      if (revealed) {
        prevRevealedChar = lastRevealedChar;
        lastRevealedChar = '[img]';
      }
    } else {
      const typed = available > 0 ? step.chars.slice(0, available).join('') : '';
      const pending =
        available < step.chars.length ? step.chars.slice(available).join('') : '';
      const state: TextRevealState = {
        typed,
        pending,
        active: isCurrentActive,
        started: available > 0 || isCurrentActive,
        done: available >= step.chars.length,
      };

      if (available > 0) {
        prevRevealedChar = available > 1 ? step.chars[available - 2] : lastRevealedChar;
        lastRevealedChar = step.chars[available - 1];
      }

      if (step.kind === 'to') {
        toState = state;
      } else if (step.kind === 'from') {
        fromState = state;
      } else {
        blockStates[step.blockIndex] = { type: 'paragraph', ...state };
      }
    }

    consumed += stepLen;
  }

  return {
    to: toState,
    blocks: blockStates,
    from: fromState,
    isComplete,
    lastRevealedChar,
    prevRevealedChar,
  };
}

/**
 * Computes natural typing delay (in ms) after revealing `lastChar`.
 * Keeps rhythm brisk (~55–60 chars/sec) with gentle pauses on punctuation and illustrations.
 */
export function getNextTypewriterDelayMs(lastChar: string): number {
  if (!lastChar) return 14;
  if (lastChar === '[img]') return 240;
  if (lastChar === '\n') return 110;
  if (lastChar === '.' || lastChar === '!' || lastChar === '?') return 130;
  if (lastChar === ',' || lastChar === ';' || lastChar === ':' || lastChar === '—') {
    return 62;
  }
  return 16;
}
