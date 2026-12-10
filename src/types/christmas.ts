export type Lang = 'ru' | 'vi';

export type ArtKey = 'wave' | 'kiss' | 'hug' | 'behind' | 'tree';

export interface ArtAsset {
  src: string;
  w: number;
  h: number;
  alt: Record<Lang, string>;
}

export interface LetterData {
  title: string;
  to: string;
  body: string;
  from: string;
}

export type EnvelopeState = 'closed' | 'opening' | 'reading' | 'closing';

export interface UiCopy {
  compose: string;
  hint: string;
  opening: string;
  sealing: string;
  read: string;
  view: string;
  close: string;
  sheetT: string;
  fTitle: string;
  fTo: string;
  fBody: string;
  fFrom: string;
  reset: string;
  cancel: string;
  save: string;
  openAria: string;
  letterAria: string;
  cardAria: string;
  letterBodyAria: string;
  langGroupAria: string;
  artHint: string;
  musicShort: string;
  musicPlayAria: string;
  musicPauseAria: string;
  musicPlayingStatus: string;
  musicPausedStatus: string;
  exportImage: string;
  exportPdf: string;
  exportingImage: string;
  exportImageHint: string;
  exportPdfHint: string;
  skipToContent: string;
  requiredFieldAria: string;
  scrollableHint: string;
  imageExportedStatus: string;
  imageExportFailedStatus: string;
  pdfExportStatus: string;
  envelopeOpenedStatus: string;
  envelopeClosedStatus: string;
  flippedToTextStatus: string;
  flippedToCoverStatus: string;
  letterSavedStatus: string;
  letterSavedSessionOnlyStatus: string;
  sessionOnlyNotice: string;
  dismissNoticeAria: string;
  langChangedStatus: string;
  resetAppliedStatus: string;
  shareBtn: string;
  shareBtnAria: string;
  shareModalTitle: string;
  shareModalCloseAria: string;
  shareLinkLabel: string;
  copyLink: string;
  copiedLink: string;
  copyFailedStatus: string;
  qrTitle: string;
  qrCaption: string;
  downloadQr: string;
  qrSaveHint: string;
  qrDownloadedStatus: string;
  qrSharedStatus: string;
  qrDownloadFailedStatus: string;
  socialTitle: string;
  nativeShare: string;
  applyDraft: string;
  readOnlyLabel: string;
  previewReadOnly: string;
  exitPreview: string;
  shareCustomHint: string;
  shareSampleHint: string;
  shareBodyRequired: string;
}

export type LetterBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'image'; key: ArtKey };

export interface CardScaleMetrics {
  scale: number;
  dx: number;
  dy: number;
}
