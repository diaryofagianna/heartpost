import { useRef } from 'react';
import type { Lang, UiCopy } from '../types/christmas';

interface TopBarProps {
  lang: Lang;
  copy: UiCopy;
  onSelectLang: (nextLang: Lang) => void;
}

export function TopBar({
  lang,
  copy,
  onSelectLang,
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
    <header className="ce-top">
      <h1 className="ce-brand">Merry Christmas</h1>
      <div className="ce-tools">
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
      </div>
    </header>
  );
}
