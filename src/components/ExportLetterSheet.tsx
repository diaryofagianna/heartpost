import { forwardRef } from 'react';
import { ART_ASSETS, SCENE_IMAGES } from '../data/christmasContent';
import type { Lang, LetterData } from '../types/christmas';
import { detectLetterLang, parseLetterBody } from '../utils/letterLogic';

interface ExportLetterSheetProps {
  letter: LetterData;
  lang: Lang;
}

export const ExportLetterSheet = forwardRef<
  HTMLDivElement,
  ExportLetterSheetProps
>(function ExportLetterSheet({ letter, lang }, ref) {
  const blocks = parseLetterBody(letter.body);
  const letterLang = detectLetterLang(letter.body);

  return (
    <div
      ref={ref}
      className="ce-export-sheet"
      lang={letterLang}
      aria-hidden="true"
      inert
      data-testid="export-letter-sheet"
    >
      <div className="ce-export-ornament" aria-hidden="true">
        <img src={SCENE_IMAGES.bow} alt="" width={96} height={64} />
      </div>
      <h1 className="ce-export-title">{letter.title || 'Merry Christmas'}</h1>
      <p className="ce-export-to">{letter.to}</p>
      <div className="ce-export-body">
        {blocks.map((block, index) => {
          if (block.type === 'image') {
            const asset = ART_ASSETS[block.key];
            return (
              <img
                key={`art-${block.key}-${index}`}
                className="ce-export-art"
                src={asset.src}
                width={asset.w}
                height={asset.h}
                alt={asset.alt[lang]}
              />
            );
          }
          return <p key={`p-${index}`}>{block.text}</p>;
        })}
      </div>
      {letter.from ? <p className="ce-export-from">{letter.from}</p> : null}
      <div className="ce-export-footer" aria-hidden="true">♡</div>
    </div>
  );
});
