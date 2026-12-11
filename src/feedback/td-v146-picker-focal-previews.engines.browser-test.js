import { expect } from '@esm-bundle/chai';

// v0.146.0 — focalPreviews reaches the picker's focal step (the shipped picker + dialog + cropper, no stub), directly and
// through <td-media-field focal-previews>. Every wait is on a real signal (dialog / cropper data-state, the outcome promise).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const { TdMediaPicker } = await import('./td-media-picker.js');
const { TdModal } = await import('./td-modal.js');
await import('../form/td-media-field.js');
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
const cropRoot = () => live('.td-crop-dialog');
const q = (sel, root = pickerRoot()) => root?.querySelector(sel) || null;
const item = (id) => [...(pickerRoot()?.querySelectorAll('[data-td-media-item]') || [])].find((i) => i.getAttribute('data-id') === id) || null;
const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0 }));
const confirmBtn = () => q('.td-media-picker__confirm');
const cropper = () => q('td-cropper', cropRoot());
const strip = () => q('.td-crop-dialog__previews', cropRoot());

async function select(id) {
  await until(() => item(id), 4000, `${id} listed`);
  click(item(id).querySelector('[data-td-media-open]'));
  await until(() => !confirmBtn().hasAttribute('disabled'), 4000, `${id} selected`);
}
async function openStep() {
  confirmBtn().click();
  await until(() => cropRoot()?.getAttribute('data-state') === 'open', 4000, 'crop dialog open');
  await until(() => cropper()?.getAttribute('data-state') === 'ready', 4000, 'cropper ready');
}

const PREV3 = [{ label: '16:9', ratio: 16 / 9 }, { label: '4:5', ratio: 0.8 }, { label: '1:1', ratio: 1 }];
const extra = [];
afterEach(async () => {
  TdMediaPicker.configureDefaults({ adapter: createMockAdapter() });
  for (const h of document.querySelectorAll('td-media-picker')) if (h.isOpen) h.close('programmatic');
  TdModal.closeAll();
  await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-crop-dialog, :scope > .td-modal'), 4000, 'all closed').catch(() => {});
  document.querySelectorAll('td-media-picker').forEach((h) => h.remove());
  extra.splice(0).forEach((f) => f());
});

const finish = async (promise) => {
  q('.td-crop-dialog__confirm', cropRoot()).click();
  return promise;
};

describe('td-media-picker focalPreviews → the focal step (v0.146.0)', () => {
  it('open({ focalPreviews }) → one strip with that many frames, captions and the group label', async () => {
    const promise = TdMediaPicker.open({ autoSelectFirst: false, adapter: createMockAdapter(), crop: { mode: 'focal' }, focalPreviews: PREV3 });
    await select('m60');
    await openStep();
    const s = strip();
    expect(s, 'strip').to.not.equal(null);
    expect(s.querySelectorAll('.td-crop-dialog__preview').length).to.equal(3);
    expect([...s.querySelectorAll('.td-crop-dialog__preview-caption')].map((c) => c.textContent)).to.deep.equal(['16:9', '4:5', '1:1']);
    const out = await finish(promise);
    expect(out.status).to.equal('selected');
  });

  it('configureDefaults({ focalPreviews }) works; an invalid item is dropped (one warning)', async () => {
    const warns = [];
    const w = console.warn;
    console.warn = (...a) => warns.push(a.join(' '));
    try {
      TdMediaPicker.configureDefaults({ adapter: createMockAdapter(), focalPreviews: [PREV3[0], { label: '', ratio: 2 }, PREV3[1]] });
      const promise = TdMediaPicker.open({ autoSelectFirst: false, crop: { mode: 'focal' } });
      await select('m60');
      await openStep();
      expect(strip().querySelectorAll('.td-crop-dialog__preview').length).to.equal(2);
      await finish(promise);
    } finally { console.warn = w; }
    expect(warns.filter((m) => m.includes('focalPreviews')).length).to.be.at.most(1);
  });

  it('no focalPreviews → no strip; box mode ignores them; an empty array → no strip', async () => {
    let promise = TdMediaPicker.open({ autoSelectFirst: false, adapter: createMockAdapter(), crop: { mode: 'focal' } });
    await select('m60');
    await openStep();
    expect(strip()).to.equal(null);
    await finish(promise);
    await until(() => !pickerRoot() && !cropRoot(), 4000, 'closed');

    promise = TdMediaPicker.open({ autoSelectFirst: false, adapter: createMockAdapter(), crop: { mode: 'focal' }, focalPreviews: [] });
    await select('m60');
    await openStep();
    expect(strip()).to.equal(null);
    await finish(promise);
    await until(() => !pickerRoot() && !cropRoot(), 4000, 'closed 2');

    promise = TdMediaPicker.open({ autoSelectFirst: false, adapter: createMockAdapter(), crop: { enabled: true, aspectRatio: 1 }, focalPreviews: PREV3 });
    await select('m60');
    await openStep();
    expect(strip()).to.equal(null);
    await finish(promise);
  });
});

describe('td-media-field focal-previews → the picker focal step (v0.146.0)', () => {
  const mount = (attrs) => {
    const form = document.createElement('form');
    const el = document.createElement('td-media-field');
    for (const [k, v] of Object.entries({ name: 'og', usage: '', croppable: '', 'crop-mode': 'focal', ...attrs })) el.setAttribute(k, v);
    el.adapter = createMockAdapter();
    form.appendChild(el);
    document.body.appendChild(form);
    extra.push(() => form.remove());
    return el;
  };
  it('focal-previews JSON → the strip in the picker step; a second field without it → none', async () => {
    const el = mount({ 'focal-previews': JSON.stringify(PREV3.slice(0, 2)) });
    el.querySelector('.td-media-field__open').click();
    await until(() => pickerRoot(), 4000, 'picker open');
    await select('m60');
    await openStep();
    expect(strip().querySelectorAll('.td-crop-dialog__preview').length).to.equal(2);
    q('.td-crop-dialog__confirm', cropRoot()).click();
    await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-crop-dialog'), 4000, 'closed');

    const plain = mount({});
    plain.querySelector('.td-media-field__open').click();
    await until(() => pickerRoot(), 4000, 'picker open 2');
    await select('m60');
    await openStep();
    expect(strip()).to.equal(null);
  });

  it('invalid focal-previews JSON → no strip, picker still works', async () => {
    const w = console.warn;
    console.warn = () => {};
    try {
      const el = mount({ 'focal-previews': '{nope' });
      el.querySelector('.td-media-field__open').click();
      await until(() => pickerRoot(), 4000, 'picker open');
      await select('m60');
      await openStep();
      expect(strip()).to.equal(null);
    } finally { console.warn = w; }
  });

  it('a present but invalid / empty focal-previews overrides pickerOptions.focalPreviews (no strip)', async () => {
    const w = console.warn;
    console.warn = () => {};
    try {
      for (const bad of ['{nope', '[]']) {
        const el = mount({ 'focal-previews': bad });
        el.pickerOptions = { focalPreviews: PREV3 };
        el.querySelector('.td-media-field__open').click();
        await until(() => pickerRoot(), 4000, `picker open (${bad})`);
        await select('m60');
        await openStep();
        expect(strip(), bad).to.equal(null);
        q('.td-crop-dialog__confirm', cropRoot()).click();
        await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-crop-dialog'), 4000, 'closed');
      }
    } finally { console.warn = w; }
  });

  it('no focal-previews attribute → pickerOptions.focalPreviews applies', async () => {
    const el = mount({});
    el.pickerOptions = { focalPreviews: PREV3 };
    el.querySelector('.td-media-field__open').click();
    await until(() => pickerRoot(), 4000, 'picker open');
    await select('m60');
    await openStep();
    expect(strip().querySelectorAll('.td-crop-dialog__preview').length).to.equal(3);
  });
});
