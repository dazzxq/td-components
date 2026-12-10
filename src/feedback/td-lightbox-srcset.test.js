import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeItem, parseSrcset } from './td-lightbox.js';

function withLocation(fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'location');
  const prev = globalThis.location;
  Object.defineProperty(globalThis, 'location', { value: new URL('https://site.example/'), configurable: true, writable: true });
  try { fn(); } finally {
    if (had) Object.defineProperty(globalThis, 'location', { value: prev, configurable: true, writable: true });
    else delete globalThis.location;
  }
}
const allow = () => true;
const base = { src: 'https://cdn.example/a.jpg' };

test('normalizeItem keeps srcset / sizes only as non-blank strings (trimmed)', () => {
  withLocation(() => {
  const it = normalizeItem({ ...base, srcset: ' a-480.webp 480w, a-1200.webp 1200w ', sizes: ' 100vw ' }, allow);
  assert.equal(it.srcset, 'https://site.example/a-480.webp 480w, https://site.example/a-1200.webp 1200w');
  assert.equal(it.sizes, '100vw');
  });
});

test('normalizeItem drops non-string / blank srcset and sizes; sizes needs srcset', () => {
  withLocation(() => {
  for (const bad of [undefined, null, 5, {}, [], '', '   ']) {
    const it = normalizeItem({ ...base, srcset: bad, sizes: bad }, allow);
    assert.ok(!('srcset' in it) && !('sizes' in it), String(bad));
  }
  const noSet = normalizeItem({ ...base, sizes: '100vw' }, allow);
  assert.ok(!('sizes' in noSet));
  const blankSizes = normalizeItem({ ...base, srcset: 'a.webp 1w', sizes: 7 }, allow);
  assert.equal(blankSizes.srcset, 'https://site.example/a.webp 1w');
  assert.ok(!('sizes' in blankSizes));
  });
});

test('normalizeItem: video items and plain strings carry no srcset', () => {
  withLocation(() => {
  assert.ok(!('srcset' in normalizeItem({ ...base, type: 'video', srcset: 'a.webp 1w' }, allow)));
  assert.ok(!('srcset' in normalizeItem('https://cdn.example/a.jpg', allow)));
  });
});

test('srcset candidates go through isAllowedUrl; one rejected candidate drops the whole srcset (src kept)', () => {
  withLocation(() => {
    const seen = [];
    const policy = (url) => { seen.push(url); return !url.includes('evil.example'); };
    const bad = normalizeItem({ ...base, srcset: 'a.webp 1x, https://evil.example/b.webp 2x' }, policy);
    assert.ok(bad && !('srcset' in bad) && !('sizes' in bad));
    assert.equal(bad.src, 'https://cdn.example/a.jpg');
    assert.ok(seen.includes('https://evil.example/b.webp'));
    const none = normalizeItem({ ...base, srcset: ', ,', sizes: '100vw' }, allow);
    assert.ok(!('srcset' in none) && !('sizes' in none));
  });
});

test('parseSrcset: commas in URLs, trailing commas, parenthesised descriptors', () => {
  assert.deepEqual(parseSrcset('a,b.jpg 1x, c.jpg 2x'), [{ url: 'a,b.jpg', desc: '1x' }, { url: 'c.jpg', desc: '2x' }]);
  assert.deepEqual(parseSrcset('a.jpg, b.jpg 480w'), [{ url: 'a.jpg', desc: '' }, { url: 'b.jpg', desc: '480w' }]);
  assert.deepEqual(parseSrcset('  x.jpg   (1, 2) 3x  ,y.jpg'), [{ url: 'x.jpg', desc: '(1, 2) 3x' }, { url: 'y.jpg', desc: '' }]);
});
