import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';

// v0.161.1 — the picker's default labels follow the session's media kind: one kind → its noun (ảnh / video / tệp), mixed
// or unrestricted kinds → "media"; image-only keeps the pre-0.161.1 wording; a site's messages / labels override wins
// for every key in every kind. Chromium, Firefox AND WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const { TdMediaPicker } = await import('./td-media-picker.js');
const { TdModal } = await import('./td-modal.js');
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
const pickerRoot = () => [...document.body.querySelectorAll(':scope > .td-media-picker')].find((r) => r.getAttribute('data-state') !== 'closing') || null;
const q = (sel, root = pickerRoot()) => root?.querySelector(sel) || null;
const items = () => [...(pickerRoot()?.querySelectorAll('[data-td-media-item]') || [])];
const empty = () => q('.td-media-picker__empty');
const emptyShown = () => !!empty() && !empty().hidden;
const actionBtns = () => [...(empty()?.querySelectorAll('.td-empty-state__actions button') || [])];
const uploadRoot = () => [...document.body.querySelectorAll(':scope > .td-media-picker-upload')].find((r) => r.getAttribute('data-state') !== 'closing') || null;
const itemsHead = () => q('.td-media-picker__items-heading');
const headText = () => itemsHead().firstChild.nodeValue.trim(); // the count sits in a child element

async function openSettled(opts = {}, adOpts = {}) {
  const ad = opts.adapter || createMockAdapter(adOpts);
  const promise = TdMediaPicker.open({ autoSelectFirst: false, ...opts, adapter: ad });
  await until(() => pickerRoot()?.getAttribute('data-state') === 'open', 4000, 'open');
  await until(() => getComputedStyle(pickerRoot().querySelector('.td-media-picker__dialog')).transform === 'none', 4000, 'open motion');
  const dialog = q('.td-media-picker__dialog');
  let done = false;
  Promise.all(dialog.getAnimations().map((a) => a.finished.catch(() => {}))).then(() => { done = true; });
  await until(() => done, 4000, 'open transition finished');
  await until(() => items().length > 0 || emptyShown(), 4000, 'first page');
  return { ad, promise, root: pickerRoot() };
}

async function closeAll() {
  for (const h of document.querySelectorAll('td-media-picker')) if (h.isOpen) h.close('programmatic');
  TdModal.closeAll();
  await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-modal, :scope > .td-media-picker-upload'), 4000, 'closed').catch(() => {});
  document.querySelectorAll('td-media-picker').forEach((h) => h.remove());
}

const extra = [];
afterEach(async () => {
  await closeAll();
  extra.splice(0).forEach((f) => f());
  await setViewport({ width: 1280, height: 800 });
});

function setLabel(k, v) {
  const had = Object.prototype.hasOwnProperty.call(TdMediaPicker.labels, k);
  const old = TdMediaPicker.labels[k];
  TdMediaPicker.labels[k] = v;
  extra.push(() => { if (had) TdMediaPicker.labels[k] = old; else delete TdMediaPicker.labels[k]; });
}

const NO_MATCH = 'khong-co-gi-khop-xyz';

/** [name, selection, noun] — the sessions every wording test runs through */
const KINDS = [
  ['image only', { kinds: ['image'] }, 'ảnh'],
  ['video only', { kinds: ['video'] }, 'video'],
  ['file only', { kinds: ['file'] }, 'tệp'],
  ['mixed kinds', { kinds: ['image', 'video'] }, 'media'],
  ['unrestricted kinds', undefined, 'media'],
];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const sel = (selection) => (selection ? { selection } : {});

describe('v0.161.1 td-media-picker — default labels by media kind', () => {
  for (const [name, selection, n] of KINDS) {
    it(`${name}: empty library (title, hint, upload action)`, async () => {
      await openSettled(sel(selection), { count: 0 });
      expect(empty().getAttribute('data-variant')).to.equal('library');
      expect(empty().getAttribute('title')).to.equal(`Chưa có ${n} nào`);
      // v0.163.0: emptyLibraryHint default '' → title only (no message attribute, no message node)
      expect(empty().hasAttribute('message')).to.equal(false);
      expect(empty().querySelector('.td-empty-state__message') === null).to.equal(true);
      expect(actionBtns().map((b) => b.textContent)).to.deep.equal([`Tải ${n} lên`]);
    });

    it(`${name}: empty library without upload`, async () => {
      await openSettled(sel(selection), { count: 0, upload: false, uploadFromUrl: false });
      expect(empty().getAttribute('title')).to.equal(`Chưa có ${n} nào`);
      expect(empty().getAttribute('message')).to.equal(`${cap(n)} tải lên sẽ hiện ở đây`);
    });

    it(`${name}: filtered empty state`, async () => {
      await openSettled({ ...sel(selection), initialQuery: NO_MATCH }, {});
      await until(() => emptyShown() && empty().getAttribute('data-variant') === 'filtered', 4000, 'filtered');
      expect(empty().getAttribute('title')).to.equal(`Không tìm thấy ${n} phù hợp`);
    });

    it(`${name}: the detail pane's empty state`, async () => {
      await openSettled(sel(selection), { count: 0 });
      const d = q('.td-media-picker__detail-empty');
      expect(d.getAttribute('title')).to.equal(`Chọn một ${n} để xem chi tiết`);
      // v0.163.0: detailEmptyHint default '' → title only
      expect(d.hasAttribute('message')).to.equal(false);
      expect(d.querySelector('.td-empty-state__message') === null).to.equal(true);
    });

    it(`${name}: URL upload tab`, async () => {
      await openSettled(sel(selection), { count: 0 });
      actionBtns()[0].click();
      await until(() => uploadRoot(), 4000, 'upload dialog');
      expect(q('.td-media-picker-upload__desc', uploadRoot()).textContent).to.contain(`Nhập URL ${n} để tải trực tiếp.`);
      expect(q('td-input-field', uploadRoot()).getAttribute('aria-label')).to.equal(`URL ${n}`);
    });

    it(`${name}: collection cards (count + accessible name)`, async () => {
      await openSettled({ ...sel(selection), collections: { showWithoutQuery: true } }, { collections: true });
      const c = await until(() => pickerRoot().querySelector('.td-media-picker__coll[data-id="c1"]'), 4000, 'collection card');
      expect(c.querySelector('.td-media-picker__coll-count').textContent).to.match(new RegExp(`^\\d+ ${n}$`));
      expect(c.getAttribute('aria-label')).to.match(new RegExp(`^Bộ sưu tập 1, \\d+ ${n}$`));
    });
  }

  it('v0.163.0 defaults: hints are title-only (empty), thumbGate is short', () => {
    expect(TdMediaPicker.labels.emptyLibraryHint).to.equal('');
    expect(TdMediaPicker.labels.detailEmptyHint).to.equal('');
    expect(TdMediaPicker.labels.thumbGate).to.equal('Thao tác quá nhanh, thử lại sau giây lát');
  });

  it('v0.163.0: a site hint still shows (messages win over the empty default)', async () => {
    await openSettled({ messages: { emptyLibraryHint: 'Kéo thả vào đây', detailEmptyHint: 'Chọn từ danh sách' } }, { count: 0 });
    expect(empty().getAttribute('message')).to.equal('Kéo thả vào đây');
    expect(empty().querySelector('.td-empty-state__message').textContent).to.equal('Kéo thả vào đây');
    expect(q('.td-media-picker__detail-empty').querySelector('.td-empty-state__message').textContent).to.equal('Chọn từ danh sách');
  });

  it('image only: the pre-0.161.1 wording, byte for byte', async () => {
    await openSettled({ selection: { kinds: ['image'] } }, { count: 0 });
    expect(empty().getAttribute('title')).to.equal('Chưa có ảnh nào');
    expect(empty().hasAttribute('message')).to.equal(false); // v0.163.0: title only
    expect(empty().querySelector('.td-empty-state__message') === null).to.equal(true);
    expect(actionBtns().map((b) => b.textContent)).to.deep.equal(['Tải ảnh lên']);
    const d = q('.td-media-picker__detail-empty');
    expect(d.getAttribute('title')).to.equal('Chọn một ảnh để xem chi tiết');
    expect(d.hasAttribute('message')).to.equal(false);
    expect(d.querySelector('.td-empty-state__message') === null).to.equal(true);
  });

  it('the grid heading: image "Ảnh", video "Video", file "File", mixed / unrestricted "Media"', async () => {
    for (const [selection, text] of [[{ kinds: ['image'] }, 'Ảnh'], [{ kinds: ['video'] }, 'Video'], [{ kinds: ['file'] }, 'File'],
      [{ kinds: ['image', 'video'] }, 'Media'], [undefined, 'Media']]) {
      await openSettled({ ...sel(selection), collections: { showWithoutQuery: true } }, { collections: true });
      await until(() => pickerRoot().querySelector('.td-media-picker__coll'), 4000, 'strip');
      expect(headText(), JSON.stringify(selection)).to.equal(text);
      await closeAll();
    }
  });

  it('a mixed-kinds session names no single kind anywhere in the default empty / detail texts', async () => {
    await openSettled({ selection: { kinds: ['image', 'video'] } }, { count: 0 });
    // v0.163.0: the hints are title-only (no message attribute) — the visible texts are the titles + the action
    const texts = [empty().getAttribute('title'), actionBtns()[0].textContent, q('.td-media-picker__detail-empty').getAttribute('title'),
      empty().textContent, q('.td-media-picker__detail-empty').textContent];
    for (const t of texts) expect(String(t).toLowerCase(), t).to.not.contain('ảnh');
  });
});

describe('v0.161.1 td-media-picker — an override wins in every kind', () => {
  for (const [name, selection] of KINDS) {
    it(`${name}: per-open messages`, async () => {
      await openSettled({ ...sel(selection), messages: { emptyLibrary: 'Kho trống', emptyLibraryHint: 'Thêm vào', uploadAction: 'Đưa lên',
        detailEmpty: 'Chưa chọn', detailEmptyHint: 'Bấm một dòng' } }, { count: 0 });
      expect(empty().getAttribute('title')).to.equal('Kho trống');
      expect(empty().getAttribute('message')).to.equal('Thêm vào');
      expect(actionBtns().map((b) => b.textContent)).to.deep.equal(['Đưa lên']);
      const d = q('.td-media-picker__detail-empty');
      expect(d.getAttribute('title')).to.equal('Chưa chọn');
      expect(d.getAttribute('message')).to.equal('Bấm một dòng');
    });

    it(`${name}: messages as a function + emptyFiltered`, async () => {
      await openSettled({ ...sel(selection), initialQuery: NO_MATCH, messages: { emptyFiltered: () => 'Không có kết quả' } }, {});
      await until(() => emptyShown() && empty().getAttribute('data-variant') === 'filtered', 4000, 'filtered');
      expect(empty().getAttribute('title')).to.equal('Không có kết quả');
    });

    it(`${name}: TdMediaPicker.labels (static)`, async () => {
      setLabel('emptyLibrary', 'Thư viện trống');
      setLabel('emptyLibraryHintNoUpload', 'Chưa có gì');
      setLabel('detailEmpty', 'Hãy chọn');
      await openSettled(sel(selection), { count: 0, upload: false, uploadFromUrl: false });
      expect(empty().getAttribute('title')).to.equal('Thư viện trống');
      expect(empty().getAttribute('message')).to.equal('Chưa có gì');
      expect(q('.td-media-picker__detail-empty').getAttribute('title')).to.equal('Hãy chọn');
    });

    it(`${name}: collection + URL tab messages`, async () => {
      await openSettled({ ...sel(selection), collections: { showWithoutQuery: true },
        messages: { collectionCount: '{n} mục', collectionName: '{label} ({n})', urlLabel: 'Địa chỉ', urlDescriptionAny: 'Dán địa chỉ.' } }, { collections: true });
      const c = await until(() => pickerRoot().querySelector('.td-media-picker__coll[data-id="c1"]'), 4000, 'collection card');
      expect(c.querySelector('.td-media-picker__coll-count').textContent).to.match(/^\d+ mục$/);
      expect(c.getAttribute('aria-label')).to.match(/^Bộ sưu tập 1 \(\d+\)$/);
      q('.td-media-picker__upload-btn').click();
      await until(() => uploadRoot(), 4000, 'upload dialog');
      expect(q('td-input-field', uploadRoot()).getAttribute('aria-label')).to.equal('Địa chỉ');
      expect(q('.td-media-picker-upload__desc', uploadRoot()).textContent).to.contain('Dán địa chỉ.');
    });
  }

  it('itemsHeading: messages and labels win over kind.video / kind.file / "Media"', async () => {
    for (const selection of [{ kinds: ['video'] }, { kinds: ['file'] }, { kinds: ['image', 'video'] }, undefined]) {
      await openSettled({ ...sel(selection), collections: { showWithoutQuery: true }, messages: { itemsHeading: 'Tất cả mục' } }, { collections: true });
      await until(() => pickerRoot().querySelector('.td-media-picker__coll'), 4000, 'strip');
      expect(headText(), JSON.stringify(selection)).to.equal('Tất cả mục');
      await closeAll();
    }
    setLabel('itemsHeading', 'Mục');
    for (const selection of [{ kinds: ['video'] }, { kinds: ['image', 'video'] }]) {
      await openSettled({ ...sel(selection), collections: { showWithoutQuery: true } }, { collections: true });
      await until(() => pickerRoot().querySelector('.td-media-picker__coll'), 4000, 'strip');
      expect(headText(), JSON.stringify(selection)).to.equal('Mục');
      await closeAll();
    }
  });

  it('the legacy empty / emptyHint overrides still win for a video session', async () => {
    await openSettled({ selection: { kinds: ['video'] }, messages: { empty: 'Thư viện trống' } }, { count: 0 });
    expect(empty().getAttribute('title')).to.equal('Thư viện trống');
    expect(empty().hasAttribute('message')).to.equal(false);
  });
});
