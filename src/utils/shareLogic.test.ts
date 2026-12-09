import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildShareUrl,
  buildSocialShareLinks,
  decodeSharedLetter,
  encodeSharedLetter,
  extractShareQuery,
  isSameAsSampleLetter,
} from './shareLogic.ts';

describe('shareLogic encoding and decoding', () => {
  it('round-trips Russian and Vietnamese custom letters losslessly', async () => {
    const viLetter = {
      title: 'Giáng Sinh ấm áp ♡',
      to: 'Gửi người thương,',
      body: 'Chúc anh một mùa Giáng Sinh thật bình an!\n\n[img:kiss]\n\nMãi yêu anh ❤️',
      from: 'Vợ của anh',
    };

    const viToken = await encodeSharedLetter('vi', viLetter);
    assert.ok(viToken.startsWith('z1.') || viToken.startsWith('u1.'));
    const decodedVi = await decodeSharedLetter(viToken);
    assert.deepEqual(decodedVi, { lang: 'vi', letter: viLetter });

    const ruLetter = {
      title: 'С Рождеством!',
      to: 'Дорогому мужу,',
      body: 'Счастливого Рождества и тепла!\n\n[img:tree]',
      from: 'Твоя жена',
    };
    const ruToken = await encodeSharedLetter('ru', ruLetter);
    const decodedRu = await decodeSharedLetter(ruToken);
    assert.deepEqual(decodedRu, { lang: 'ru', letter: ruLetter });
  });

  it('rejects malformed, oversized, or missing-field tokens cleanly', async () => {
    assert.equal(await decodeSharedLetter(null), null);
    assert.equal(await decodeSharedLetter('bad-prefix.abc'), null);
    assert.equal(await decodeSharedLetter('z1.!!!invalid!!!'), null);
    assert.equal(await decodeSharedLetter('u1.' + 'a'.repeat(16_001)), null);

    const emptyBodyPayload = Buffer.from(
      JSON.stringify({ v: 1, l: 'vi', t: 'Hi', to: 'You', b: '   ', f: 'Me' })
    ).toString('base64url');
    assert.equal(await decodeSharedLetter(`u1.${emptyBodyPayload}`), null);

    const badLangPayload = Buffer.from(
      JSON.stringify({ v: 1, l: 'en', t: 'Hi', to: 'You', b: 'Hello', f: 'Me' })
    ).toString('base64url');
    assert.equal(await decodeSharedLetter(`u1.${badLangPayload}`), null);
  });
});

describe('share URLs and query extraction', () => {
  it('builds short read-only sample URLs and private encoded URLs cleanly', () => {
    const sampleUrl = buildShareUrl('https://example.com/heartpost/?foo=1#bar', 'vi');
    assert.equal(sampleUrl, 'https://example.com/heartpost/?foo=1&lang=vi&mode=read');

    const privateUrl = buildShareUrl(
      'https://example.com/heartpost/?lang=ru&mode=read',
      'vi',
      'z1.abcDEF_123'
    );
    assert.equal(privateUrl, 'https://example.com/heartpost/?l=z1.abcDEF_123');
  });

  it('parses read-only mode from query or hash parameters', () => {
    assert.deepEqual(extractShareQuery('?lang=vi&mode=read', ''), {
      token: null,
      modeReadOnly: true,
      paramLang: 'vi',
    });

    assert.deepEqual(extractShareQuery('?l=z1.xyz', ''), {
      token: 'z1.xyz',
      modeReadOnly: true,
      paramLang: null,
    });

    assert.deepEqual(extractShareQuery('', '#l=u1.abc'), {
      token: 'u1.abc',
      modeReadOnly: true,
      paramLang: null,
    });

    assert.deepEqual(extractShareQuery('', ''), {
      token: null,
      modeReadOnly: false,
      paramLang: null,
    });
  });

  it('compares draft letters accurately against sample defaults', () => {
    const sample = {
      title: 'Merry Christmas',
      to: 'My Love,',
      body: 'Warm wishes.',
      from: 'Forever yours',
    };
    assert.equal(
      isSameAsSampleLetter({ ...sample, title: '  Merry Christmas ' }, sample),
      true
    );
    assert.equal(
      isSameAsSampleLetter({ ...sample, body: 'Edited wishes.' }, sample),
      false
    );
  });

  it('builds encoded social share URLs and blocks unsafe protocols', () => {
    const links = buildSocialShareLinks(
      'https://example.com/heartpost/?l=z1.abc',
      'Merry Christmas ♡'
    );
    assert.match(links.facebook, /^https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?u=/);
    assert.match(links.telegram, /^https:\/\/t\.me\/share\/url\?url=/);
    assert.match(links.x, /^https:\/\/twitter\.com\/intent\/tweet\?url=/);
    assert.match(links.email, /^mailto:\?subject=/);

    assert.throws(() =>
      buildSocialShareLinks('javascript:alert(1)', 'XSS')
    );
  });
});
