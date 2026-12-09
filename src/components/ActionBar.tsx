import type { UiCopy } from '../types/christmas';

interface ActionBarProps {
  visible: boolean;
  isTextFace: boolean;
  inert?: boolean;
  copy: UiCopy;
  closeButtonRef: React.RefObject<HTMLButtonElement | null>;
  onFlip: () => void;
  onClose: () => void;
  isExportingImage: boolean;
  onExportImage: () => void;
  onExportPdf: () => void;
}

export function ActionBar({
  visible,
  isTextFace,
  inert = false,
  copy,
  closeButtonRef,
  onFlip,
  onClose,
  isExportingImage,
  onExportImage,
  onExportPdf,
}: ActionBarProps) {
  if (!visible) return null;

  return (
    <nav
      id="bar"
      className="ce-bar"
      aria-label={copy.letterAria}
      inert={inert || undefined}
    >
      <button id="flip" type="button" className="ce-btn" onClick={onFlip}>
        {isTextFace ? copy.view : copy.read}
      </button>
      <button
        id="export-image"
        type="button"
        className="ce-btn"
        disabled={isExportingImage}
        aria-busy={isExportingImage || undefined}
        aria-describedby="export-image-hint"
        title={copy.exportImageHint}
        onClick={onExportImage}
      >
        {isExportingImage ? copy.exportingImage : copy.exportImage}
      </button>
      <span id="export-image-hint" className="sr-only">
        {copy.exportImageHint}
      </span>
      <button
        id="export-pdf"
        type="button"
        className="ce-btn"
        aria-describedby="export-pdf-hint"
        title={copy.exportPdfHint}
        onClick={onExportPdf}
      >
        {copy.exportPdf}
      </button>
      <span id="export-pdf-hint" className="sr-only">
        {copy.exportPdfHint}
      </span>
      <button
        id="close"
        ref={closeButtonRef}
        type="button"
        className="ce-btn"
        onClick={onClose}
      >
        {copy.close}
      </button>
    </nav>
  );
}
