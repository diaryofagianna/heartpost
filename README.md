# heartpost

A small, interactive Christmas letter experience with a bilingual Russian and Vietnamese interface. Open the illustrated envelope, turn the card, and read the holiday message.

## Features

- **Interactive envelope and card** — open and close the envelope with an animated wax seal, zoom into the letter, and flip between the cover and the message.
- **Russian and Vietnamese** — switch the interface language (`RU` / `VN`); the selected language is remembered in the browser.
- **Hand-drawn illustrations** — illustrated couple and holiday scenes embedded directly inside the letter.
- **Winter atmosphere** — continuous animated snowfall (even while reading), a star-tipped magic wand cursor with trailing fairy dust, soft ambient backgrounds, and Christmas music-box audio that attempts autoplay with a first-interaction fallback.
- **Exportable letters** — download the complete illustrated letter as a PNG or open a print-ready A4 layout and save it as PDF.
- **Accessible interactions** — keyboard support, focus management, screen-reader announcements, and reduced-motion preferences.

## Getting started

### Requirements

- Node.js supported by Vite 8 (Node.js 20.19+ or 22.12+ recommended).
- npm.

### Install dependencies

```bash
npm install
```

### Start the development server

```bash
npm run dev
```

Vite prints the local development URL in the terminal.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm test` | Run the unit tests with Node's test runner through `tsx`. |
| `npm run test:e2e` | Run Chromium browser tests against the production preview. |
| `npm run lint` | Run the TypeScript type check (`tsc --noEmit`). |
| `npm run build` | Create the production build in `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run check` | Run the type check, unit tests, and production build in sequence. |

## Letter illustrations & data

Supported inline illustration tokens (`[img:kiss]`, `[img:behind]`, `[img:hug]`, `[img:wave]`, `[img:tree]`) are rendered between paragraphs inside the letter and in PNG/PDF exports. Separate paragraphs with a blank line; single line breaks stay within the same paragraph.

The selected interface language (`ru` or `vi`) and any cached letter state are stored in the browser's `localStorage`, local to that browser profile and device.

The app attempts to autoplay the Christmas music-box loop when the page loads. Browsers commonly block audible autoplay before a user gesture; when that happens, playback starts automatically on the first pointer or keyboard interaction.

On fine-pointer desktop devices, the cursor turns into a star-tipped magic wand with a trailing fairy-dust canvas. When `prefers-reduced-motion: reduce` is enabled, both the dust trail and the custom wand cursor are disabled so the standard system cursor remains active.

Open the envelope to reveal the **PNG** and **PDF** actions. PNG downloads the full letter, including illustrations. PDF opens the browser's print dialog with a dedicated A4 layout; choose **Save as PDF** in that dialog. The PDF contains selectable text and the letter illustrations.

## Project structure

```text
heartpost/
├── public/
│   └── assets/
│       └── audio/          # Original synthesized holiday music-box loop (.wav)
├── src/
│   ├── assets/images/      # Envelope, card, and illustration artwork
│   ├── components/         # Envelope, editor, controls, background, snowfall, and wand cursor
│   ├── data/               # Sample letters, UI copy, and asset mappings
│   ├── types/              # Shared TypeScript types
│   ├── utils/              # Letter, snowfall, wax seal, export, and magic wand logic
│   ├── App.tsx
│   └── index.css
├── index.html
├── LICENSE
├── package.json
└── vite.config.ts
```

## Production build

```bash
npm run check
npm run preview
```

For GitHub Pages project-site builds, set `GITHUB_PAGES=true` so Vite uses the `/heartpost/` base path:

```bash
GITHUB_PAGES=true npm run check
```

The production-ready static files are written to `dist/`.

## Deployment

The live site is published to [GitHub Pages](https://diaryofagianna.github.io/heartpost/) from the `main` branch using GitHub Actions.

The deployment workflow:

1. Installs locked dependencies with `npm ci` on Node.js 22.
2. Runs `GITHUB_PAGES=true npm run check` (TypeScript check, unit tests, and Vite production build).
3. Installs Chromium and runs the Playwright end-to-end suite against the production preview.
4. Uploads only the generated `dist/` directory as the Pages artifact.
5. Deploys that artifact to GitHub Pages.
6. Runs the same browser suite against the published GitHub Pages URL.

The workflow is defined in `.github/workflows/deploy.yml`, and pull-request checks run in `.github/workflows/quality.yml`.

## License & Asset Rights

- **Source code**: Licensed under the MIT License (see [`LICENSE`](LICENSE)).
- **Media assets**:

| Asset | Files | Rights / Origin |
| --- | --- | --- |
| Envelope artwork | `src/assets/images/envelope-closed.png`, `envelope-open.png` | `diaryofagianna` (Owner-confirmed, all rights reserved) |
| Card cover | `src/assets/images/card-cover.png` | `diaryofagianna` (Owner-confirmed, all rights reserved) |
| Couple illustrations | `src/assets/images/kiss.png`, `hug.png`, `behind.png`, `wave.png` | `diaryofagianna` (Owner-confirmed, all rights reserved) |
| UI illustrations | `src/assets/images/bow.png`, `tree.png` | `diaryofagianna` (Owner-confirmed, all rights reserved) |
| Background music | `public/assets/audio/christmas-music-box.wav` | Original synthesized holiday music-box loop for `heartpost` (CC0 1.0 / MIT; replaces the earlier third-party MP3 recording) |

