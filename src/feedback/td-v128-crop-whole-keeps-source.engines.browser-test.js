import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';

// v0.128.0 (plan docs/internal/plans/v0.128.0-crop-whole-keeps-source.md, aetv-garagesale) — crop output 'new-asset':
// a whole-image result with no focal point keeps the SOURCE (no createCropDerivative call, metadata semantics); a
// box within one model pixel of the whole image counts as whole; the busy footer status is neutral (--busy class).
// Chromium, Firefox AND WebKit. DOM nodes are compared as booleans (chai serialising DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const { TdMediaPicker } = await import('./td-media-picker.js');
const { TdModal } = await import('./td-modal.js');
const { openCropDialog } = await import('./crop-dialog.js');
const { TdCropper } = await import('../form/td-cropper.js');
await import('../form/td-media-field.js');
const { _resetCoreWarnings } = await import('../utils/media-picker-core.js');
const { createMockAdapter } = await import('../../test/fixtures/media-adapter.js');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tickTask = () => new Promise((r) => setTimeout(r, 0));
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
const PENDING = Symbol('pending');
const peek = async (p) => Promise.race([p, tickTask().then(() => PENDING)]);
const live = (sel) => [...document.body.querySelectorAll(`:scope > ${sel}`)].find((r) => r.getAttribute('data-state') !== 'closing') || null;
const pickerRoot = () => live('.td-media-picker');
const cropRoot = () => live('.td-crop-dialog');
const anyCropRoot = () => document.body.querySelector(':scope > .td-crop-dialog');
const q = (sel, root = pickerRoot()) => root?.querySelector(sel) || null;
const items = () => [...(pickerRoot()?.querySelectorAll('[data-td-media-item]') || [])];
const item = (id) => items().find((i) => i.getAttribute('data-id') === id) || null;
const opener = (id) => item(id)?.querySelector('[data-td-media-open]') || null;
const ticked = (id) => item(id)?.querySelector('.td-media-grid__tick')?.getAttribute('aria-pressed') === 'true';
const confirmBtn = () => q('.td-media-picker__confirm');
const cropper = () => q('td-cropper', cropRoot());
const cropConfirm = () => q('.td-crop-dialog__confirm', cropRoot());
const cropMessage = () => q('.td-crop-dialog__message', cropRoot());
const cropTitle = () => q('.td-modal__title', cropRoot())?.textContent || '';
const ratioLabels = () => [...(cropper()?.querySelectorAll('.td-cropper__ratio') || [])].map((b) => b.textContent);
const host = () => document.querySelector('td-media-picker');
const click = (el, init = {}) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0, ...init }));
const L = TdMediaPicker.labels;
const near = (a, b, eps = 1e-3) => ['x', 'y', 'width', 'height'].every((k) => Math.abs(a[k] - b[k]) <= eps);
/** the crop's natural-pixel ratio (1200 × 800 fixtures) */
const pxRatio = (n) => (n.width * 1200) / (n.height * 800);

const warns = [];
const realWarn = console.warn;
beforeEach(() => {
  warns.length = 0;
  console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
});

/** A derivative adapter method the test settles: `calls[i] = { args, resolve, reject }`. */
function manualDerive() {
  const calls = [];
  const fn = (args) => new Promise((resolve, reject) => { calls.push({ args, resolve, reject }); });
  return { fn, calls };
}
function manualHook() {
  const calls = [];
  const hook = (selection, ctx) => new Promise((resolve, reject) => { calls.push({ selection, signal: ctx.signal, resolve, reject }); });
  return { hook, calls };
}
/** a server-made derivative of `ad`'s asset `src` with the id `id` */
const derivOf = (ad, src, id) => ({ ...JSON.parse(JSON.stringify(ad.db.get(src))), id, name: `${id}.jpg` });

async function openReady(opts = {}, { derive } = {}) {
  const ad = createMockAdapter();
  if (derive) ad.createCropDerivative = derive;
  const promise = TdMediaPicker.open({ autoSelectFirst: false, ...opts, adapter: ad });
  await until(() => items().length > 0, 4000, 'first page');
  const events = [];
  host().addEventListener('confirm', (e) => events.push(e.detail));
  return { ad, promise, events };
}
async function select(id) {
  click(opener(id));
  await until(() => !confirmBtn().hasAttribute('disabled') && ticked(id), 4000, `${id} selected`);
}
async function cropOpen() {
  confirmBtn().click();
  await until(() => cropRoot()?.getAttribute('data-state') === 'open', 4000, 'crop dialog open');
  await until(() => cropper()?.getAttribute('data-state') === 'ready', 4000, 'cropper ready');
}
async function closeAll() {
  for (const h of document.querySelectorAll('td-media-picker')) if (h.isOpen) h.close('programmatic');
  TdModal.closeAll();
  for (const b of document.body.querySelectorAll(':scope > .td-crop-dialog .td-crop-dialog__cancel')) b.click();
  await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-crop-dialog, :scope > .td-modal'), 4000, 'all closed').catch(() => {});
  document.querySelectorAll('td-media-picker').forEach((h) => h.remove());
}
const box = document.createElement('div');
box.style.width = '360px'; // test page only
document.body.appendChild(box);
afterEach(async () => {
  console.warn = realWarn;
  await closeAll();
  box.replaceChildren();
  TdMediaPicker.configureDefaults({});
  _resetCoreWarnings();
});

// --- media field helpers ---
const CROP_B = '{"v":1,"x":0.250,"y":0.25,"width":0.50,"height":0.5}';
const FOCAL_B = '{"v":1,"x":0.50,"y":0.5}';
function field(attrs, adapter) {
  const form = document.createElement('form');
  const el = document.createElement('td-media-field');
  for (const [k, v] of Object.entries({ name: 'og', usage: true, croppable: true, ...attrs })) {
    if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.adapter = adapter;
  form.appendChild(el);
  box.appendChild(form);
  const c = { input: 0, change: 0, details: [] };
  el.addEventListener('input', (e) => { c.input++; c.details.push(e.detail); });
  el.addEventListener('change', (e) => { c.change++; c.details.push(e.detail); });
  return { el, form, c };
}
const fd = (form, k) => [...new FormData(form)].filter(([n]) => n === k).map(([, v]) => String(v))[0];
/** the field's picker (real) → its preselected value selected */
async function fieldPicker(el) {
  el.querySelector('.td-media-field__open').click();
  await until(() => items().length > 0 && confirmBtn() && !confirmBtn().hasAttribute('disabled'), 4000, 'field picker ready');
}

const RATIO_32 = '3:2'; // the 1200 × 800 fixtures: a locked 3:2 box IS the whole image (garagesale: 1:1 on a square)
const busyCls = () => !!cropMessage()?.classList.contains('td-crop-dialog__message--busy');

describe('v0.128.0 — whole image keeps the source (crop output new-asset)', () => {
  it('(1) field "Cắt ảnh", ratio = the image ratio, Áp dụng unchanged → no derivative, value + events unchanged', async () => {
    const ad = createMockAdapter();
    const d = manualDerive();
    ad.createCropDerivative = d.fn;
    const { el, form, c } = field({ value: 'm1', 'crop-ratio': RATIO_32, 'crop-output': 'new-asset' }, ad);
    const btn = () => el.querySelector('.td-media-field__crop-btn');
    await until(() => btn() && !btn().hidden, 4000, 'crop button');
    btn().click();
    await until(() => cropper()?.getAttribute('data-state') === 'ready', 4000, 'standalone open');
    cropConfirm().click();
    await until(() => !anyCropRoot(), 4000, 'closed');
    await tickTask();
    expect(d.calls.length, 'no duplicate derivative').to.equal(0);
    expect([el.value, fd(form, 'og[crop]'), c.input, c.change]).to.deep.equal(['m1', 'null', 0, 0]);
  });

  it('(2) field with a stored crop, reset to the whole image → no derivative, crop cleared, one input + change', async () => {
    const ad = createMockAdapter();
    const d = manualDerive();
    ad.createCropDerivative = d.fn;
    const { el, form, c } = field({ value: 'm1', crop: CROP_B, 'crop-output': 'new-asset' }, ad);
    const btn = () => el.querySelector('.td-media-field__crop-btn');
    await until(() => btn() && !btn().hidden, 4000, 'crop button');
    btn().click();
    await until(() => cropper()?.getAttribute('data-state') === 'ready', 4000, 'standalone open');
    cropper().crop = { normalized: { x: 0, y: 0, width: 1, height: 1 } };
    await until(() => near(cropper().crop.normalized, { x: 0, y: 0, width: 1, height: 1 }), 4000, 'whole');
    cropConfirm().click();
    await until(() => c.change === 1, 4000, 'metadata commit');
    expect(d.calls.length).to.equal(0);
    expect([el.value, fd(form, 'og[crop]'), c.input]).to.deep.equal(['m1', 'null', 1]);
    expect('derivedFromAssetId' in c.details[0].selection[0].usage).to.equal(false);
  });

  it('(3) field, a real crop still calls the derivative; a whole image WITH a focal point too ({0,0,1,1})', async () => {
    const ad = createMockAdapter();
    const d = manualDerive();
    ad.createCropDerivative = d.fn;
    const { el } = field({ value: 'm1', crop: CROP_B, 'crop-output': 'new-asset' }, ad);
    const btn = () => el.querySelector('.td-media-field__crop-btn');
    await until(() => btn() && !btn().hidden, 4000, 'crop button');
    btn().click();
    await until(() => cropper()?.getAttribute('data-state') === 'ready', 4000, 'open');
    cropConfirm().click();
    await until(() => d.calls.length === 1, 4000, 'real crop → derivative');
    d.calls[0].resolve(derivOf(ad, 'm1', 'd1'));
    await until(() => el.value === 'd1', 4000, 'derived');
    box.replaceChildren();
    const d2 = manualDerive();
    ad.createCropDerivative = d2.fn;
    const f2 = field({ value: 'm2', 'focal-point': true, focal: FOCAL_B, 'crop-output': 'new-asset' }, ad);
    const btn2 = () => f2.el.querySelector('.td-media-field__crop-btn');
    await until(() => btn2() && !btn2().hidden, 4000, 'crop button 2');
    btn2().click();
    await until(() => cropper()?.getAttribute('data-state') === 'ready', 4000, 'open 2');
    cropConfirm().click();
    await until(() => d2.calls.length === 1, 4000, 'focal set → derivative');
    expect(d2.calls[0].args.crop).to.deep.equal({ normalized: { x: 0, y: 0, width: 1, height: 1 } });
    expect(d2.calls[0].args.focalPoint).to.deep.equal({ x: 0.5, y: 0.5 });
  });

  it('(4) picker, locked ratio = the image ratio: no derivative, beforeApply runs on the SOURCE, no derivedFromAssetId', async () => {
    const d = manualDerive();
    const h = manualHook();
    const { promise, events } = await openReady({ beforeApply: h.hook, crop: { enabled: true, aspectRatio: 1.5, skipWhenMatching: false, output: 'new-asset' } }, { derive: d.fn });
    await select('m60');
    await cropOpen();
    cropConfirm().click();
    await until(() => h.calls.length === 1, 4000, 'hook');
    expect(d.calls.length).to.equal(0);
    expect(h.calls[0].selection.map((s) => s.assetId)).to.deep.equal(['m60']);
    h.calls[0].resolve(true);
    const out = await promise;
    expect(out.selection.map((s) => s.assetId)).to.deep.equal(['m60']);
    expect(out.selection[0].usage.crop).to.equal(null);
    expect('derivedFromAssetId' in out.selection[0].usage).to.equal(false);
    expect(events.length).to.equal(1);
  });

  it('(5) the busy status is neutral (--busy); a rejection shows the error without it', async () => {
    const d = manualDerive();
    const { promise } = await openReady({ crop: { enabled: true, aspectRatio: 1, output: 'new-asset' } }, { derive: d.fn });
    await select('m60');
    await cropOpen();
    cropConfirm().click();
    await until(() => d.calls.length === 1, 4000, 'called');
    expect(cropMessage()?.textContent).to.equal(L.cropDerivativeBusy);
    expect(busyCls(), 'busy tone').to.equal(true);
    const busyColor = getComputedStyle(cropMessage()).color;
    d.calls[0].reject(new Error('x'));
    await until(() => cropMessage()?.textContent === L.cropDerivativeError, 4000, 'error');
    expect(busyCls(), 'error tone').to.equal(false);
    expect(getComputedStyle(cropMessage()).color).to.not.equal(busyColor);
    q('.td-crop-dialog__cancel', cropRoot()).click();
    await until(() => !anyCropRoot(), 4000, 'closed');
    host()?.close('programmatic');
    await promise.catch(() => {});
  });

  it('(6) a box within one model pixel of the whole image resolves crop: null', async () => {
    const ad = createMockAdapter();
    const src = ad.db.get('m1').urls.preview;
    const p = openCropDialog({ src, aspectRatio: null, crop: null, focalPoint: null, title: 'Cắt ảnh' });
    await until(() => cropRoot()?.getAttribute('data-state') === 'open' && cropper()?.getAttribute('data-state') === 'ready', 4000, 'open');
    cropper().crop = { normalized: { x: 0.0004, y: 0, width: 0.9996, height: 1 } };
    await tickTask();
    cropConfirm().click();
    const res = await p;
    expect(res.status).to.equal('applied');
    expect(res.crop).to.equal(null);
  });
});
