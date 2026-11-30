import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';

// v0.129.0 (plan docs/internal/plans/v0.129.0-crop-skip-when-matching.md, aetv-garagesale + owner) — the crop step is
// skipped when the asset already has the locked ratio (± 1 px, known width / height): the whole image is used. Opt-out
// crop.skipWhenMatching: false / field crop-always; a free ratio, the focal tool, a stored crop or unknown size still open it.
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


const noCrop = async (ms = 300) => { await wait(ms); return !anyCropRoot(); };

describe('v0.129.0 — skip the crop step when the asset already has the locked ratio', () => {
  it('(1) picker 3:2 on a 1200 × 800 image: Chèn confirms the whole image, no crop step; beforeApply still runs', async () => {
    const h = manualHook();
    const { promise, events } = await openReady({ beforeApply: h.hook, crop: { enabled: true, aspectRatio: 1.5 } });
    await select('m60');
    confirmBtn().click();
    await until(() => h.calls.length === 1, 4000, 'hook');
    expect(await noCrop(0), 'no crop dialog').to.equal(true);
    h.calls[0].resolve(true);
    const out = await promise;
    expect(out.selection.map((s) => s.assetId)).to.deep.equal(['m60']);
    expect(out.selection[0].usage.crop).to.equal(null);
    expect(events.length).to.equal(1);
  });

  it('(2) a different ratio, skipWhenMatching: false, the focal tool, a stored crop or unknown size → the crop step opens', async () => {
    const cases = [
      [{ crop: { enabled: true, aspectRatio: 1 } }, null],
      [{ crop: { enabled: true, aspectRatio: 1.5, skipWhenMatching: false } }, null],
      [{ crop: { enabled: true, aspectRatio: 1.5, allowFocalPoint: true } }, null],
      [{ crop: { enabled: true } }, null],
      [{ selection: { mode: 'single', initialIds: ['m60'] }, crop: { enabled: true, aspectRatio: 1.5, initial: { x: 0, y: 0, width: 1, height: 1 } } }, 'pre'],
    ];
    for (const [opts, pre] of cases) {
      const r = await openReady(opts);
      if (pre) await until(() => !confirmBtn().hasAttribute('disabled'), 4000, 'preselected');
      else await select('m60');
      await cropOpen();
      expect(!!cropRoot(), JSON.stringify(opts)).to.equal(true);
      await closeAll();
      await r.promise.catch(() => {});
    }
    // unknown size
    const ad = createMockAdapter();
    const a = ad.db.get('m60');
    delete a.width; delete a.height;
    const p = TdMediaPicker.open({ autoSelectFirst: false, adapter: ad, crop: { enabled: true, aspectRatio: 1.5 } });
    await until(() => items().length > 0, 4000, 'first page');
    await select('m60');
    await cropOpen();
    expect(!!cropRoot(), 'unknown size').to.equal(true);
    await closeAll();
    await p.catch(() => {});
  });

  it('(3) field crop-ratio 3:2: picking sets the value without a crop step; crop-always keeps the step', async () => {
    const ad = createMockAdapter();
    const { el, form, c } = field({ 'crop-ratio': '3:2' }, ad);
    el.querySelector('.td-media-field__open').click();
    await until(() => items().length > 0, 4000, 'picker');
    await select('m60');
    confirmBtn().click();
    await until(() => c.change === 1, 4000, 'committed');
    expect([el.value, fd(form, 'og[crop]')]).to.deep.equal(['m60', 'null']);
    box.replaceChildren();
    const f2 = field({ 'crop-ratio': '3:2', 'crop-always': true }, ad);
    f2.el.querySelector('.td-media-field__open').click();
    await until(() => items().length > 0, 4000, 'picker 2');
    await select('m60');
    await cropOpen();
    expect(!!cropRoot()).to.equal(true);
  });
});
