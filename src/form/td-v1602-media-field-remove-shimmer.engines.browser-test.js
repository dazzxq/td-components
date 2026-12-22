import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';

// v0.160.2 — td-media-field: after "Gỡ" / setSelection(null) the empty frame must not keep the thumb skeleton shimmer.
// PreviewThumbs.sync() released the image that left the host but left data-td-thumb-cell on the reused __open button;
// without is-thumb-loaded / is-thumb-failed that cell matched the skeleton rule forever. A cell that gets a new image
// must be adopted again.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

await import('./td-media-field.js');
await import('./td-media-gallery.js');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 4000, what = 'condition') {
  const t0 = performance.now();
  for (;;) {
    let v;
    try { v = fn(); } catch { v = false; }
    if (v) return v;
    if (performance.now() - t0 > ms) throw new Error(`timeout: ${what}`);
    await wait(10);
  }
}
const box = document.createElement('div');
document.body.appendChild(box);
let n = 0;
const fresh = (p) => `/test/fixtures/${p}.svg?v1602-${n++}`;

function field(attrs = {}, { spacer = 0 } = {}) {
  if (spacer) {
    const s = document.createElement('div');
    s.setAttribute('aria-hidden', 'true');
    box.appendChild(s);
    s.style.height = `${spacer}px`;
  }
  const el = document.createElement('td-media-field');
  for (const [k, v] of Object.entries({ name: 'f', label: 'Logo', ...attrs })) if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  box.appendChild(el);
  return el;
}
const img = (el) => el.querySelector('img.td-media-field__img');
const open = (el) => el.querySelector('button.td-media-field__open');
const cells = (el) => [...el.querySelectorAll('[data-td-thumb-cell]')];
/** the shimmer is the ::before of a thumb cell that is neither loaded nor failed */
const shimmer = (el) => getComputedStyle(open(el), '::before').animationName;
function expectNoShimmer(el) {
  expect(img(el), 'no img in the empty frame').to.equal(null);
  expect(cells(el).filter((c) => !c.querySelector('img')), 'no image-less thumb cell').to.deep.equal([]);
  expect(shimmer(el), 'no skeleton animation').to.equal('none');
}

afterEach(() => {
  box.replaceChildren();
  window.scrollTo(0, 0);
});

describe('v0.160.2 td-media-field — remove / clear does not leave the skeleton shimmer', () => {
  before(async () => { await setViewport({ width: 1280, height: 800 }); });

  it('loaded preview, then the remove button: the frame is empty and still', async () => {
    const el = field({ value: '7', 'preview-src': fresh(1) });
    await until(() => open(el).classList.contains('is-thumb-loaded'), 4000, 'loaded');
    el.querySelector('.td-media-field__remove').click();
    await until(() => el.value === '', 2000, 'cleared');
    expectNoShimmer(el);
    expect(open(el).hasAttribute('data-td-thumb-cell')).to.equal(false);
  });

  it('loaded preview, then setSelection(null): the frame is empty and still', async () => {
    const el = field({ value: '7', 'preview-src': fresh(1) });
    await until(() => open(el).classList.contains('is-thumb-loaded'), 4000, 'loaded');
    el.setSelection(null);
    expect(el.value).to.equal('');
    expectNoShimmer(el);
  });

  it('removed while the preview is still pending (far from the viewport, not loaded yet)', async () => {
    const el = field({ value: '7', 'preview-src': fresh(1) }, { spacer: 4000 });
    const i = img(el);
    const cell = open(el);
    expect(cell.hasAttribute('data-td-thumb-cell'), 'adopted').to.equal(true);
    await wait(150);
    expect(i.hasAttribute('src'), 'deferred, not loading yet').to.equal(false);
    expect(cell.classList.contains('is-thumb-loaded') || cell.classList.contains('is-thumb-failed')).to.equal(false);
    el.querySelector('.td-media-field__remove').click();
    await until(() => el.value === '', 2000, 'cleared');
    expect(cells(el).filter((c) => !c.querySelector('img'))).to.deep.equal([]);
    expect(cell.hasAttribute('data-td-thumb-cell')).to.equal(false);
    expect(getComputedStyle(cell, '::before').animationName).to.equal('none');
  });

  it('remove, then a new value: the new image is adopted again and loads', async () => {
    const el = field({ value: '7', 'preview-src': fresh(1) });
    const cell = open(el);
    await until(() => cell.classList.contains('is-thumb-loaded'), 4000, 'loaded');
    el.querySelector('.td-media-field__remove').click();
    await until(() => el.value === '', 2000, 'cleared');
    expect(cell.hasAttribute('data-td-thumb-cell')).to.equal(false);
    el.setAttribute('preview-src', fresh(2));
    el.setAttribute('value', '8');
    const i = await until(() => img(el), 2000, 'new img');
    expect(open(el)).to.equal(cell);
    expect(i.hasAttribute('data-td-managed-img'), 'adopted').to.equal(true);
    expect(cell.hasAttribute('data-td-thumb-cell'), 'cell marked again').to.equal(true);
    await until(() => cell.classList.contains('is-thumb-loaded'), 4000, 'new image loaded');
    expect(cell.classList.contains('is-thumb-failed')).to.equal(false);
  });
});

describe('v0.160.2 td-media-gallery — same code path, not regressed', () => {
  before(async () => { await setViewport({ width: 1280, height: 800 }); });

  it('removing items: the remaining tile stays a loaded cell; removing the last leaves no image-less cell', async () => {
    const el = document.createElement('td-media-gallery');
    el.setAttribute('name', 'g');
    el.setAttribute('max', '10');
    el.setAttribute('items', JSON.stringify([{ id: 'a', src: fresh(1), name: 'A' }, { id: 'b', src: fresh(2), name: 'B' }]));
    box.appendChild(el);
    const imgs = () => [...el.querySelectorAll('img.td-media-gallery__img')];
    await until(() => imgs().length === 2 && imgs().every((i) => i.closest('[data-td-thumb-cell]')?.classList.contains('is-thumb-loaded')), 4000, 'loaded');
    const keep = imgs()[1];
    el.querySelector('li .td-media-gallery__remove').click();
    await until(() => imgs().length === 1, 2000, 'one left');
    expect(imgs()[0]).to.equal(keep);
    expect(keep.closest('[data-td-thumb-cell]').classList.contains('is-thumb-loaded')).to.equal(true);
    el.querySelector('li .td-media-gallery__remove').click();
    await until(() => imgs().length === 0, 2000, 'empty');
    expect([...el.querySelectorAll('[data-td-thumb-cell]')].filter((c) => !c.querySelector('img'))).to.deep.equal([]);
  });
});
