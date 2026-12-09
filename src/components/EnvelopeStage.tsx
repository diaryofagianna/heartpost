import { useEffect, useMemo, useRef, useState } from 'react';
import { ART_ASSETS, SCENE_IMAGES } from '../data/christmasContent';
import type { EnvelopeState, LetterData, UiCopy } from '../types/christmas';
import {
  detectLetterLang,
  getFirstParagraphPreview,
  parseLetterBody,
  type ScrollEdgeState,
} from '../utils/letterLogic';
import {
  buildTypewriterTimeline,
  getNextTypewriterDelayMs,
  getTypewriterSnapshot,
  type TextRevealState,
} from '../utils/typewriterLogic';
import type { WaxSealPhase } from '../utils/waxSealLogic';
import { WaxSeal } from './WaxSeal';

interface EnvelopeStageProps {
  state: EnvelopeState;
  waxPhase: WaxSealPhase;
  isOpen: boolean;
  isFront: boolean;
  isZoomed: boolean;
  isTextFace: boolean;
  isTurning: boolean;
  inert?: boolean;
  scrollEdge: ScrollEdgeState;
  letter: LetterData;
  copy: UiCopy;
  stageRef: React.RefObject<HTMLElement | null>;
  slotRef: React.RefObject<HTMLDivElement | null>;
  envRef: React.RefObject<HTMLDivElement | null>;
  letterRef: React.RefObject<HTMLElement | null>;
  paperRef: React.RefObject<HTMLDivElement | null>;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  hitRef: React.RefObject<HTMLButtonElement | null>;
  onOpenEnvelope: () => void;
  onFlipCard: () => void;
  onCloseBackdrop: () => void;
  onLetterScroll: () => void;
}

function renderTypedContent(
  reveal: TextRevealState,
  caretRef: React.RefObject<HTMLSpanElement | null>
) {
  return (
    <>
      {reveal.typed}
      {reveal.active ? (
        <span ref={caretRef} className="ce-tw-caret" aria-hidden="true" />
      ) : null}
      {reveal.pending ? (
        <span className="ce-tw-pending" aria-hidden="true">
          {reveal.pending}
        </span>
      ) : null}
    </>
  );
}

export function EnvelopeStage({
  state,
  waxPhase,
  isOpen,
  isFront,
  isZoomed,
  isTextFace,
  isTurning,
  inert = false,
  scrollEdge,
  letter,
  copy,
  stageRef,
  slotRef,
  envRef,
  letterRef,
  paperRef,
  scrollRef,
  hitRef,
  onOpenEnvelope,
  onFlipCard,
  onCloseBackdrop,
  onLetterScroll,
}: EnvelopeStageProps) {
  const displayTitle = letter.title || 'Merry Christmas';
  const previewBody = useMemo(
    () => getFirstParagraphPreview(letter.body),
    [letter.body]
  );
  const blocks = useMemo(() => parseLetterBody(letter.body), [letter.body]);
  const letterLang = useMemo(() => detectLetterLang(letter.body), [letter.body]);
  const timeline = useMemo(
    () => buildTypewriterTimeline({ to: letter.to, from: letter.from }, blocks),
    [letter.to, letter.from, blocks]
  );

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const [revealedUnits, setRevealedUnits] = useState(0);
  const caretRef = useRef<HTMLSpanElement | null>(null);
  const userScrolledRef = useRef(false);

  const isReading = state === 'reading';
  const shouldShowTextFace = isReading && isTextFace;

  useEffect(() => {
    if (!shouldShowTextFace) {
      setRevealedUnits(0);
      userScrolledRef.current = false;
      return;
    }
    if (reducedMotion) {
      setRevealedUnits(timeline.totalUnits);
      return;
    }
    setRevealedUnits(0);
    userScrolledRef.current = false;
  }, [shouldShowTextFace, reducedMotion, timeline]);

  const effectiveUnits = !shouldShowTextFace
    ? 0
    : reducedMotion
      ? timeline.totalUnits
      : revealedUnits;

  const snapshot = useMemo(
    () => getTypewriterSnapshot(timeline, blocks, effectiveUnits),
    [timeline, blocks, effectiveUnits]
  );

  useEffect(() => {
    if (
      !shouldShowTextFace ||
      isTurning ||
      reducedMotion ||
      effectiveUnits >= timeline.totalUnits
    ) {
      return;
    }

    const delayMs =
      effectiveUnits === 0
        ? 140
        : getNextTypewriterDelayMs(snapshot.lastRevealedChar);

    const timer = window.setTimeout(() => {
      setRevealedUnits((prev) => Math.min(timeline.totalUnits, prev + 1));
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    shouldShowTextFace,
    isTurning,
    reducedMotion,
    effectiveUnits,
    timeline.totalUnits,
    snapshot.lastRevealedChar,
  ]);

  useEffect(() => {
    if (
      !shouldShowTextFace ||
      isTurning ||
      reducedMotion ||
      snapshot.isComplete ||
      userScrolledRef.current
    ) {
      return;
    }
    const scrollEl = scrollRef.current;
    const caretEl = caretRef.current;
    if (!scrollEl || !caretEl) return;

    const caretRect = caretEl.getBoundingClientRect();
    const scrollRect = scrollEl.getBoundingClientRect();
    const comfortableBottom = scrollRect.top + scrollRect.height * 0.72;

    if (caretRect.bottom > comfortableBottom) {
      const delta = caretRect.bottom - comfortableBottom;
      scrollEl.scrollTo({
        top: scrollEl.scrollTop + delta,
        behavior: 'auto',
      });
    }
  }, [
    effectiveUnits,
    shouldShowTextFace,
    isTurning,
    reducedMotion,
    snapshot.isComplete,
    scrollRef,
  ]);

  const stageClass = [
    'ce-stage',
    state === 'closed' ? 'is-closed' : '',
    isOpen ? 'is-open' : '',
    isFront ? 'is-front' : '',
    isZoomed ? 'is-reading' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const hintText =
    state === 'closed'
      ? copy.hint
      : state === 'opening'
        ? copy.opening
        : state === 'closing' && waxPhase === 'sealing'
          ? copy.sealing
          : '';

  const handlePaperClick = () => {
    if (!shouldShowTextFace || snapshot.isComplete) return;
    const selection = window.getSelection?.()?.toString() ?? '';
    if (selection.length > 0) return;
    setRevealedUnits(timeline.totalUnits);
  };

  return (
    <main
      ref={stageRef}
      id="stage"
      className={stageClass}
      data-state={state}
      data-wax-phase={waxPhase}
      inert={inert || undefined}
    >
      <div ref={slotRef} className="ce-slot">
        <div ref={envRef} className="ce-env" aria-hidden="true">
          <img
            className="ce-scene ce-sc-c"
            alt=""
            src={SCENE_IMAGES.envelopeClosed}
          />
          <img
            className="ce-scene ce-sc-o"
            alt=""
            src={SCENE_IMAGES.envelopeOpen}
          />

          <div className="ce-pv" lang={letterLang} aria-hidden="true">
            <div className="ce-pv-t">{displayTitle}</div>
            <div className="ce-pv-to">{letter.to}</div>
            <div className="ce-pv-p">{previewBody}</div>
          </div>
        </div>

        <WaxSeal phase={waxPhase} />

        <article
          ref={letterRef}
          className={`ce-letter${isTextFace ? ' is-text' : ''}`}
          lang={letterLang}
          aria-label={copy.letterAria}
          aria-hidden={isReading ? 'false' : 'true'}
          inert={!isReading || undefined}
        >
          <div className={`ce-lace${isTurning ? ' turn' : ''}`}>
            <button
              type="button"
              className="ce-cover"
              aria-label={copy.cardAria}
              tabIndex={isReading && !isTextFace ? 0 : -1}
              inert={!isReading || isTextFace || undefined}
              onClick={onFlipCard}
            >
              <img
                className="ce-cv-img"
                alt=""
                aria-hidden="true"
                src={SCENE_IMAGES.cardCover}
              />
              <div className="ce-cv-title">{displayTitle}</div>
              <div className="ce-cv-to">{letter.to}</div>
            </button>

            <div
              ref={paperRef}
              className={[
                'ce-paper',
                scrollEdge.hasOverflow ? 'long' : '',
                scrollEdge.canScrollUp ? 'has-scroll-top' : '',
                scrollEdge.canScrollDown ? 'has-scroll-bottom' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              data-typewriter={
                shouldShowTextFace
                  ? snapshot.isComplete
                    ? 'complete'
                    : 'typing'
                  : 'idle'
              }
              inert={!isReading || !isTextFace || undefined}
              onClick={handlePaperClick}
            >
              <i className="ce-bow ce-b1" aria-hidden="true" />
              <i className="ce-bow ce-b2" aria-hidden="true" />
              <i className="ce-bow ce-b3" aria-hidden="true" />
              <i className="ce-bow ce-b4" aria-hidden="true" />

              <div
                ref={scrollRef}
                role="region"
                aria-label={copy.letterBodyAria}
                aria-describedby={scrollEdge.hasOverflow ? 'letter-scroll-hint' : undefined}
                className="ce-scroll"
                tabIndex={isReading && isTextFace ? 0 : -1}
                onScroll={onLetterScroll}
                onWheel={() => {
                  if (!snapshot.isComplete) userScrolledRef.current = true;
                }}
                onTouchStart={() => {
                  if (!snapshot.isComplete) userScrolledRef.current = true;
                }}
                onPointerDown={() => {
                  if (!snapshot.isComplete) userScrolledRef.current = true;
                }}
              >
                {scrollEdge.hasOverflow ? (
                  <span id="letter-scroll-hint" className="sr-only">
                    {copy.scrollableHint}
                  </span>
                ) : null}
                <div className="ce-l-head">
                  <i className="ce-tb" aria-hidden="true" />
                  <h2 className="ce-l-title">{displayTitle}</h2>
                </div>
                <div className="ce-l-to">
                  {renderTypedContent(snapshot.to, caretRef)}
                </div>
                <div className="ce-l-msg">
                  {blocks.map((block, index) => {
                    const blockState = snapshot.blocks[index];
                    if (block.type === 'image') {
                      const asset = ART_ASSETS[block.key];
                      const revealed =
                        blockState?.type === 'image' ? blockState.revealed : true;
                      return (
                        <img
                          key={`art-${block.key}-${index}`}
                          className={`ce-art ${revealed ? 'is-tw-revealed' : 'is-tw-hidden'}`}
                          src={asset.src}
                          width={asset.w}
                          height={asset.h}
                          alt={asset.alt[letterLang]}
                        />
                      );
                    }
                    return (
                      <p key={`p-${index}`}>
                        {blockState?.type === 'paragraph'
                          ? renderTypedContent(blockState, caretRef)
                          : block.text}
                      </p>
                    );
                  })}
                </div>
                {letter.from ? (
                  <div className="ce-l-from">
                    {renderTypedContent(snapshot.from, caretRef)}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </article>

        <div className="ce-veil" aria-hidden="true" onClick={onCloseBackdrop} />

        <button
          ref={hitRef}
          type="button"
          className="ce-hit"
          hidden={state !== 'closed'}
          aria-label={copy.openAria}
          aria-describedby={hintText ? 'hint' : undefined}
          aria-expanded={state !== 'closed'}
          onClick={onOpenEnvelope}
        />
      </div>

      <p id="hint" className="ce-hint">
        {hintText}
      </p>
    </main>
  );
}
