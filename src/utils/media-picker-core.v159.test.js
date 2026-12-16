// v0.159.0 — `MediaAsset.urls.video` (the playable file of a video; `preview` stays the poster). No DOM.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAsset } from './media-picker-core.js';
import { safeMediaUrl } from './media-url.js';

const safeUrl = (u) => safeMediaUrl(u, { baseURI: 'https://site.test/', protocol: 'https:' });
const raw = (kind, urls) => ({ id: 'a1', kind, status: 'ready', name: 'x', urls: { thumbnail: '/t.jpg', preview: '/p.jpg', ...urls } });
const norm = (r) => normalizeAsset(r, { safeUrl });

describe('MediaAsset.urls.video (v0.159.0)', () => {
  it('a video keeps the safe file URL next to the poster', () => {
    const a = norm(raw('video', { video: '/uploads/videos/a.mp4' }));
    assert.deepEqual(a.urls, { thumbnail: 'https://site.test/t.jpg', preview: 'https://site.test/p.jpg', video: 'https://site.test/uploads/videos/a.mp4' });
  });

  it('absent / unsafe / non-string → no video key (the v0.158 shape)', () => {
    for (const v of [undefined, '', 'javascript:alert(1)', 'data:video/mp4;base64,AAAA', 'blob:https://site.test/x', 5, null, {}]) {
      const a = norm(raw('video', { video: v }));
      assert.equal('video' in a.urls, false, String(v));
      assert.deepEqual(Object.keys(a.urls), ['thumbnail', 'preview']);
    }
  });

  it('image / file ignore it entirely (the shape does not change)', () => {
    for (const kind of ['image', 'file']) {
      const a = norm(raw(kind, { video: '/uploads/videos/a.mp4' }));
      assert.deepEqual(Object.keys(a.urls), ['thumbnail', 'preview'], kind);
    }
  });
});
