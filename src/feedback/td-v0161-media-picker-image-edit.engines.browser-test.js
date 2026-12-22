import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';

// v0.161.0 (plan R1-4, ADR 0060) — media picker "Sửa ảnh": the image editor (nested over the picker), adapter
// createDerivative + result checks, selection rules + provenance, the selection.aspectRatio hint ("Cắt thành 1:1"),
// capability hiding, td-media-field required-ratio, and the private td-cropper orientation hook. DOM nodes are compared as
// booleans (chai serialising DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const { TdMediaPicker } = await import('./td-media-picker.js');
const { TdModal } = await import('./td-modal.js');
await import('../form/td-media-field.js');
const { TdCropper } = await import('../form/td-cropper.js');
const { _resetCoreWarnings } = await import('../utils/media-picker-core.js');
const { createMockAdapter } = await import('../../test/fixtures/media-adapter.js');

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
const live = (sel) => [...document.body.querySelectorAll(`:scope > ${sel}`)].find((r) => r.getAttribute('data-state') !== 'closing') || null;
const pickerRoot = () => live('.td-media-picker');
const edRoot = () => live('.td-image-edit');
const q = (sel, root = pickerRoot()) => root?.querySelector(sel) || null;
const items = () => [...(pickerRoot()?.querySelectorAll('[data-td-media-item]') || [])];
const item = (id) => items().find((i) => i.getAttribute('data-id') === id) || null;
const opener = (id) => item(id)?.querySelector('[data-td-media-open]') || null;
const ticked = (id) => item(id)?.querySelector('.td-media-grid__tick')?.getAttribute('aria-pressed') === 'true';
const confirmBtn = () => q('.td-media-picker__confirm');
const detailName = () => q('.td-media-picker__detail-name')?.textContent || '';
const editBtn = () => q('.td-media-picker__edit-image');
const cropToRatioBtn = () => q('.td-media-picker__crop-to-ratio');
const ratioNote = () => q('.td-media-picker__ratio-note');
const edCropper = () => q('td-cropper', edRoot());
const edSave = () => q('.td-image-edit__save', edRoot());
const edCancel = () => q('.td-crop-dialog__cancel', edRoot());
const edMsg = () => q('.td-crop-dialog__message', edRoot());
const tool = (t) => q(`.td-image-edit__tool[data-tool="${t}"]`, edRoot());
const host = () => document.querySelector('td-media-picker');
const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0 }));
const press = (h) => (h.querySelector('button') || h).click();
const L = TdMediaPicker.labels;
const ratioBtns = () => [...(edCropper()?.querySelectorAll('.td-cropper__ratio') || [])];
const checkedRatio = () => ratioBtns().find((b) => b.getAttribute('aria-checked') === 'true')?.textContent || '';

const warns = [];
const realWarn = console.warn;
beforeEach(() => {
  warns.length = 0;
  console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
});

/** a createDerivative the test settles: `calls[i] = { args, resolve, reject }` */
function manualDerive() {
  const calls = [];
  const fn = (args) => new Promise((resolve, reject) => { calls.push({ args, resolve, reject }); });
  return { fn, calls };
}
/** a server-made copy of `src` (square by default), also stored in the mock db */
function made(ad, src, id, w = 800, h = 800) {
  const a = { ...JSON.parse(JSON.stringify(ad.db.get(src))), id, name: `${id}.jpg`, width: w, height: h };
  ad.db.set(id, a);
  return JSON.parse(JSON.stringify(a));
}
async function openReady(opts = {}, { derive = true, adapter } = {}) {
  const ad = adapter || createMockAdapter({ count: 12 });
  const d = manualDerive();
  if (derive) ad.createDerivative = d.fn;
  const promise = TdMediaPicker.open({ autoSelectFirst: false, ...opts, adapter: ad });
  await until(() => items().length > 0, 4000, 'first page');
  const events = { confirm: [], change: [] };
  host().addEventListener('confirm', (e) => events.confirm.push(e.detail));
  host().addEventListener('selection-change', (e) => events.change.push(e.detail));
  return { ad, d, promise, events };
}
async function view(id) {
  click(opener(id));
  await until(() => item(id)?.hasAttribute('data-viewing') && q('.td-media-picker__detail[data-state="ready"]')
    && !q('.td-media-picker__detail[data-loading]'), 4000, `${id} in detail`);
}
async function openEditor(btn = editBtn()) {
  press(btn);
  await until(() => edRoot()?.getAttribute('data-state') === 'open', 4000, 'editor open');
  await until(() => edCropper()?.getAttribute('data-state') === 'ready', 4000, 'editor cropper ready');
}
async function closeAll() {
  for (const h of document.querySelectorAll('td-media-picker')) if (h.isOpen) h.close('programmatic');
  TdModal.closeAll();
  await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-image-edit, :scope > .td-crop-dialog, :scope > .td-modal'), 4000, 'all closed').catch(() => {});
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

describe('v0.161.0 capability: "Sửa ảnh" only when it can be offered', () => {
  it('no createDerivative → no button; capabilities.editImage false → none; per-asset false / video / svg / gif → none', async () => {
    const ad = createMockAdapter({ count: 12 });
    ad.db.get('m2').capabilities = { editImage: false };
    ad.db.get('m3').mimeType = 'image/svg+xml';
    ad.db.get('m6').mimeType = 'image/gif';
    await openReady({}, { derive: false, adapter: ad });
    await view('m1');
    expect(!!editBtn(), 'no method').to.equal(false);
    await closeAll();
    const { } = await openReady({ capabilities: { editImage: false } }, { adapter: ad });
    await view('m1');
    expect(!!editBtn(), 'caps false').to.equal(false);
    await closeAll();
    await openReady({}, { adapter: ad });
    await view('m1');
    expect(!!editBtn(), 'm1 image').to.equal(true);
    expect(editBtn().getAttribute('label')).to.equal(L.editImage);
    for (const id of ['m2', 'm3', 'm6', 'm4']) {
      await view(id);
      expect(!!editBtn(), `${id} hidden`).to.equal(false);
    }
  });
});

describe('v0.161.0 favicon path: td-media-field required-ratio → "Cắt thành 1:1" → editor → new asset → Chèn', () => {
  it('end to end, with usage.derivedFromAssetId on the field change event', async () => {
    const ad = createMockAdapter({ count: 12 });
    const d = manualDerive();
    ad.createDerivative = d.fn;
    const form = document.createElement('form');
    const el = document.createElement('td-media-field');
    el.setAttribute('name', 'favicon');
    el.setAttribute('usage', '');
    el.setAttribute('required-ratio', '1');
    el.adapter = ad;
    form.appendChild(el);
    box.appendChild(form);
    const changes = [];
    el.addEventListener('change', (e) => changes.push(e.detail));
    el.querySelector('.td-media-field__open').click();
    await until(() => items().length > 0, 4000, 'picker');
    await view('m1');
    // the hint: warning + action (no forced crop step, selection not blocked)
    expect(!!ratioNote()).to.equal(true);
    expect(ratioNote().getAttribute('data-state')).to.equal('mismatch');
    expect(ratioNote().textContent.includes(L.ratioMismatch.replace('{ratio}', '1:1'))).to.equal(true);
    expect(cropToRatioBtn().getAttribute('label')).to.equal(L.cropToRatio.replace('{ratio}', '1:1'));
    await openEditor(cropToRatioBtn());
    expect(checkedRatio()).to.equal('1:1');
    expect(ratioBtns()[0].textContent).to.equal('1:1', 'the caller ratio first');
    expect(edSave().disabled, 'a 1:1 crop of a 3:2 image is already a change').to.equal(false);
    edSave().click();
    await until(() => d.calls.length === 1, 4000, 'createDerivative');
    const a = d.calls[0].args;
    expect(a.sourceAssetId).to.equal('m1');
    expect(a.edits.v).to.equal(1);
    expect(a.edits.rotate).to.equal(0);
    const n = a.edits.crop.normalized;
    expect(Math.abs((n.width * 1200) / (n.height * 800) - 1) < 0.01).to.equal(true);
    expect(a.edits.adjustments).to.deep.equal({ brightness: 1, contrast: 1, saturation: 1 });
    expect(a.signal instanceof AbortSignal).to.equal(true);
    expect(edSave().getAttribute('aria-busy')).to.equal('true');
    d.calls[0].resolve(made(ad, 'm1', 'n1'));
    await until(() => !edRoot(), 4000, 'editor closed');
    await until(() => ticked('n1'), 4000, 'n1 selected');
    expect(items()[0].getAttribute('data-id')).to.equal('n1', 'prepended');
    expect(detailName()).to.equal('n1.jpg');
    expect(!!ratioNote(), 'the square copy matches').to.equal(false);
    confirmBtn().click();
    await until(() => !pickerRoot(), 4000, 'picker closed');
    await until(() => el.value === 'n1', 4000, 'field value');
    expect(changes.length > 0).to.equal(true);
    expect(changes.at(-1).selection[0].usage.derivedFromAssetId).to.equal('m1');
  });

  it('invalid required-ratio → ignored + one warning, the picker opens without the hint', async () => {
    const ad = createMockAdapter({ count: 12 });
    ad.createDerivative = manualDerive().fn;
    const el = document.createElement('td-media-field');
    el.setAttribute('required-ratio', '500');
    el.adapter = ad;
    box.appendChild(el);
    expect(el.requiredRatio).to.equal(null);
    el.querySelector('.td-media-field__open').click();
    await until(() => items().length > 0, 4000, 'picker');
    await view('m1');
    expect(!!ratioNote()).to.equal(false);
    expect(warns.filter((w) => w.includes('required-ratio')).length).to.equal(1);
    el.requiredRatio = '16/9';
    expect(Math.abs(el.requiredRatio - 16 / 9) < 1e-9).to.equal(true);
    expect(el.getAttribute('required-ratio')).to.equal('16/9');
    el.requiredRatio = null;
    expect(el.hasAttribute('required-ratio')).to.equal(false);
  });
});

describe('v0.161.0 selection.aspectRatio hint', () => {
  it('bad value → TypeError at open(); unknown size → "Chưa kiểm được tỉ lệ"; matching → nothing', async () => {
    const ad = createMockAdapter({ count: 12 });
    expect(() => TdMediaPicker.open({ adapter: ad, selection: { aspectRatio: 0 } })).to.throw(TypeError);
    expect(() => TdMediaPicker.open({ adapter: ad, selection: { aspectRatio: '1' } })).to.throw(TypeError);
    delete ad.db.get('m2').width;
    await openReady({ selection: { aspectRatio: 1.5 } }, { adapter: ad });
    await view('m1');
    expect(!!ratioNote(), '1200 × 800 = 3:2').to.equal(false);
    await view('m2');
    expect(ratioNote().getAttribute('data-state')).to.equal('unknown');
    expect(ratioNote().textContent).to.equal(L.ratioUnknown);
    expect(!!cropToRatioBtn()).to.equal(false);
  });
});

describe('v0.161.0 editor: rotate, failure, abort, min size, dirty', () => {
  it('rotate 90° then a 16:9 crop: the recipe crop is in the ORIENTED image', async () => {
    const { d } = await openReady();
    await view('m1');
    await openEditor();
    click(tool('orient'));
    expect(edRoot().getAttribute('data-tool')).to.equal('orient');
    expect(edCropper().hasAttribute('disabled')).to.equal(true);
    q('.td-image-edit__rotate-right', edRoot()).click();
    await until(() => edCropper().hasAttribute('data-orient'), 2000, 'oriented');
    click(tool('crop'));
    const b169 = ratioBtns().find((b) => b.textContent === '16:9');
    b169.click();
    edSave().click();
    await until(() => d.calls.length === 1, 4000, 'createDerivative');
    const e = d.calls[0].args.edits;
    expect(e.rotate).to.equal(90);
    expect(e.flip).to.deep.equal({ horizontal: false, vertical: false });
    const n = e.crop.normalized;
    // the oriented image is 800 × 1200: a 16:9 box spans its width
    expect(Math.abs((n.width * 800) / (n.height * 1200) - 16 / 9) < 0.01).to.equal(true);
    expect(n.width > 0.99).to.equal(true);
  });

  it('a failed save keeps the editor with the user message only (raw errors → the generic text); an invalid result too', async () => {
    const { d } = await openReady();
    await view('m1');
    await openEditor();
    click(tool('orient'));
    q('.td-image-edit__rotate-right', edRoot()).click();
    edSave().click();
    await until(() => d.calls.length === 1, 4000, 'call 1');
    d.calls[0].reject(Object.assign(new Error('raw secret'), { userMessage: 'Máy chủ bận' }));
    await until(() => edMsg()?.textContent === 'Máy chủ bận', 4000, 'user message');
    expect(!!edRoot()).to.equal(true);
    expect(edSave().disabled).to.equal(false);
    edSave().click();
    await until(() => d.calls.length === 2, 4000, 'call 2');
    d.calls[1].reject(new Error('raw secret'));
    await until(() => edMsg()?.textContent === L.editError, 4000, 'generic');
    edSave().click();
    await until(() => d.calls.length === 3, 4000, 'call 3');
    d.calls[2].resolve({ ...JSON.parse(JSON.stringify(createMockAdapter({ count: 12 }).db.get('m1'))) }); // same id → invalid
    await until(() => edMsg()?.textContent === L.editError, 4000, 'invalid result');
    expect(!!edRoot()).to.equal(true);
    expect(warns.some((w) => w.includes('createDerivative') && w.includes('same-id'))).to.equal(true);
    edSave().click();
    await until(() => d.calls.length === 4, 4000, 'call 4');
    d.calls[3].resolve({ id: 'n9', kind: 'image', status: 'ready', urls: {}, width: 10.5, height: 10 });
    await until(() => warns.some((w) => w.includes('(size)')), 4000, 'size rejected');
    expect(!!edRoot()).to.equal(true);
    expect(!!item('n9')).to.equal(false);
  });

  it('closing the picker while saving aborts the call and removes the editor at once', async () => {
    const { d } = await openReady();
    await view('m1');
    await openEditor();
    click(tool('orient'));
    q('.td-image-edit__flip-h', edRoot()).click();
    edSave().click();
    await until(() => d.calls.length === 1, 4000, 'call');
    host().close('programmatic');
    expect(d.calls[0].args.signal.aborted).to.equal(true);
    expect(!!document.body.querySelector(':scope > .td-image-edit')).to.equal(false);
  });

  it('selection.minSize: a crop whose output is below it disables save with the min-size message', async () => {
    const { d } = await openReady({ selection: { mode: 'single', minSize: { width: 1000 } } });
    await view('m1');
    await openEditor();
    click(tool('orient'));
    q('.td-image-edit__rotate-right', edRoot()).click(); // 800 × 1200 < 1000 wide
    await until(() => edSave().disabled && edMsg() && !edMsg().hidden, 2000, 'disabled');
    expect(edMsg().textContent).to.equal(L.sizeTooSmallWidth.replace('{w}', '1000'));
    q('.td-image-edit__rotate-left', edRoot()).click(); // back to 0°: nothing to save
    await until(() => !edMsg() || edMsg().hidden, 2000, 'message gone');
    click(tool('crop'));
    ratioBtns().find((b) => b.textContent === '1:1').click(); // 800 × 800
    await until(() => edSave().disabled && !edMsg().hidden, 2000, 'disabled again');
    expect(d.calls.length).to.equal(0);
  });

  it('selection.minSize + a source without a known size: save stays disabled ("sizeUnknown", fail closed); compare is locked while busy', async () => {
    const ad = createMockAdapter({ count: 12 });
    delete ad.db.get('m2').width;
    await openReady({ selection: { mode: 'single', minSize: { width: 100 } } }, { adapter: ad });
    await view('m2');
    await openEditor();
    click(tool('orient'));
    q('.td-image-edit__rotate-right', edRoot()).click();
    await until(() => edMsg() && !edMsg().hidden && edMsg().textContent === L.sizeUnknown, 2000, 'unknown message');
    expect(edSave().disabled).to.equal(true);
    await closeAll();
    await openReady({}, { adapter: ad });
    await view('m1');
    await openEditor();
    click(tool('orient'));
    q('.td-image-edit__rotate-right', edRoot()).click();
    edSave().click();
    await until(() => edSave().getAttribute('aria-busy') === 'true', 2000, 'busy');
    const cmp = q('.td-image-edit__compare', edRoot());
    expect(cmp.disabled).to.equal(true);
    cmp.click();
    expect(edRoot().hasAttribute('data-compare')).to.equal(false);  });

  it('dirty: Cancel asks (keep → stays; discard → closes); a dirty metadata form asks before the editor opens', async () => {
    const { assetFields } = await import('../../test/fixtures/media-adapter.js');
    await openReady({ assetFields: assetFields() });
    await view('m1');
    await openEditor();
    edCancel().click(); // nothing changed: closes at once
    await until(() => !edRoot(), 4000, 'clean cancel');
    await openEditor();
    click(tool('adjust'));
    const s = q('.td-image-edit__adjust[data-key="brightness"] td-slider', edRoot());
    s.setAttribute('value', '30');
    s.dispatchEvent(new CustomEvent('change', { detail: { value: 30 }, bubbles: true }));
    expect(edRoot().style.getPropertyValue('--_tdie-brightness')).to.equal('1.3');
    edCancel().click();
    const modalBtn = (label) => [...document.querySelectorAll('.td-modal:not([data-state="closing"]) button')]
      .find((b) => b.textContent.trim() === label);
    await until(() => modalBtn(L.keepEditing), 4000, 'keep button');
    modalBtn(L.keepEditing).click();
    await wait(400);
    expect(!!edRoot(), 'kept').to.equal(true);
    edCancel().click();
    await until(() => modalBtn(L.discard), 4000, 'discard button');
    modalBtn(L.discard).click();
    await until(() => !edRoot(), 4000, 'discarded');
    // a dirty metadata form first
    const input = q('.td-media-picker__field[data-key="title"] input');
    input.focus();
    await sendKeys({ type: 'Z' });
    await until(() => !q('.td-media-picker__save')?.hasAttribute('disabled'), 4000, 'form dirty');
    await until(() => !document.querySelector('.td-media-picker__confirm-text'), 4000, 'old confirm gone');
    press(editBtn());
    await until(() => modalBtn(L.keepEditing), 4000, 'form confirm');
    expect(!!edRoot()).to.equal(false);
    modalBtn(L.discard).click();
    await until(() => edRoot()?.getAttribute('data-state') === 'open', 4000, 'editor after discard');
  });
});

describe('v0.161.0 selection rules + provenance (R1-2, R1-3)', () => {
  it('multiple: replaces the selected source in place; a source that is not selected never appends', async () => {
    const { d, ad, promise } = await openReady({ selection: { mode: 'multiple', maxItems: 2 } });
    click(item('m1').querySelector('.td-media-grid__tick'));
    await until(() => ticked('m1'), 4000, 'm1');
    click(item('m2').querySelector('.td-media-grid__tick'));
    await until(() => ticked('m2'), 4000, 'm2');
    await view('m1');
    await openEditor();
    click(tool('orient'));
    q('.td-image-edit__flip-v', edRoot()).click();
    edSave().click();
    await until(() => d.calls.length === 1, 4000, 'call');
    expect(d.calls[0].args.edits.flip).to.deep.equal({ horizontal: false, vertical: true });
    d.calls[0].resolve(made(ad, 'm1', 'n1'));
    await until(() => ticked('n1') && !ticked('m1'), 4000, 'swapped');
    await view('m3');
    await openEditor();
    click(tool('orient'));
    q('.td-image-edit__rotate-left', edRoot()).click();
    edSave().click();
    await until(() => d.calls.length === 2, 4000, 'call 2');
    d.calls[1].resolve(made(ad, 'm3', 'n3'));
    await until(() => !!item('n3') && !edRoot(), 4000, 'n3 shown');
    expect(ticked('n3')).to.equal(false);
    confirmBtn().click();
    const out = await promise;
    expect(out.selection.map((s) => s.assetId)).to.deep.equal(['n1', 'm2']);
    expect(out.selection[0].usage.derivedFromAssetId).to.equal('m1');
    expect('derivedFromAssetId' in out.selection[1].usage).to.equal(false);
  });

  it('single: a new image replaces another selection; an id already in the grid is updated in place (no duplicate)', async () => {
    const { d, ad, promise } = await openReady({ selection: { mode: 'single' } });
    click(opener('m2'));
    await until(() => ticked('m2'), 4000, 'm2');
    await view('m1');
    await openEditor();
    click(tool('orient'));
    q('.td-image-edit__rotate-right', edRoot()).click();
    edSave().click();
    await until(() => d.calls.length === 1, 4000, 'call');
    const again = made(ad, 'm1', 'm3'); // the server answers an id the grid already shows
    d.calls[0].resolve(again);
    await until(() => ticked('m3') && !edRoot(), 4000, 'm3 selected');
    expect(items().filter((i) => i.getAttribute('data-id') === 'm3').length).to.equal(1);
    expect(ticked('m2')).to.equal(false);
    confirmBtn().click();
    const out = await promise;
    expect(out.selection[0].assetId).to.equal('m3');
    expect(out.selection[0].usage.derivedFromAssetId).to.equal('m1');
  });

  it('the post-Chèn crop step is unchanged (crop dialog, not the editor)', async () => {
    const { promise } = await openReady({ crop: { enabled: true, aspectRatio: 1 } });
    click(opener('m1'));
    await until(() => ticked('m1'), 4000, 'm1');
    confirmBtn().click();
    await until(() => live('.td-crop-dialog')?.getAttribute('data-state') === 'open', 4000, 'crop step');
    expect(!!edRoot()).to.equal(false);
    expect(live('.td-crop-dialog').classList.contains('td-image-edit')).to.equal(false);
    live('.td-crop-dialog').querySelector('.td-crop-dialog__cancel').click();
    host().close('programmatic');
    await promise;
  });
});

describe('v0.161.0 td-cropper private orientation hook', () => {
  async function mount() {
    const el = document.createElement('td-cropper');
    el.setAttribute('natural-width', '1200');
    el.setAttribute('natural-height', '800');
    el.setAttribute('src', '/test/fixtures/1.svg');
    box.appendChild(el);
    await until(() => el.getAttribute('data-state') === 'ready', 4000, 'cropper ready');
    return el;
  }
  it('no orientation = no data-orient / CSSOM; 90° keeps the crop in source space and maps arrows / ratios', async () => {
    const el = await mount();
    expect(el.hasAttribute('data-orient')).to.equal(false);
    expect(el.style.getPropertyValue('--_tdc-rot')).to.equal('');
    el.crop = { x: 0.25, y: 0.25, width: 0.25, height: 0.25 };
    el._setOrientation({ rotate: 90 });
    expect(el.hasAttribute('data-orient')).to.equal(true);
    expect(el.style.getPropertyValue('--_tdc-rot')).to.equal('90deg');
    const before = el.crop.normalized;
    expect(before.x).to.equal(0.25);
    // ArrowRight on screen = towards the source's top (y decreases) after a clockwise quarter turn
    const b = el.querySelector('.td-cropper__box');
    b.focus();
    b.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const after = el.crop.normalized;
    expect(after.x).to.equal(before.x);
    expect(after.y < before.y).to.equal(true);
    // a shown 16:9 preset is a 9:16 box in source space
    el.presets = [{ label: '16:9', ratio: 16 / 9 }, { label: 'Tự do', ratio: null }];
    el._selectPreset(0, true);
    const p = el.crop.pixels;
    expect(Math.abs(p.height / p.width - 16 / 9) < 0.02).to.equal(true);
    el._setOrientation(null);
    expect(el.hasAttribute('data-orient')).to.equal(false);
    expect(el.style.getPropertyValue('--_tdc-rot')).to.equal('');
  });
});
