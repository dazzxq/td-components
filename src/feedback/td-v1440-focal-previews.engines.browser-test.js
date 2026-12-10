import { expect } from '@esm-bundle/chai';
import { sendMouse, sendKeys, setViewport } from '@web/test-runner-commands';
import '../form/td-media-field.js';
import { TdCropper } from '../form/td-cropper.js';
import { normalizeFocalPreviews, coverSource } from './crop-dialog-previews.js';

// v0.144.0 (dcms2 KG-1 / KG-2) — the focal crop dialog's ratio previews (one <canvas> per frame, drawn from the cropper's
// own loaded <img>), the cropper's `focal-input` event and the crosshair icon of td-media-field crop-mode="focal", in
// Chromium, Firefox AND WebKit. Real mouse drags (POINTER_FILES: its own browser instances). The test image is
// same-origin (test/fixtures/focal-halves.svg: left half red, right half blue, 1600 x 900) so canvas pixels are readable;
// a 4:5 frame over it shows 720 source px, so at x = 0 both edges are red, at x = 1 both blue, at x = 0.5 red | blue.
// Every wait is a real signal (image-ready, events, frames). DOM nodes are compared as booleans (chai hangs on DOM diffs).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const FIX = '/test/fixtures/focal-halves.svg';
const PREV3 = [{ label: '16:9', ratio: 16 / 9 }, { label: '4:5', ratio: 0.8 }, { label: '3:2', ratio: 1.5 }];
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
async function until(fn, what = 'condition', ms = 5000) {
  const t0 = performance.now();
  for (;;) {
    let v;
    try { v = fn(); } catch { v = false; }
    if (v) return v;
    if (performance.now() - t0 > ms) throw new Error(`timeout: ${what}`);
    await new Promise((r) => requestAnimationFrame(r));
  }
}
const warns = [];
const realWarn = console.warn;
beforeEach(() => {
  warns.length = 0;
  console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
});
afterEach(async () => {
  console.warn = realWarn;
  for (const b of document.body.querySelectorAll(':scope > .td-crop-dialog .td-crop-dialog__cancel')) b.click();
  await until(() => !document.body.querySelector(':scope > .td-crop-dialog'), 'crop dialog gone').catch(() => {});
  document.querySelectorAll('[data-test-host]').forEach((n) => n.remove());
  await setViewport({ width: 800, height: 600 });
  await frame();
});

const root = () => document.body.querySelector(':scope > .td-crop-dialog');
const strip = () => root().querySelector('.td-crop-dialog__previews');
const canvases = () => [...root().querySelectorAll('.td-crop-dialog__preview-canvas')];
/** open the dialog and wait for the image + the first paint */
async function open(opts = {}) {
  const done = TdCropper.openDialog({ src: FIX, alt: 'Ảnh thử', mode: 'focal', naturalWidth: 1600, naturalHeight: 900, focalPoint: { x: 0.3, y: 0.4 }, ...opts });
  await until(() => root() && root().getAttribute('data-state') === 'open', 'dialog open');
  const cr = root().querySelector('td-cropper');
  await until(() => cr.getAttribute('data-state') === 'ready', 'cropper ready');
  await frame();
  return { cr, done };
}
/** colour of a canvas pixel: 'red' | 'blue' | other */
function px(canvas, fx, fy = 0.5) {
  const x = Math.min(canvas.width - 1, Math.max(0, Math.round(canvas.width * fx)));
  const y = Math.round(canvas.height * fy);
  const [r, g, b, a] = canvas.getContext('2d').getImageData(x, y, 1, 1).data;
  if (a < 200) return 'empty';
  if (r > 200 && b < 60) return 'red';
  if (b > 200 && r < 60) return 'blue';
  return `rgb(${r},${g},${b})`;
}
/** what the 4:5 frame must show at its two edges for the focal x */
const expectEdges = (x) => {
  const { sx, sw } = coverSource(1600, 900, 0.8, { x, y: 0.5 });
  return [sx + 4 < 800 ? 'red' : 'blue', sx + sw - 4 < 800 ? 'red' : 'blue'];
};
const edges = (c) => [px(c, 0.01), px(c, 0.99)];
const imgRect = () => root().querySelector('.td-cropper__img').getBoundingClientRect();
const at = (fx, fy = 0.5) => { const r = imgRect(); return [Math.round(r.left + r.width * fx), Math.round(r.top + r.height * fy)]; };

describe('pure helpers', () => {
  it('normalizeFocalPreviews: drops invalid items, caps at 4, non-array = none', () => {
    const n = normalizeFocalPreviews([{ label: 'a', ratio: 1 }, { label: '', ratio: 1 }, { label: 'b', ratio: 0 }, { label: 'c', ratio: NaN },
      { label: 'd', ratio: Infinity }, null, { label: 'e', ratio: 2 }, { label: 'f', ratio: 3 }, { label: 'g', ratio: 4 }, { label: 'h', ratio: 5 }]);
    expect(n.items.map((i) => i.label)).to.deep.equal(['a', 'e', 'f', 'g']);
    expect(n.dropped).to.equal(5);
    expect(n.extra).to.equal(1);
    expect(normalizeFocalPreviews('x').items.length).to.equal(0);
    expect(normalizeFocalPreviews(undefined).notArray).to.equal(false);
    expect(normalizeFocalPreviews([]).items.length).to.equal(0);
  });

  it('coverSource: object-fit cover + object-position geometry', () => {
    const a = coverSource(1600, 900, 0.8, { x: 0, y: 0 });
    expect([a.sx, a.sy, a.sw, a.sh]).to.deep.equal([0, 0, 720, 900]);
    const b = coverSource(1600, 900, 0.8, { x: 1, y: 1 });
    expect(b.sx).to.equal(880);
    const c = coverSource(1600, 900, 4, null); // wider than the image: full width, centred vertically
    expect([c.sw, c.sh, c.sy]).to.deep.equal([1600, 400, 250]);
  });
});

describe('focal-input on td-cropper', () => {
  async function mount(attrs = {}) {
    const wrap = document.createElement('div');
    wrap.setAttribute('data-test-host', '');
    wrap.style.setProperty('width', '640px'); // test page only
    const el = document.createElement('td-cropper');
    for (const [k, v] of Object.entries({ src: FIX, alt: 'Ảnh thử', mode: 'focal', 'natural-width': '1600', 'natural-height': '900', ...attrs })) el.setAttribute(k, v);
    const ready = new Promise((r) => el.addEventListener('image-ready', r, { once: true }));
    wrap.append(el);
    document.body.appendChild(wrap);
    await ready;
    await frame();
    const rec = [];
    for (const t of ['focal-input', 'focal-change']) el.addEventListener(t, (e) => rec.push({ t, ...JSON.parse(JSON.stringify(e.detail)) }));
    return { el, rec };
  }
  const stageAt = (el, fx, fy = 0.5) => { const r = el.querySelector('.td-cropper__img').getBoundingClientRect(); return [Math.round(r.left + r.width * fx), Math.round(r.top + r.height * fy)]; };

  it('fires per frame while dragging, then once more right before focal-change; nothing for programmatic sets', async () => {
    const { el, rec } = await mount();
    el.focalPoint = { x: 0.2, y: 0.5 };
    await frame();
    expect(rec.length).to.equal(0);
    const from = stageAt(el, 0.2);
    await sendMouse({ type: 'move', position: from });
    await sendMouse({ type: 'down' });
    for (let i = 1; i <= 6; i++) {
      const to = stageAt(el, 0.2 + i * 0.1);
      await sendMouse({ type: 'move', position: to });
      await frame();
    }
    const during = rec.filter((r) => r.t === 'focal-input').length;
    expect(during).to.be.greaterThan(3);
    expect(rec.some((r) => r.t === 'focal-change')).to.equal(false);
    await sendMouse({ type: 'up' });
    await frame();
    const last = rec.slice(-2);
    expect(last.map((r) => r.t)).to.deep.equal(['focal-input', 'focal-change']);
    expect(last[0].focalPoint).to.deep.equal(last[1].focalPoint);
    expect(last[1].source).to.equal('pointer');
  });

  it('arrow key: focal-input then focal-change, same point', async () => {
    const { el, rec } = await mount({ focal: '{"v":1,"x":0.5,"y":0.5}' });
    el.querySelector('.td-cropper__focal').focus();
    await sendKeys({ press: 'ArrowRight' });
    await frame();
    expect(rec.map((r) => r.t)).to.deep.equal(['focal-input', 'focal-change']);
    expect(rec[0].source).to.equal('keyboard');
    expect(rec[0].focalPoint.x).to.be.greaterThan(0.5);
    expect(rec[0].focalPoint).to.deep.equal(rec[1].focalPoint);
  });

  it('Escape cancels a drag: focal-input source "cancel" with the old point, no focal-change', async () => {
    const { el, rec } = await mount({ focal: '{"v":1,"x":0.3,"y":0.4}' });
    await sendMouse({ type: 'move', position: stageAt(el, 0.3, 0.4) });
    await sendMouse({ type: 'down' });
    await sendMouse({ type: 'move', position: stageAt(el, 0.8, 0.7) });
    await frame();
    await sendKeys({ press: 'Escape' });
    await frame();
    await sendMouse({ type: 'up' });
    await frame();
    const cancel = rec.filter((r) => r.source === 'cancel');
    expect(cancel.length).to.equal(1);
    expect(cancel[0].focalPoint.x).to.be.closeTo(0.3, 1e-6);
    expect(cancel[0].focalPoint.y).to.be.closeTo(0.4, 1e-6);
    expect(rec.some((r) => r.t === 'focal-change')).to.equal(false);
  });
});

describe('openCropDialog focalPreviews', () => {
  it('three frames: group + captions + canvases, nothing focusable, no new <img>, no extra fetch', async () => {
    const url = new URL(FIX, location.href).href;
    const { cr } = await open({ focalPreviews: PREV3 });
    const s = strip();
    expect(s.getAttribute('role')).to.equal('group');
    expect(s.getAttribute('aria-label')).to.equal(TdCropper.labels.focalPreviews);
    expect(s.previousElementSibling === cr).to.equal(true);
    expect([...s.querySelectorAll('figcaption')].map((c) => c.textContent)).to.deep.equal(['16:9', '4:5', '3:2']);
    expect(canvases().length).to.equal(3);
    expect(canvases().every((c) => c.getAttribute('aria-hidden') === 'true')).to.equal(true);
    expect(s.querySelectorAll('img, button, a, input, [tabindex]').length).to.equal(0);
    expect(root().querySelectorAll('img').length).to.equal(1); // the cropper's own
    expect(root().querySelector('img') === cr.querySelector('.td-cropper__img')).to.equal(true);
    // frames: equal height, width follows the ratio
    const rects = canvases().map((c) => c.getBoundingClientRect());
    for (const r of rects) expect(r.height).to.be.closeTo(rects[0].height, 1);
    expect(rects[0].width / rects[0].height).to.be.closeTo(16 / 9, 0.05);
    expect(rects[1].width / rects[1].height).to.be.closeTo(0.8, 0.05);
    // zero fetch for the image from the strip
    const before = performance.getEntriesByName(url).length;
    cr.focalPoint = { x: 0.9, y: 0.5 };
    cr.dispatchEvent(new CustomEvent('focal-change', { detail: { focalPoint: { x: 0.9, y: 0.5 } } }));
    await frame();
    expect(performance.getEntriesByName(url).length).to.equal(before);
    expect(warns.length).to.equal(0);
  });

  it('every frame paints the cover crop at the starting point and follows a real drag in the same frame', async () => {
    const { cr } = await open({ focalPreviews: PREV3 });
    const c45 = canvases()[1];
    expect(c45.width).to.be.greaterThan(0);
    expect(edges(c45)).to.deep.equal(expectEdges(0.3));
    const samples = [];
    cr.addEventListener('focal-input', (e) => samples.push({ x: e.detail.focalPoint.x, got: edges(c45) }));
    await sendMouse({ type: 'move', position: at(0.3) });
    await sendMouse({ type: 'down' });
    for (const f of [0.05, 0.3, 0.6, 0.95]) {
      await sendMouse({ type: 'move', position: at(f) });
      await frame();
    }
    await sendMouse({ type: 'up' });
    await frame();
    expect(samples.length).to.be.greaterThan(3);
    for (const s of samples) expect(s.got, `x=${s.x}`).to.deep.equal(expectEdges(s.x));
    expect(samples.some((s) => s.got[0] === 'red' && s.got[1] === 'red')).to.equal(true);
    expect(samples.some((s) => s.got[0] === 'blue' && s.got[1] === 'blue')).to.equal(true);
    // the 16:9 frame shows the whole image whatever the point
    const c169 = canvases()[0];
    expect([px(c169, 0.1), px(c169, 0.9)]).to.deep.equal(['red', 'blue']);
  });

  it('arrow keys repaint; "Dùng giữa ảnh" (focal-optional) goes to 50 % 50 %; Reset goes back', async () => {
    const { cr } = await open({ focalPreviews: PREV3, focalPointOptional: true, focalPoint: { x: 0.95, y: 0.5 } });
    const c45 = canvases()[1];
    expect(edges(c45)).to.deep.equal(['blue', 'blue']);
    cr.querySelector('.td-cropper__focal').focus();
    for (let i = 0; i < 20; i++) await sendKeys({ press: 'ArrowLeft' });
    await frame();
    const x = cr.focalPoint.x;
    expect(x).to.be.lessThan(0.8);
    expect(edges(c45)).to.deep.equal(expectEdges(x));
    root().querySelector('.td-cropper__focal-clear').click();
    await frame();
    expect(cr.focalPoint).to.equal(null);
    expect(edges(c45)).to.deep.equal(['red', 'blue']); // centre
    cr.querySelector('.td-cropper__reset').click();
    await frame();
    expect(edges(c45)).to.deep.equal(['blue', 'blue']);
  });

  it('no option / empty / not an array: the old DOM; mode box ignores it; bad items warn once', async () => {
    await open();
    expect(root().querySelector('.td-crop-dialog__previews')).to.equal(null);
    root().querySelector('.td-crop-dialog__cancel').click();
    await until(() => !root(), 'closed');
    await open({ focalPreviews: [] });
    expect(root().querySelector('.td-crop-dialog__previews')).to.equal(null);
    expect(warns.length).to.equal(0);
    root().querySelector('.td-crop-dialog__cancel').click();
    await until(() => !root(), 'closed');
    await open({ mode: 'box', focalPreviews: PREV3 });
    expect(root().querySelector('.td-crop-dialog__previews')).to.equal(null);
    root().querySelector('.td-crop-dialog__cancel').click();
    await until(() => !root(), 'closed');
    await open({ focalPreviews: [PREV3[0], { label: '', ratio: 1 }, ...PREV3.slice(1), { label: 'x', ratio: 2 }, { label: 'y', ratio: 3 }] });
    expect(canvases().length).to.equal(4);
    expect(warns.filter((w) => w.includes('focalPreviews')).length).to.equal(1);
  });

  it('360 px viewport: the strip does not overflow, a very wide frame keeps its ratio', async () => {
    await setViewport({ width: 360, height: 640 });
    await open({ focalPreviews: [...PREV3, { label: 'Panorama', ratio: 8 }] });
    await frame();
    const s = strip().getBoundingClientRect();
    expect(document.documentElement.scrollWidth).to.be.at.most(window.innerWidth);
    for (const c of canvases()) {
      const r = c.getBoundingClientRect();
      expect(r.right).to.be.at.most(s.right + 1);
      expect(r.left).to.be.at.least(s.left - 1);
    }
    const pano = canvases()[3].getBoundingClientRect();
    expect(pano.width / pano.height).to.be.closeTo(8, 0.5);
    expect(edges(canvases()[1])).to.deep.equal(expectEdges(0.3));
  });
});

describe('td-media-field', () => {
  const field = (attrs) => {
    const host = document.createElement('div');
    host.setAttribute('data-test-host', '');
    const el = document.createElement('td-media-field');
    for (const [k, v] of Object.entries({ name: 'og', label: 'Ảnh', usage: '', croppable: '', 'preview-src': FIX, value: 'm1', ...attrs })) el.setAttribute(k, v);
    host.append(el);
    document.body.appendChild(host);
    return el;
  };
  const iconOf = (el) => el.querySelector('.td-media-field__crop-btn [data-icon]')?.getAttribute('data-icon');

  it('crop-mode focal: crosshair icon and focal-previews reach the dialog; box: crop icon, no strip', async () => {
    const el = field({ 'crop-mode': 'focal', 'focal-previews': JSON.stringify([{ label: '16:9', ratio: 1.7778 }, { label: '4:5', ratio: 0.8 }]) });
    await until(() => iconOf(el), 'icon');
    expect(iconOf(el)).to.equal('crosshair');
    el.querySelector('.td-media-field__crop-btn').click();
    await until(() => root() && root().getAttribute('data-state') === 'open', 'dialog open');
    await until(() => canvases().length === 2, 'two frames');
    expect([...strip().querySelectorAll('figcaption')].map((c) => c.textContent)).to.deep.equal(['16:9', '4:5']);
    root().querySelector('.td-crop-dialog__cancel').click();
    await until(() => !root(), 'closed');
    el.setAttribute('crop-mode', 'box');
    await until(() => iconOf(el) === 'crop', 'crop icon again');
    el.querySelector('.td-media-field__crop-btn').click();
    await until(() => root() && root().getAttribute('data-state') === 'open', 'dialog open 2');
    expect(root().querySelector('.td-crop-dialog__previews')).to.equal(null);
  });

  it('invalid focal-previews JSON: one warning, the dialog has no strip', async () => {
    const el = field({ 'crop-mode': 'focal', 'focal-previews': '{nope' });
    await until(() => iconOf(el), 'icon');
    for (let i = 0; i < 2; i++) {
      el.querySelector('.td-media-field__crop-btn').click();
      await until(() => root() && root().getAttribute('data-state') === 'open', 'dialog open');
      expect(root().querySelector('.td-crop-dialog__previews')).to.equal(null);
      root().querySelector('.td-crop-dialog__cancel').click();
      await until(() => !root(), 'closed');
    }
    expect(warns.filter((w) => w.includes('focal-previews')).length).to.equal(1);
  });
});
