import { useRef } from 'react';
import { Share2 } from 'lucide-react';
import type { Lang, UiCopy } from '../types/christmas';

interface TopBarProps {
  lang: Lang;
  copy: UiCopy;
  isReadOnly: boolean;
  isPreviewReadOnly: boolean;
  inert?: boolean;
  onSelectLang: (nextLang: Lang) => void;
  onOpenShare: () => void;
  onExitPreview: () => void;
}

export function TopBar({
  lang,
  copy,
  isReadOnly,
  isPreviewReadOnly,
  inert = false,
  onSelectLang,
  onOpenShare,
  onExitPreview,
}: TopBarProps) {
  const ruButtonRef = useRef<HTMLButtonElement | null>(null);
  const viButtonRef = useRef<HTMLButtonElement | null>(null);

  const handleLangKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const nextLang: Lang = event.key === 'ArrowRight' ? 'vi' : 'ru';
    if (nextLang !== lang) {
      onSelectLang(nextLang);
    }
    const targetRef = nextLang === 'ru' ? ruButtonRef : viButtonRef;
    targetRef.current?.focus();
  };

  return (
    <header className="ce-top" inert={inert || undefined}>
      <h1 className="ce-brand">Merry Christmas</h1>
      <div className="ce-tools">
        {isReadOnly ? (
          <div className="ce-readonly-bar">
            <span className="ce-readonly-label">{copy.readOnlyLabel}</span>
            {isPreviewReadOnly ? (
              <button
                type="button"
                className="ce-ghost ce-exit-preview"
                onClick={onExitPreview}
              >
                {copy.exitPreview}
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <button
              type="button"
              className="ce-btn ce-share-btn"
              aria-label={copy.shareBtnAria}
              title={copy.shareBtnAria}
              onClick={onOpenShare}
            >
              <Share2 size={16} aria-hidden="true" />
              <span className="ce-share-label">{copy.shareBtn}</span>
            </button>
            <div
              className="ce-lang"
              role="group"
              aria-label={copy.langGroupAria}
              onKeyDown={handleLangKeyDown}
            >
              <button
                ref={ruButtonRef}
                type="button"
                data-l="ru"
                lang="ru"
                title="Русский (RU)"
                aria-label="Русский (RU)"
                aria-pressed={lang === 'ru'}
                onClick={() => onSelectLang('ru')}
              >
                RU
              </button>
              <button
                ref={viButtonRef}
                type="button"
                data-l="vi"
                lang="vi"
                title="Tiếng Việt (VN)"
                aria-label="Tiếng Việt (VN)"
                aria-pressed={lang === 'vi'}
                onClick={() => onSelectLang('vi')}
              >
                VN
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
