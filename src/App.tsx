import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionBar } from './components/ActionBar';
import { AmbientBackground } from './components/AmbientBackground';
import { ExportLetterSheet } from './components/ExportLetterSheet';
import { EnvelopeStage } from './components/EnvelopeStage';
import { MagicWandCursor } from './components/MagicWandCursor';
import { Snowfall } from './components/Snowfall';
import { TopBar } from './components/TopBar';

const ShareModal = lazy(() =>
  import('./components/ShareModal').then((mod) => ({ default: mod.ShareModal }))
);
import { SAMPLE_LETTERS, UI_COPY } from './data/christmasContent';
import type { EnvelopeState, Lang, LetterData } from './types/christmas';
import { renderLetterPngBlob } from './utils/exportLetterImage';
import {
  computeCardScaleMetrics,
  computeEnvelopeTilt,
  getLetterStorageKey,
  getScrollEdgeState,
  LANG_STORAGE_KEY,
  parseStoredLang,
  parseStoredLetter,
  tryPersistLang,
  tryPersistLetter,
  type ScrollEdgeState,
} from './utils/letterLogic';
import { decodeSharedLetter, extractShareQuery } from './utils/shareLogic';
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
  const initialShare = useMemo(() => {
    if (typeof window === 'undefined') {
      return { token: null, modeReadOnly: false, paramLang: null };
    }
    return extractShareQuery(window.location.search, window.location.hash);
  }, []);

  const [lang, setLang] = useState<Lang>(
    () => initialShare.paramLang ?? readInitialLang()
  );
  const [letter, setLetter] = useState<LetterData>(() => {
    const startLang = initialShare.paramLang ?? readInitialLang();
    return initialShare.modeReadOnly
      ? SAMPLE_LETTERS[startLang]
      : readLetterForLang(startLang);
  });
  const [isSharedRecipient, setIsSharedRecipient] = useState<boolean>(
    () => initialShare.modeReadOnly
  );
  const [isPreviewReadOnly, setIsPreviewReadOnly] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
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

  const isReadOnly = isSharedRecipient || isPreviewReadOnly;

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

    const topEl = document.querySelector('header.ce-top');
    const barEl = document.getElementById('bar');
    const topClearance = topEl
      ? Math.ceil(topEl.getBoundingClientRect().height) + 12
      : 64;
    const estimatedBarReserve =
      window.innerWidth <= 400 ? 104 : window.innerWidth <= 560 ? 78 : 72;
    const bottomClearance = barEl
      ? Math.ceil(barEl.getBoundingClientRect().height) + 24
      : estimatedBarReserve;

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
      topClearance,
      bottomClearance,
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
      if (isReadOnly || nextLang === lang || busyRef.current || flippingRef.current) {
        return;
      }
      if (stateRef.current === 'reading') {
        await closeEnvelope();
      }
      setLang(nextLang);
      setLetter(readLetterForLang(nextLang));
      announce(UI_COPY[nextLang].langChangedStatus);
      tryPersistLang(window.localStorage, nextLang);
    },
    [announce, closeEnvelope, isReadOnly, lang]
  );

  const handleApplyShareDraft = useCallback(
    (nextLetter: LetterData) => {
      if (isReadOnly) return;
      setLetter(nextLetter);
      const persisted = tryPersistLetter(window.localStorage, lang, nextLetter);
      announce(
        persisted
          ? UI_COPY[lang].letterSavedStatus
          : UI_COPY[lang].letterSavedSessionOnlyStatus
      );
    },
    [announce, isReadOnly, lang]
  );

  const handleResetShareSample = useCallback(() => {
    if (isReadOnly) return;
    const sample = SAMPLE_LETTERS[lang];
    setLetter(sample);
    tryPersistLetter(window.localStorage, lang, sample);
    announce(UI_COPY[lang].resetAppliedStatus);
  }, [announce, isReadOnly, lang]);

  const handlePreviewReadOnly = useCallback(
    (previewLetter: LetterData) => {
      if (isSharedRecipient) return;
      setLetter(previewLetter);
      tryPersistLetter(window.localStorage, lang, previewLetter);
      setIsShareOpen(false);
      setIsPreviewReadOnly(true);
    },
    [isSharedRecipient, lang]
  );

  useEffect(() => {
    if (!initialShare.token) return;
    let cancelled = false;
    void decodeSharedLetter(initialShare.token).then((decoded) => {
      if (cancelled) return;
      if (decoded) {
        setLang(decoded.lang);
        setLetter(decoded.letter);
        setIsSharedRecipient(true);
      } else if (new URLSearchParams(window.location.search).get('mode') !== 'read') {
        setIsSharedRecipient(false);
        const fallbackLang = initialShare.paramLang ?? readInitialLang();
        setLang(fallbackLang);
        setLetter(readLetterForLang(fallbackLang));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [initialShare]);

  const handleExportImage = useCallback(async () => {
    if (exportingRef.current) return;
    exportingRef.current = true;
    setIsExportingImage(true);
    try {
      const imageBlob = await renderLetterPngBlob(letter, lang);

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
      exportingRef.current = false;
      setIsExportingImage(false);
    }
  }, [announce, lang, letter]);

  const handleExportPdf = useCallback(() => {
    window.print();
    announce(UI_COPY[lang].pdfExportStatus);
  }, [announce, lang]);

  const prevEnvelopeStateRef = useRef<EnvelopeState>(envelopeState);

  useEffect(() => {
    const prev = prevEnvelopeStateRef.current;
    prevEnvelopeStateRef.current = envelopeState;
    if (envelopeState === 'reading') {
      measureCard();
    }
    if (prev === 'opening' && envelopeState === 'reading') {
      closeButtonRef.current?.focus({ preventScroll: true });
    } else if (prev === 'closing' && envelopeState === 'closed') {
      hitRef.current?.focus({ preventScroll: true });
    }
  }, [envelopeState, measureCard]);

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
      if (event.key !== 'Escape' || isShareOpen) return;
      void closeEnvelope();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeEnvelope, isShareOpen]);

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
        isReadOnly={isReadOnly}
        isPreviewReadOnly={isPreviewReadOnly}
        inert={isShareOpen}
        onSelectLang={(nextLang) => {
          void handleSelectLang(nextLang);
        }}
        onOpenShare={() => {
          if (!isReadOnly) setIsShareOpen(true);
        }}
        onExitPreview={() => setIsPreviewReadOnly(false)}
      />

      <EnvelopeStage
        state={envelopeState}
        waxPhase={waxPhase}
        isOpen={isOpen}
        isFront={isFront}
        isZoomed={isZoomed}
        isTextFace={isTextFace}
        isTurning={isTurning}
        inert={isShareOpen}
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
        inert={isShareOpen}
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

      {!isReadOnly && isShareOpen ? (
        <Suspense fallback={null}>
          <ShareModal
            open={isShareOpen}
            lang={lang}
            letter={letter}
            copy={copy}
            onClose={() => setIsShareOpen(false)}
            onApplyDraft={handleApplyShareDraft}
            onResetSample={handleResetShareSample}
            onPreviewReadOnly={handlePreviewReadOnly}
            onAnnounce={announce}
          />
        </Suspense>
      ) : null}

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
