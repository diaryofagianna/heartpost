import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionBar } from './components/ActionBar';
import { AmbientBackground } from './components/AmbientBackground';
import { ExportLetterSheet } from './components/ExportLetterSheet';
import { EnvelopeStage } from './components/EnvelopeStage';
import { MagicWandCursor } from './components/MagicWandCursor';
import { Snowfall } from './components/Snowfall';
import { TopBar } from './components/TopBar';
import { SAMPLE_LETTERS, UI_COPY } from './data/christmasContent';
import type { EnvelopeState, Lang, LetterData } from './types/christmas';
import { toBlob } from 'html-to-image';
import {
  computeCardScaleMetrics,
  computeEnvelopeTilt,
  getLetterStorageKey,
  getScrollEdgeState,
  LANG_STORAGE_KEY,
  parseStoredLang,
  parseStoredLetter,
  tryPersistLang,
  type ScrollEdgeState,
} from './utils/letterLogic';
import {
  getWaxSealPhase,
  WAX_SEAL_TIMINGS,
  type WaxAction,
} from './utils/waxSealLogic';

const CHRISTMAS_SONG_URL = `${import.meta.env.BASE_URL}assets/audio/christmas-music-box.wav`;

function readInitialLang(): Lang {
  try {
    return parseStoredLang(window.localStorage.getItem(LANG_STORAGE_KEY));
  } catch {
    return 'ru';
  }
}

function readLetterForLang(lang: Lang): LetterData {
  const fallback = SAMPLE_LETTERS[lang];
  try {
    return parseStoredLetter(
      window.localStorage.getItem(getLetterStorageKey(lang)),
      fallback
    );
  } catch {
    return fallback;
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => readInitialLang());
  const [letter, setLetter] = useState<LetterData>(() =>
    readLetterForLang(readInitialLang())
  );
  const [envelopeState, setEnvelopeState] = useState<EnvelopeState>('closed');
  const [isOpen, setIsOpen] = useState(false);
  const [isFront, setIsFront] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isTextFace, setIsTextFace] = useState(false);
  const [isTurning, setIsTurning] = useState(false);
  const [scrollEdge, setScrollEdge] = useState<ScrollEdgeState>({
    hasOverflow: false,
    canScrollUp: false,
    canScrollDown: false,
  });
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [waxAction, setWaxAction] = useState<WaxAction>('none');
  const [announcement, setAnnouncement] = useState('');

  const stageRef = useRef<HTMLElement | null>(null);
  const slotRef = useRef<HTMLDivElement | null>(null);
  const envRef = useRef<HTMLDivElement | null>(null);
  const letterRef = useRef<HTMLElement | null>(null);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const hitRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const exportSheetRef = useRef<HTMLDivElement | null>(null);
  const autoStartCleanupRef = useRef<(() => void) | null>(null);

  const busyRef = useRef(false);
  const flippingRef = useRef(false);
  const exportingRef = useRef(false);
  const stateRef = useRef<EnvelopeState>(envelopeState);
  stateRef.current = envelopeState;

  const announce = useCallback((message: string) => {
    setAnnouncement('');
    window.requestAnimationFrame(() => {
      setAnnouncement(message);
    });
  }, []);

  const wait = useCallback((ms: number) => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const multiplier = reduced ? 0.03 : 1;
    return new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms * multiplier);
    });
  }, []);

  const syncScrollEdges = useCallback(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;
    const next = getScrollEdgeState(
      scrollEl.scrollTop,
      scrollEl.clientHeight,
      scrollEl.scrollHeight
    );
    setScrollEdge((prev) =>
      prev.hasOverflow === next.hasOverflow &&
      prev.canScrollUp === next.canScrollUp &&
      prev.canScrollDown === next.canScrollDown
        ? prev
        : next
    );
  }, []);

  const fitPaperTypography = useCallback(() => {
    const letterEl = letterRef.current;
    const paperEl = paperRef.current;
    const scrollEl = scrollRef.current;
    if (!letterEl || !paperEl || !scrollEl) return;

    const cardWidth = letterEl.offsetWidth;
    if (cardWidth <= 0) return;

    const minSize = cardWidth / 26;
    let fontSize = Math.max(10, cardWidth / 16);
    paperEl.style.setProperty('--fs', `${fontSize}px`);

    while (scrollEl.scrollHeight > scrollEl.clientHeight + 1 && fontSize > minSize) {
      fontSize -= 0.5;
      paperEl.style.setProperty('--fs', `${fontSize}px`);
    }

    scrollEl.scrollTop = 0;
    syncScrollEdges();
  }, [syncScrollEdges]);

  const measureCard = useCallback(() => {
    const stageEl = stageRef.current;
    const slotEl = slotRef.current;
    const letterEl = letterRef.current;
    if (!stageEl || !slotEl || !letterEl) return;

    const slotRect = slotEl.getBoundingClientRect();
    const metrics = computeCardScaleMetrics({
      slotLeft: slotRect.left,
      slotTop: slotRect.top,
      letterOffsetLeft: letterEl.offsetLeft,
      letterOffsetTop: letterEl.offsetTop,
      letterWidth: letterEl.offsetWidth,
      letterHeight: letterEl.offsetHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    });

    stageEl.style.setProperty('--s', String(metrics.scale));
    stageEl.style.setProperty('--dx', `${metrics.dx}px`);
    stageEl.style.setProperty('--dy', `${metrics.dy}px`);
  }, []);

  const startMusicSoftly = useCallback(async () => {
    const audioEl = audioRef.current;
    if (!audioEl || !audioEl.paused) return;
    try {
      audioEl.volume = 0.45;
      await audioEl.play();
    } catch {
      // Ignore autoplay restrictions until user interaction
    }
  }, []);

  const openEnvelope = useCallback(async () => {
    if (busyRef.current || stateRef.current !== 'closed') return;
    busyRef.current = true;
    setEnvelopeState('opening');
    setWaxAction('breaking');
    setIsTextFace(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    announce(UI_COPY[lang].opening);

    void startMusicSoftly();

    await wait(WAX_SEAL_TIMINGS.crackWaitMs);
    setIsOpen(true);
    await wait(WAX_SEAL_TIMINGS.unsealSettleMs);
    setWaxAction('none');
    await wait(WAX_SEAL_TIMINGS.flapOpenMs);

    measureCard();
    setIsFront(true);
    setIsZoomed(true);
    await wait(WAX_SEAL_TIMINGS.zoomInMs);

    setEnvelopeState('reading');
    busyRef.current = false;
    announce(UI_COPY[lang].envelopeOpenedStatus);
  }, [announce, lang, measureCard, startMusicSoftly, wait]);

  const closeEnvelope = useCallback(async () => {
    if (busyRef.current || flippingRef.current || stateRef.current !== 'reading') return;
    busyRef.current = true;
    setEnvelopeState('closing');
    setWaxAction('none');

    setIsZoomed(false);
    await wait(WAX_SEAL_TIMINGS.zoomOutMs);

    setIsFront(false);
    await wait(WAX_SEAL_TIMINGS.flapTuckMs);

    setIsOpen(false);
    setWaxAction('sealing');
    announce(UI_COPY[lang].sealing);
    await wait(WAX_SEAL_TIMINGS.flapCloseMs + WAX_SEAL_TIMINGS.sealStampMs);

    setWaxAction('none');
    setEnvelopeState('closed');
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    busyRef.current = false;
    announce(UI_COPY[lang].envelopeClosedStatus);
  }, [announce, lang, wait]);

  const flipCard = useCallback(async () => {
    if (
      busyRef.current ||
      flippingRef.current ||
      stateRef.current !== 'reading'
    ) {
      return;
    }
    flippingRef.current = true;
    setIsTurning(true);
    await wait(250);

    const nextIsText = !isTextFace;
    setIsTextFace(nextIsText);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    syncScrollEdges();

    await wait(250);
    setIsTurning(false);
    flippingRef.current = false;

    announce(
      nextIsText
        ? UI_COPY[lang].flippedToTextStatus
        : UI_COPY[lang].flippedToCoverStatus
    );

    if (nextIsText) {
      window.setTimeout(() => {
        scrollRef.current?.focus({ preventScroll: true });
      }, 0);
    }
  }, [announce, isTextFace, lang, syncScrollEdges, wait]);

  const handleSelectLang = useCallback(
    async (nextLang: Lang) => {
      if (nextLang === lang || busyRef.current || flippingRef.current) return;
      if (stateRef.current === 'reading') {
        await closeEnvelope();
      }
      setLang(nextLang);
      setLetter(readLetterForLang(nextLang));
      announce(UI_COPY[nextLang].langChangedStatus);
      tryPersistLang(window.localStorage, nextLang);
    },
    [announce, closeEnvelope, lang]
  );

  const handleExportImage = useCallback(async () => {
    if (exportingRef.current) return;
    exportingRef.current = true;
    setIsExportingImage(true);
    let captureHost: HTMLDivElement | null = null;
    try {
      if (document.fonts?.ready) await document.fonts.ready;

      // html-to-image captures the element's computed layout. The live sheet is
      // intentionally positioned far offscreen, so render a visible clone in a
      // temporary, isolated host before taking the screenshot.
      captureHost = document.createElement('div');
      Object.assign(captureHost.style, {
        position: 'fixed',
        inset: '0 auto auto 0',
        width: '860px',
        zIndex: '-1',
        pointerEvents: 'none',
        background: '#fff8e8',
      });
      const exportNode = exportSheetRef.current;
      if (!exportNode) {
        throw new Error('Letter export sheet is not available.');
      }
      const captureNode = exportNode.cloneNode(true) as HTMLDivElement;
      Object.assign(captureNode.style, {
        position: 'relative',
        left: '0',
        top: '0',
        zIndex: 'auto',
        margin: '0',
      });
      captureHost.appendChild(captureNode);
      document.body.appendChild(captureHost);

      const images = Array.from(captureNode.querySelectorAll('img'));
      await Promise.all(
        images.map(async (image) => {
          if (!image.complete) {
            await new Promise<void>((resolve) => {
              image.addEventListener('load', () => resolve(), { once: true });
              image.addEventListener('error', () => resolve(), { once: true });
            });
          }
          await image.decode().catch(() => undefined);
        })
      );

      const imageBlob = await toBlob(captureNode, {
        backgroundColor: '#fff8e8',
        pixelRatio: 2,
        skipFonts: true,
      });
      if (!imageBlob) throw new Error('Image export returned an empty result.');

      const objectUrl = URL.createObjectURL(imageBlob);
      const downloadLink = document.createElement('a');
      downloadLink.href = objectUrl;
      downloadLink.download = `heartpost-letter-${lang}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
      announce(UI_COPY[lang].imageExportedStatus);
    } catch {
      announce(UI_COPY[lang].imageExportFailedStatus);
    } finally {
      captureHost?.remove();
      exportingRef.current = false;
      setIsExportingImage(false);
    }
  }, [announce, lang]);

  const handleExportPdf = useCallback(() => {
    window.print();
    announce(UI_COPY[lang].pdfExportStatus);
  }, [announce, lang]);

  const prevEnvelopeStateRef = useRef<EnvelopeState>(envelopeState);

  useEffect(() => {
    const prev = prevEnvelopeStateRef.current;
    prevEnvelopeStateRef.current = envelopeState;
    if (prev === 'opening' && envelopeState === 'reading') {
      closeButtonRef.current?.focus({ preventScroll: true });
    } else if (prev === 'closing' && envelopeState === 'closed') {
      hitRef.current?.focus({ preventScroll: true });
    }
  }, [envelopeState]);

  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    let disposed = false;

    const attemptAutomaticPlayback = async () => {
      if (disposed || !audioEl.paused) return;
      try {
        audioEl.muted = false;
        audioEl.volume = 0.45;
        await audioEl.play();
      } catch {
        // Audible autoplay may be blocked until a qualifying user gesture.
      }
    };

    const onFirstInteraction = () => {
      void attemptAutomaticPlayback();
    };

    const onCanPlay = () => {
      void attemptAutomaticPlayback();
    };

    const cleanup = () => {
      document.removeEventListener('pointerdown', onFirstInteraction, true);
      document.removeEventListener('touchend', onFirstInteraction, true);
      document.removeEventListener('click', onFirstInteraction, true);
      document.removeEventListener('keydown', onFirstInteraction, true);
      audioEl.removeEventListener('canplay', onCanPlay);
      if (autoStartCleanupRef.current === cleanup) {
        autoStartCleanupRef.current = null;
      }
    };

    autoStartCleanupRef.current = cleanup;
    document.addEventListener('pointerdown', onFirstInteraction, { capture: true });
    document.addEventListener('touchend', onFirstInteraction, { capture: true });
    document.addEventListener('click', onFirstInteraction, { capture: true });
    document.addEventListener('keydown', onFirstInteraction, { capture: true });
    audioEl.addEventListener('canplay', onCanPlay);
    void attemptAutomaticPlayback();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    fitPaperTypography();
    if (document.fonts) {
      if (lang === 'vi') {
        void Promise.all([
          document.fonts.load('500 16px "Cormorant Garamond"'),
          document.fonts.load('italic 600 22px "Cormorant Garamond"'),
        ]).then(() => {
          fitPaperTypography();
        });
      }
      if (document.fonts.ready) {
        document.fonts.ready.then(() => {
          fitPaperTypography();
        });
      }
    }
  }, [lang, letter, fitPaperTypography]);

  useEffect(() => {
    const handleResize = () => {
      fitPaperTypography();
      if (stateRef.current === 'reading') {
        measureCard();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [fitPaperTypography, measureCard]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || stateRef.current === 'reading') {
        return;
      }
      const envEl = envRef.current;
      if (!envEl) return;
      const { rx, ry } = computeEnvelopeTilt(
        event.clientX,
        event.clientY,
        window.innerWidth,
        window.innerHeight
      );
      envEl.style.setProperty('--rx', rx);
      envEl.style.setProperty('--ry', ry);
    };
    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      void closeEnvelope();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeEnvelope]);

  const copy = UI_COPY[lang];
  const waxPhase = getWaxSealPhase(envelopeState, isOpen, waxAction);

  return (
    <>
      <div className="ce-canvas">
      <a
        href="#stage"
        className="ce-skip-link"
        onClick={(event) => {
          event.preventDefault();
          if (envelopeState === 'reading') {
            if (isTextFace) {
              scrollRef.current?.focus({ preventScroll: true });
            } else {
              closeButtonRef.current?.focus({ preventScroll: true });
            }
          } else {
            hitRef.current?.focus({ preventScroll: true });
          }
        }}
      >
        {copy.skipToContent}
      </a>
      <AmbientBackground />
      <Snowfall dimmed={envelopeState === 'reading'} />
      <MagicWandCursor />

      <audio
        ref={audioRef}
        src={CHRISTMAS_SONG_URL}
        loop
        autoPlay
        preload="auto"
        aria-hidden="true"
        onPlay={() => {
          autoStartCleanupRef.current?.();
        }}
      />

      <TopBar
        lang={lang}
        copy={copy}
        onSelectLang={(nextLang) => {
          void handleSelectLang(nextLang);
        }}
      />

      <EnvelopeStage
        state={envelopeState}
        waxPhase={waxPhase}
        isOpen={isOpen}
        isFront={isFront}
        isZoomed={isZoomed}
        isTextFace={isTextFace}
        isTurning={isTurning}
        scrollEdge={scrollEdge}
        letter={letter}
        copy={copy}
        stageRef={stageRef}
        slotRef={slotRef}
        envRef={envRef}
        letterRef={letterRef}
        paperRef={paperRef}
        scrollRef={scrollRef}
        hitRef={hitRef}
        onOpenEnvelope={() => {
          void openEnvelope();
        }}
        onFlipCard={() => {
          void flipCard();
        }}
        onCloseBackdrop={() => {
          if (envelopeState === 'reading') {
            void closeEnvelope();
          }
        }}
        onLetterScroll={syncScrollEdges}
      />

      <ActionBar
        visible={envelopeState === 'reading'}
        isTextFace={isTextFace}
        copy={copy}
        closeButtonRef={closeButtonRef}
        onFlip={() => {
          void flipCard();
        }}
        onClose={() => {
          void closeEnvelope();
        }}
        isExportingImage={isExportingImage}
        onExportImage={() => {
          void handleExportImage();
        }}
        onExportPdf={handleExportPdf}
      />

      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>
    </div>
      <ExportLetterSheet ref={exportSheetRef} letter={letter} lang={lang} />
    </>
  );
}
