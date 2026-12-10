import { expect, test } from '@playwright/test';

const SITE_PATH = '/heartpost/';
const AUDIO_PATH = '/heartpost/assets/audio/christmas-music-box.wav';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(SITE_PATH);
});

test('serves the production page and its public music asset under the project path', async ({
  page,
  request,
}) => {
  await expect(page).toHaveTitle(/Merry Christmas/);
  await expect(
    page.getByRole('heading', { name: 'Merry Christmas', exact: true }).first()
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Открыть конверт' })
  ).toBeVisible();

  await expect(page.locator('audio')).toHaveAttribute('src', AUDIO_PATH);
  const audioResponse = await request.get(
    new URL(AUDIO_PATH, page.url()).toString()
  );
  expect(audioResponse.ok()).toBeTruthy();
  expect(audioResponse.headers()['content-type']).toContain('audio');
});

test('switches between Russian and Vietnamese and remembers the choice', async ({
  page,
}) => {
  const vietnameseButton = page.getByRole('button', {
    name: 'Tiếng Việt (VN)',
  });

  await vietnameseButton.click();
  await expect(vietnameseButton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(
    page.getByRole('button', { name: 'Mở phong bì' })
  ).toBeVisible();

  await page.reload();
  await expect(vietnameseButton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
});

test('opens the envelope, flips to the letter, and closes it', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Открыть конверт' }).click();
  await expect(page.locator('#stage')).toHaveAttribute('data-state', 'reading');

  await page.getByRole('button', { name: 'Читать письмо', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Текст рождественского письма' })
  ).toBeVisible();
  await expect(
    page.getByRole('article', { name: 'Рождественское письмо' }).getByText('Любимый мой,', { exact: true })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Закрыть письмо' }).click();
  await expect(page.locator('#stage')).toHaveAttribute('data-state', 'closed');
});

test('tries audible autoplay and starts after the first interaction when blocked while keeping music toggle hidden', async ({
  page,
}) => {
  await expect(page.locator('#music-toggle')).toHaveCount(0);

  const audio = page.locator('audio');
  await expect(audio).toHaveAttribute('autoplay', '');

  // Chromium blocks audible autoplay in a fresh context. A real pointer
  // interaction should unlock the fallback attempt.
  await page.getByRole('button', { name: 'Открыть конверт' }).click();
  await expect
    .poll(() => audio.evaluate((element: HTMLAudioElement) => !element.paused))
    .toBe(true);
  expect(
    await audio.evaluate((element: HTMLAudioElement) => element.volume)
  ).toBeCloseTo(0.45);
});

test('downloads the full letter as a visible PNG image', async ({ page }) => {
  await page.getByRole('button', { name: 'Открыть конверт' }).click();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PNG', exact: true }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe('heartpost-letter-ru.png');
  const downloadPath = await download.path();
  expect(downloadPath).toBeTruthy();

  const { readFile, stat } = await import('node:fs/promises');
  const fileStats = await stat(downloadPath!);
  expect(fileStats.size).toBeGreaterThan(10_000);

  // Verify the PNG includes the letter's text/ornament rather than a blank
  // paper-colored canvas. The export sheet is an approximately 860px page.
  const pngBase64 = (await readFile(downloadPath!)).toString('base64');
  const imageMetrics = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();

    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not inspect exported PNG pixels.');

    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let nonPaperPixels = 0;
    const background = [255, 248, 232];
    for (let index = 0; index < pixels.length; index += 4) {
      const distance =
        Math.abs(pixels[index] - background[0]) +
        Math.abs(pixels[index + 1] - background[1]) +
        Math.abs(pixels[index + 2] - background[2]);
      if (distance > 24) nonPaperPixels += 1;
    }

    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      nonPaperPixels,
    };
  }, pngBase64);

  expect(imageMetrics.width).toBeGreaterThan(1_000);
  expect(imageMetrics.height).toBeGreaterThan(800);
  expect(imageMetrics.nonPaperPixels).toBeGreaterThan(5_000);
});

test('opens the PDF print flow and provides a print-only full-letter layout', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Открыть конверт' }).click();
  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.printRequested = 'true';
    };
  });

  await page.getByRole('button', { name: 'PDF', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-print-requested',
    'true'
  );

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.ce-canvas')).toHaveCSS('display', 'none');
  await expect(page.getByTestId('export-letter-sheet')).toBeVisible();
  await expect(page.getByTestId('export-letter-sheet')).toContainText(
    'Моему любимому мужу,'
  );
});

test('supports mobile and ultra-small viewports (320x568, 360x800, 390x844) without horizontal overflow', async ({
  page,
}) => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 360, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto(SITE_PATH);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    const topBarHeight = await page.locator('header.ce-top').evaluate((el) => el.getBoundingClientRect().height);
    expect(topBarHeight).toBeLessThanOrEqual(68);

    await page.getByRole('button', { name: 'Открыть конверт' }).click();
    await expect(page.locator('#stage')).toHaveAttribute('data-state', 'reading');

    await page.getByRole('button', { name: 'Читать письмо', exact: true }).click();
    await expect(
      page.getByRole('region', { name: 'Текст рождественского письма' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Закрыть письмо' }).click();
    await expect(page.locator('#stage')).toHaveAttribute('data-state', 'closed');
  }
});

test('supports keyboard arrow navigation on language switcher and Escape to close envelope', async ({
  page,
}) => {
  const ruButton = page.getByRole('button', { name: 'Русский (RU)' });
  const viButton = page.getByRole('button', { name: 'Tiếng Việt (VN)' });

  await ruButton.focus();
  await page.keyboard.press('ArrowRight');
  await expect(viButton).toHaveAttribute('aria-pressed', 'true');
  await expect(viButton).toBeFocused();

  await page.keyboard.press('ArrowLeft');
  await expect(ruButton).toHaveAttribute('aria-pressed', 'true');
  await expect(ruButton).toBeFocused();

  await page.getByRole('button', { name: 'Открыть конверт' }).click();
  await expect(page.locator('#stage')).toHaveAttribute('data-state', 'reading');
  await page.keyboard.press('Escape');
  await expect(page.locator('#stage')).toHaveAttribute('data-state', 'closed');
});

test('opens Vietnamese letter with illustrations and exports PNG/PDF', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Tiếng Việt (VN)' }).click();

  await page.getByRole('button', { name: 'Mở phong bì' }).click();
  await expect(page.locator('#stage')).toHaveAttribute('data-state', 'reading');

  await page.getByRole('button', { name: 'Đọc thư', exact: true }).click();
  const bodyRegion = page.getByRole('region', { name: 'Nội dung thư Giáng sinh' });
  await expect(bodyRegion).toBeVisible();
  await expect(bodyRegion.locator('img.ce-art')).toHaveCount(5);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Ảnh PNG', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('heartpost-letter-vi.png');

  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.printRequestedVi = 'true';
    };
  });
  await page.getByRole('button', { name: 'Lưu PDF', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-print-requested-vi',
    'true'
  );
});

test('runs animations and magic wand cursor under normal motion preferences and passes core accessibility invariants', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(SITE_PATH);

  await expect(page.getByTestId('snowfall-canvas')).toHaveAttribute(
    'data-motion',
    'active'
  );

  await page.mouse.move(240, 240);
  await page.mouse.move(320, 280);
  await expect(page.getByTestId('magic-wand-cursor')).toHaveClass(/is-visible/);

  // Verify core accessibility invariants: main landmark, named buttons, loaded images
  await expect(page.getByRole('main')).toBeVisible();
  const brokenImageCount = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs.filter((img) => img.complete && img.naturalWidth === 0).length;
  });
  expect(brokenImageCount).toBe(0);

  await page.getByRole('button', { name: 'Открыть конверт' }).click();
  await expect(page.locator('#stage')).toHaveAttribute('data-state', 'reading', {
    timeout: 10_000,
  });

  await page.getByRole('button', { name: 'Читать письмо', exact: true }).click();
  const paper = page.locator('.ce-paper');
  await expect(paper).toHaveAttribute('data-typewriter', 'typing');
  await expect(page.locator('.ce-tw-caret')).toBeVisible();

  // Clicking the letter paper finishes typing immediately
  await paper.click();
  await expect(paper).toHaveAttribute('data-typewriter', 'complete');
  await expect(page.locator('.ce-tw-caret')).toHaveCount(0);
});

test('downloads the QR code as a valid PNG when native file sharing is unavailable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => false,
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: undefined,
    });
  });
  await page.reload();
  await page.getByRole('button', { name: 'Tiếng Việt (VN)' }).click();

  await page.getByRole('button', { name: /Chia sẻ/i }).click();
  const dialog = page.getByRole('dialog');
  const qrImage = dialog.getByRole('img', { name: 'Mã QR mở thiệp' });
  await expect(qrImage).toHaveAttribute('src', /^data:image\/png;base64,/);

  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Tải mã QR' }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe('heartpost-qr-vi.png');
  const downloadPath = await download.path();
  expect(downloadPath).toBeTruthy();

  const { readFile, stat } = await import('node:fs/promises');
  const fileStats = await stat(downloadPath!);
  expect(fileStats.size).toBeGreaterThan(1_000);
  const png = await readFile(downloadPath!);
  expect(png.subarray(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  );
});

test('uses native file sharing to make the QR image saveable on mobile browsers', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: (data: ShareData) => Boolean(data.files?.length),
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        const file = data.files?.[0];
        (window as Window & {
          __sharedQr?: { name: string; type: string; size: number };
        }).__sharedQr = {
          name: file?.name ?? '',
          type: file?.type ?? '',
          size: file?.size ?? 0,
        };
      },
    });
  });
  await page.reload();
  await page.getByRole('button', { name: 'Tiếng Việt (VN)' }).click();

  await page.getByRole('button', { name: /Chia sẻ/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('img', { name: 'Mã QR mở thiệp' })
  ).toBeVisible();

  await dialog.getByRole('button', { name: 'Tải mã QR' }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as Window & {
            __sharedQr?: { name: string; type: string; size: number };
          }).__sharedQr ?? null
      )
    )
    .toMatchObject({
      name: 'heartpost-qr-vi.png',
      type: 'image/png',
    });
  const sharedQr = await page.evaluate(
    () =>
      (window as Window & {
        __sharedQr?: { name: string; type: string; size: number };
      }).__sharedQr
  );
  expect(sharedQr?.size).toBeGreaterThan(1_000);
});

test('creates a private share link with QR code and opens in recipient read-only mode', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Tiếng Việt (VN)' }).click();
  await page.getByRole('button', { name: /Chia sẻ/i }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  await dialog.getByRole('textbox').nth(1).fill('Gửi người thương,');
  await dialog.locator('textarea').fill('Giáng Sinh bình an và ấm áp nhé!\n\n[img:hug]');

  const shareUrlInput = dialog.locator('#ce-share-url');
  await expect(shareUrlInput).toHaveValue(/\?l=(z1|u1)\./);

  const qrImage = dialog.getByRole('img', { name: 'Mã QR mở thiệp' });
  await expect(qrImage).toBeVisible();
  await expect(qrImage).toHaveAttribute('src', /^data:image\/png;base64,/);

  await expect(dialog.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
    'href',
    /^https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?u=/
  );
  await expect(dialog.getByRole('link', { name: 'Telegram' })).toHaveAttribute(
    'href',
    /^https:\/\/t\.me\/share\/url\?url=/
  );

  const privateUrl = await shareUrlInput.inputValue();
  await page.goto(privateUrl);

  // Recipient read-only mode hides compose/share and language switcher controls
  await expect(page.getByRole('button', { name: /Chia sẻ/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Русский (RU)' })).toHaveCount(0);
  await expect(page.getByText('Thư riêng · Chỉ đọc')).toBeVisible();

  await page.getByRole('button', { name: 'Mở phong bì' }).click();
  await page.getByRole('button', { name: 'Đọc thư', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Nội dung thư Giáng sinh' })).toContainText(
    'Giáng Sinh bình an và ấm áp nhé!'
  );
});

