import { useEffect, useId, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Eye,
  Mail,
  RotateCcw,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { SAMPLE_LETTERS } from '../data/christmasContent';
import type { Lang, LetterData, UiCopy } from '../types/christmas';
import { normalizeLetterDraft } from '../utils/letterLogic';
import {
  buildShareUrl,
  buildSocialShareLinks,
  encodeSharedLetter,
  isSameAsSampleLetter,
} from '../utils/shareLogic';

function qrDataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:image\/png;base64,([a-z\d+/=]+)$/i.exec(dataUrl);
  if (!match) throw new Error('Invalid QR code image data');

  const binary = window.atob(match[1]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: 'image/png' });
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    error.name === 'AbortError'
  );
}

interface ShareModalProps {
  open: boolean;
  lang: Lang;
  letter: LetterData;
  copy: UiCopy;
  onClose: () => void;
  onApplyDraft: (nextLetter: LetterData) => void;
  onResetSample: () => void;
  onPreviewReadOnly: (previewLetter: LetterData) => void;
  onAnnounce: (message: string) => void;
}

export function ShareModal({
  open,
  lang,
  letter,
  copy,
  onClose,
  onApplyDraft,
  onResetSample,
  onPreviewReadOnly,
  onAnnounce,
}: ShareModalProps) {
  const titleId = useId();
  const [draft, setDraft] = useState<LetterData>(letter);
  const [shareUrl, setShareUrl] = useState('');
  const [isCustomShare, setIsCustomShare] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [validationError, setValidationError] = useState('');

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const shareInputRef = useRef<HTMLInputElement | null>(null);
  const previousOpenRef = useRef(false);

  useEffect(() => {
    if (open && !previousOpenRef.current) {
      setDraft(letter);
      setCopied(false);
      setValidationError('');
      window.requestAnimationFrame(() => {
        closeButtonRef.current?.focus({ preventScroll: true });
      });
    }
    previousOpenRef.current = open;
  }, [open, letter]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, onClose]);

  const normalizedDraft = useMemo(() => normalizeLetterDraft(draft), [draft]);

  useEffect(() => {
    if (!open) return;
    if (!normalizedDraft) {
      setShareUrl('');
      setIsCustomShare(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const sample = SAMPLE_LETTERS[lang];
      const sameAsSample = isSameAsSampleLetter(normalizedDraft, sample);
      let nextUrl = '';
      if (sameAsSample) {
        nextUrl = buildShareUrl(window.location.href, lang, null);
      } else {
        const token = await encodeSharedLetter(lang, normalizedDraft);
        nextUrl = buildShareUrl(window.location.href, lang, token);
      }
      if (!cancelled) {
        setIsCustomShare(!sameAsSample);
        setShareUrl(nextUrl);
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, normalizedDraft, lang]);

  useEffect(() => {
    if (!open || !shareUrl) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 440,
      margin: 2,
      errorCorrectionLevel: shareUrl.length > 900 ? 'L' : 'M',
      color: {
        dark: '#2a2321',
        light: '#fff8e8',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [open, shareUrl]);

  const socialLinks = useMemo(() => {
    if (!shareUrl) return null;
    try {
      const displayTitle =
        normalizedDraft?.title || letter.title || 'Merry Christmas';
      return buildSocialShareLinks(shareUrl, displayTitle);
    } catch {
      return null;
    }
  }, [shareUrl, normalizedDraft, letter.title]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  if (!open) return null;

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = shareInputRef.current;
        if (!input) throw new Error('Copy input unavailable');
        input.select();
        document.execCommand('copy');
      }
      setCopied(true);
      onAnnounce(copy.copiedLink);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      onAnnounce(copy.copyFailedStatus);
      shareInputRef.current?.select();
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !canNativeShare) return;
    try {
      await navigator.share({
        title: normalizedDraft?.title || 'Merry Christmas',
        text: normalizedDraft?.to || '',
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleDownloadQr = async () => {
    if (!qrDataUrl) return;

    try {
      const fileName = `heartpost-qr-${lang}.png`;
      const qrBlob = qrDataUrlToBlob(qrDataUrl);
      const qrFile = new File([qrBlob], fileName, { type: 'image/png' });

      // iOS Safari and other file-sharing browsers can save the image through
      // the native share sheet (for example, Share > Save Image).
      if (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function'
      ) {
        try {
          if (navigator.canShare({ files: [qrFile] })) {
            await navigator.share({ title: copy.qrTitle, files: [qrFile] });
            onAnnounce(copy.qrSharedStatus);
            return;
          }
        } catch (error) {
          if (isAbortError(error)) return;
          // If native sharing fails, fall through to the regular PNG download.
        }
      }

      // Blob URLs are more reliable than downloading a data: URL directly.
      const objectUrl = URL.createObjectURL(qrBlob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      onAnnounce(copy.qrDownloadedStatus);
    } catch {
      onAnnounce(copy.qrDownloadFailedStatus);
    }
  };

  const handleApply = () => {
    if (!normalizedDraft) {
      setValidationError(copy.shareBodyRequired);
      return;
    }
    setValidationError('');
    onApplyDraft(normalizedDraft);
  };

  const handleReset = () => {
    setValidationError('');
    setDraft(SAMPLE_LETTERS[lang]);
    onResetSample();
  };

  const handlePreview = () => {
    if (!normalizedDraft) {
      setValidationError(copy.shareBodyRequired);
      return;
    }
    setValidationError('');
    onPreviewReadOnly(normalizedDraft);
  };

  return (
    <div
      className="ce-sheet"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="ce-panel ce-share-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="ce-share-head">
          <h2 id={titleId}>{copy.shareModalTitle}</h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="ce-icon-close"
            aria-label={copy.shareModalCloseAria}
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="ce-share-grid">
          <div className="ce-share-form">
            <label>
              <span>{copy.fTitle}</span>
              <input
                type="text"
                maxLength={200}
                value={draft.title}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, title: event.target.value }))
                }
              />
            </label>

            <label>
              <span>
                {copy.fTo}{' '}
                <abbr className="ce-req" title={copy.requiredFieldAria}>
                  *
                </abbr>
              </span>
              <input
                type="text"
                maxLength={200}
                aria-invalid={!draft.to.trim() || undefined}
                value={draft.to}
                onChange={(event) => {
                  setValidationError('');
                  setDraft((prev) => ({ ...prev, to: event.target.value }));
                }}
              />
            </label>

            <label>
              <span>
                {copy.fBody}{' '}
                <abbr className="ce-req" title={copy.requiredFieldAria}>
                  *
                </abbr>
              </span>
              <textarea
                rows={5}
                maxLength={20000}
                aria-invalid={!draft.body.trim() || undefined}
                value={draft.body}
                onChange={(event) => {
                  setValidationError('');
                  setDraft((prev) => ({ ...prev, body: event.target.value }));
                }}
              />
              <span className="ce-art-hint">{copy.artHint}</span>
            </label>

            <label>
              <span>{copy.fFrom}</span>
              <input
                type="text"
                maxLength={300}
                value={draft.from}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, from: event.target.value }))
                }
              />
            </label>

            {validationError ? (
              <p className="ce-error" role="alert">
                {validationError}
              </p>
            ) : null}

            <div className="ce-share-form-actions">
              <button type="button" className="ce-ghost" onClick={handleReset}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>{copy.reset}</span>
              </button>
              <button type="button" className="ce-btn" onClick={handleApply}>
                {copy.applyDraft}
              </button>
              <button
                type="button"
                className="ce-btn ce-btn-primary"
                onClick={handlePreview}
              >
                <Eye size={15} aria-hidden="true" />
                <span>{copy.previewReadOnly}</span>
              </button>
            </div>
          </div>

          <div className="ce-share-side">
            <div className="ce-share-box">
              <label className="ce-share-link-label" htmlFor="ce-share-url">
                {copy.shareLinkLabel}
              </label>
              <div className="ce-share-link-row">
                <input
                  id="ce-share-url"
                  ref={shareInputRef}
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(event) => event.currentTarget.select()}
                />
                <button
                  type="button"
                  className="ce-btn ce-btn-primary"
                  disabled={!shareUrl}
                  onClick={() => {
                    void handleCopy();
                  }}
                >
                  {copied ? (
                    <Check size={15} aria-hidden="true" />
                  ) : (
                    <Copy size={15} aria-hidden="true" />
                  )}
                  <span>{copied ? copy.copiedLink : copy.copyLink}</span>
                </button>
              </div>
              <p className="ce-art-hint">
                {isCustomShare ? copy.shareCustomHint : copy.shareSampleHint}
              </p>
            </div>

            <div className="ce-share-box ce-qr-box">
              <h3>{copy.qrTitle}</h3>
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={copy.qrTitle}
                  className="ce-qr-img"
                  width={184}
                  height={184}
                />
              ) : (
                <div className="ce-qr-placeholder" aria-hidden="true" />
              )}
              <p className="ce-art-hint">{copy.qrCaption}</p>
              <button
                type="button"
                className="ce-btn"
                disabled={!qrDataUrl}
                onClick={handleDownloadQr}
              >
                <Download size={15} aria-hidden="true" />
                <span>{copy.downloadQr}</span>
              </button>
              <p className="ce-art-hint">{copy.qrSaveHint}</p>
            </div>

            <div className="ce-share-box">
              <h3>{copy.socialTitle}</h3>
              <div className="ce-social-row">
                {canNativeShare ? (
                  <button
                    type="button"
                    className="ce-btn ce-btn-primary"
                    disabled={!shareUrl}
                    onClick={() => {
                      void handleNativeShare();
                    }}
                  >
                    <Share2 size={15} aria-hidden="true" />
                    <span>{copy.nativeShare}</span>
                  </button>
                ) : null}
                {socialLinks ? (
                  <>
                    <a
                      className="ce-btn ce-social-link"
                      href={socialLinks.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Facebook
                    </a>
                    <a
                      className="ce-btn ce-social-link"
                      href={socialLinks.telegram}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Send size={14} aria-hidden="true" />
                      <span>Telegram</span>
                    </a>
                    <a
                      className="ce-btn ce-social-link"
                      href={socialLinks.x}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      X
                    </a>
                    <a className="ce-btn ce-social-link" href={socialLinks.email}>
                      <Mail size={14} aria-hidden="true" />
                      <span>Email</span>
                    </a>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
