import type { Lang, LetterData } from '../types/christmas';

export const MAX_SHARE_TOKEN_LENGTH = 16_000;
export const MAX_SHARE_DECOMPRESSED_BYTES = 35_000;

interface CompactSharePayloadV1 {
  v: 1;
  l: Lang;
  t: string;
  to: string;
  b: string;
  f: string;
}

export interface SharedLetterResult {
  lang: Lang;
  letter: LetterData;
}

export interface ShareQueryInfo {
  token: string | null;
  modeReadOnly: boolean;
  paramLang: Lang | null;
}

export interface SocialShareLinks {
  facebook: string;
  telegram: string;
  x: string;
  email: string;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) {
    throw new Error('Invalid base64url characters');
  }
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = (4 - (normalized.length % 4)) % 4;
  const binary = atob(normalized + '='.repeat(padding));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressDeflateRaw(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const stream = new CompressionStream('deflate-raw');
    const bufferPromise = new Response(stream.readable).arrayBuffer();
    const writer = stream.writable.getWriter();
    const writePromise = (async () => {
      await writer.write(new Uint8Array(bytes));
      await writer.close();
    })();
    const [, buffer] = await Promise.all([writePromise, bufferPromise]);
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

async function decompressDeflateRawBounded(
  bytes: Uint8Array,
  maxBytes = MAX_SHARE_DECOMPRESSED_BYTES
): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream is not supported');
  }
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();

  let abortedForLimit = false;
  const writePromise = (async () => {
    try {
      await writer.write(new Uint8Array(bytes));
      await writer.close();
    } catch (err) {
      if (!abortedForLimit) throw err;
    }
  })();

  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        abortedForLimit = true;
        await reader.cancel();
        await writer.abort().catch(() => {});
        throw new Error('Shared payload exceeds size limit');
      }
      chunks.push(value);
    }
    await writePromise;
  } catch (err) {
    await writePromise.catch(() => {});
    throw err;
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

export function isSameAsSampleLetter(
  draft: LetterData,
  sample: LetterData
): boolean {
  return (
    draft.title.trim() === sample.title.trim() &&
    draft.to.trim() === sample.to.trim() &&
    draft.body.trim() === sample.body.trim() &&
    draft.from.trim() === sample.from.trim()
  );
}

export async function encodeSharedLetter(
  lang: Lang,
  letter: LetterData
): Promise<string> {
  const payload: CompactSharePayloadV1 = {
    v: 1,
    l: lang,
    t: letter.title.trim().slice(0, 200),
    to: letter.to.trim().slice(0, 200),
    b: letter.body.trim().slice(0, 20_000),
    f: letter.from.trim().slice(0, 300),
  };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  const compressed = await compressDeflateRaw(jsonBytes);
  if (compressed && compressed.length < jsonBytes.length) {
    return `z1.${bytesToBase64Url(compressed)}`;
  }
  return `u1.${bytesToBase64Url(jsonBytes)}`;
}

export async function decodeSharedLetter(
  token: string | null | undefined
): Promise<SharedLetterResult | null> {
  if (!token || token.length > MAX_SHARE_TOKEN_LENGTH) return null;

  try {
    let jsonText: string;
    if (token.startsWith('z1.')) {
      const rawBytes = base64UrlToBytes(token.slice(3));
      const decompressed = await decompressDeflateRawBounded(rawBytes);
      jsonText = new TextDecoder().decode(decompressed);
    } else if (token.startsWith('u1.')) {
      const rawBytes = base64UrlToBytes(token.slice(3));
      if (rawBytes.byteLength > MAX_SHARE_DECOMPRESSED_BYTES) return null;
      jsonText = new TextDecoder().decode(rawBytes);
    } else {
      return null;
    }

    if (!jsonText || jsonText.length > MAX_SHARE_DECOMPRESSED_BYTES) {
      return null;
    }

    const parsed: unknown = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    if (record.v !== 1) return null;
    if (record.l !== 'ru' && record.l !== 'vi') return null;
    if (typeof record.to !== 'string' || typeof record.b !== 'string') {
      return null;
    }
    if (
      !record.to.trim() ||
      !record.b.trim() ||
      record.to.length > 200 ||
      record.b.length > 20_000
    ) {
      return null;
    }

    const title =
      typeof record.t === 'string' && record.t.length <= 200 ? record.t : '';
    const from =
      typeof record.f === 'string' && record.f.length <= 300 ? record.f : '';

    return {
      lang: record.l,
      letter: {
        title,
        to: record.to,
        body: record.b,
        from,
      },
    };
  } catch {
    return null;
  }
}

export function extractShareQuery(search: string, hash: string): ShareQueryInfo {
  const searchParams = new URLSearchParams(search);
  const hashQuery = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashQuery);

  const token = searchParams.get('l') ?? hashParams.get('l');
  const modeParam = searchParams.get('mode') ?? hashParams.get('mode');
  const langParam = searchParams.get('lang') ?? hashParams.get('lang');

  return {
    token: token && token.trim() ? token.trim() : null,
    modeReadOnly: modeParam === 'read' || Boolean(token && token.trim()),
    paramLang: langParam === 'ru' || langParam === 'vi' ? langParam : null,
  };
}

export function buildShareUrl(
  currentHref: string,
  lang: Lang,
  encodedToken?: string | null
): string {
  const url = new URL(currentHref);
  url.hash = '';
  url.searchParams.delete('l');
  url.searchParams.delete('lang');
  url.searchParams.delete('mode');

  if (encodedToken) {
    url.searchParams.set('l', encodedToken);
  } else {
    url.searchParams.set('lang', lang);
    url.searchParams.set('mode', 'read');
  }
  return url.toString();
}

export function buildSocialShareLinks(
  shareUrl: string,
  title: string
): SocialShareLinks {
  const parsed = new URL(shareUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Share URL must use http or https protocol');
  }

  const cleanUrl = parsed.toString();
  const cleanTitle = title.trim() || 'Merry Christmas';
  const encodedUrl = encodeURIComponent(cleanUrl);
  const encodedTitle = encodeURIComponent(cleanTitle);
  const encodedEmailBody = encodeURIComponent(`${cleanTitle}\n\n${cleanUrl}`);

  return {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
    x: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    email: `mailto:?subject=${encodedTitle}&body=${encodedEmailBody}`,
  };
}
