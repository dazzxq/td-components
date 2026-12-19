import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';

// v0.138.0 — single-mode <td-media-picker>: the `autoSelectFirst` pick is PROVISIONAL (it follows every filter change until the
// user changes the selection) and a selection that is not in the grid is named by the footer chip "Đang chọn: {tên} ×".
// Chromium, Firefox AND WebKit (group `engines`). Helpers copied from td-v067-media-picker-auto-select.engines.browser-test.js.
// Mock adapter: test/fixtures/media-adapter.js (m60 newest first; `scope: 'mine'` = odd ids; collection c1 = m57, m53, …).
// DOM nodes are compared as booleans (a failing chai assertion carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const { TdMediaPicker } = await import('./td-media-picker.js');
const { TdModal } = await import('./td-modal.js');
const { createMockAdapter } = await import('../../test/fixtures/media-adapter.js');

const extra = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = (n = 2) => new Promise((r) => {
  const f = () => (--n <= 0 ? r() : requestAnimationFrame(f));
  requestAnimationFrame(f);
});
async function until(fn, ms = 3000, what = 'condition') {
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
const peek = (p, ms = 30) => Promise.race([p, wait(ms).then(() => PENDING)]);
const pickerRoot = () => [...document.body.querySelectorAll(':scope > .td-media-picker')].find((r) => r.getAttribute('data-state') !== 'closing') || null;
const q = (sel, root = pickerRoot()) => root?.querySelector(sel) || null;
const grid = () => q('td-media-grid');
const items = () => [...(pickerRoot()?.querySelectorAll('[data-td-media-item]') || [])];
const ids = () => items().map((i) => i.getAttribute('data-id'));
const item = (id) => items().find((i) => i.getAttribute('data-id') === id) || null;
const opener = (id) => item(id)?.querySelector('[data-td-media-open]') || null;
const tick = (id) => item(id)?.querySelector('.td-media-grid__tick') || null;
const live = () => q('.td-media-picker__live')?.textContent || '';
const confirmBtn = () => q('.td-media-picker__confirm');
const btnText = (b) => (b?.textContent || '').trim();
const chip = () => q('.td-media-picker__clear');
/** the footer chip of `multiple` carries the count */
const selCount = () => Number(chip()?.getAttribute('data-count') || 0);
const searchHost = () => q('.td-media-picker__search');
const searchInput = () => q('.td-media-picker__search input');
const click = (el, init = {}) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0, ...init }));
const press = (tdBtn) => click(tdBtn.querySelector('button') || tdBtn);
const assetName = (id) => `anh-${id.slice(1)}.jpg`;
/** the cards ticked in the grid, in DOM order, as one string ('' = none) */
const ticked = () => (grid()?.selectedIds || []).join();
const disabled = () => confirmBtn().hasAttribute('disabled');
const nextBtn = () => q('.td-media-picker__next');
const prevBtn = () => q('.td-media-picker__prev');
const rejectGet = (call) => call.reject(Object.assign(new Error('raw'), { code: 'not-found' }));
const file = (name = 'moi.png', type = 'image/png') => new File([new Uint8Array([137, 80, 78, 71])], name, { type });
const uploadRoot = () => [...document.body.querySelectorAll(':scope > .td-media-picker-upload')].find((r) => r.getAttribute('data-state') !== 'closing') || null;
const dropzone = () => uploadRoot()?.querySelector('td-dropzone') || null;
// collections (K8) — same selectors as td-v066-media-picker-collections.engines.browser-test.js
const strip = () => q('.td-media-picker__colls');
const stripShown = () => !!strip() && !strip().hidden;
const cards = () => [...(pickerRoot()?.querySelectorAll('.td-media-picker__coll') || [])];
const card = (id) => cards().find((b) => b.getAttribute('data-id') === id) || null;
const inColl = () => !!q('.td-media-picker__crumbs') && !q('.td-media-picker__crumbs').hidden;
const backBtn = () => q('.td-media-picker__coll-back');
const lastList = (ad) => ad.calls.list.at(-1).args[0];

/** the detail panel shows `id` and its get() settled (the preview is final) */
async function detailReady(id, name = assetName(id)) {
  await until(() => q('.td-media-picker__detail-name')?.textContent === name
    && !q('.td-media-picker__detail').hasAttribute('data-loading'), 3000, `detail ${id}`);
  await wait(0);
}
/** every text written to the picker's live region, in order */
function liveLog() {
  const log = [];
  const mo = new MutationObserver(() => {
    const t = document.querySelector('.td-media-picker__live')?.textContent;
    if (t && log.at(-1) !== t) log.push(t);
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  extra.push(() => mo.disconnect());
  return log;
}
/** `selection-change` details (USER changes only), listened on the document BEFORE the open */
function selEvents() {
  const log = [];
  const fn = (e) => log.push(e.detail);
  document.addEventListener('selection-change', fn);
  extra.push(() => document.removeEventListener('selection-change', fn));
  return log;
}
function opErrors() {
  const log = [];
  const fn = (e) => log.push(e.detail);
  document.addEventListener('operation-error', fn);
  extra.push(() => document.removeEventListener('operation-error', fn));
  return log;
}
/** console.warn captured (the initialIds transaction warns once per id it cannot load) */
function captureWarns() {
  const warns = [];
  const orig = console.warn;
  console.warn = (...a) => { warns.push(a.join(' ')); };
  extra.push(() => { console.warn = orig; });
  return warns;
}

async function open(opts = {}, adOpts = {}) {
  const ad = opts.adapter || createMockAdapter(adOpts);
  const promise = TdMediaPicker.open({ ...opts, adapter: ad });
  await frames(3);
  return { ad, promise, root: pickerRoot() };
}
async function openReady(opts = {}, adOpts = {}) {
  const r = await open(opts, adOpts);
  await until(() => items().length > 0 || q('.td-media-picker__empty:not([hidden])'), 3000, 'first page');
  return r;
}
/** commit a query now (value + input + Enter, like the other picker suites) */
function search(text) {
  const input = searchHost();
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, composed: true }));
}
/** the grid shows the page of the last list request */
async function pageSettled(ad, what = 'page settled') {
  await until(() => ad.calls.list.length && ad.calls.list.every((c) => c.settled)
    && q('.td-media-picker__results')?.getAttribute('aria-busy') === 'false', 3000, what);
}
async function closeAll() {
  for (const h of document.querySelectorAll('td-media-picker')) {
    if (h.isOpen) h.close('programmatic');
  }
  TdModal.closeAll();
  await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-media-picker-upload, :scope > .td-modal'), 3000, 'all closed').catch(() => {});
  document.querySelectorAll('td-media-picker').forEach((h) => h.remove());
}

beforeEach(async () => {
  await setViewport({ width: 1280, height: 800 });
});
afterEach(async () => {
  TdMediaPicker.configureDefaults({});
  await closeAll();
  extra.splice(0).forEach((f) => f());
  await setViewport({ width: 1280, height: 800 });
  await wait(50);
});


const host = () => document.querySelector('td-media-picker');
const sheet = () => [...document.body.querySelectorAll(':scope > .td-media-picker-filters')].find((r) => r.getAttribute('data-state') === 'open') || null;
// the footer count chip (multiple); v0.160.1: a single picker names an off-grid selection in the strip above the grid
const chipShown = () => !!chip() && !chip().hidden;
const chipName = () => chip()?.getAttribute('label') || '';
const cur = () => q('.td-media-picker__current');
const curShown = () => !!cur() && !cur().hidden;
const curName = () => cur()?.textContent.trim() || '';
const curClear = () => q('.td-media-picker__current-clear');
const emptyBtns = () => [...(q('.td-media-picker__empty')?.querySelectorAll('.td-empty-state__actions button') || [])];
const cropRoot = () => [...document.body.querySelectorAll(':scope > .td-crop-dialog')].find((r) => r.getAttribute('data-state') !== 'closing') || null;
const failNetwork = (call) => call.reject(Object.assign(new Error('SQLSTATE secret'), { code: 'network' }));
const errorShown = () => q('.td-media-picker__error') && !q('.td-media-picker__error').hidden;
/** a search settled: the last list request carries `query` and every list call is done */
async function searchSettled(ad, text) {
  search(text);
  await until(() => ad.calls.list.at(-1).args[0].query === text, 3000, `query ${text} requested`);
  await pageSettled(ad);
}

describe('v0.138.0 single picker — the autoSelectFirst pick follows filter changes (cases 1-3, 9-11)', () => {
  it('1. a search that drops the auto-selected asset → the first result is selected, silently; "Chèn" returns it; no chip', async () => {
    const events = selEvents();
    const log = liveLog();
    const { ad, promise } = await open({ selection: { mode: 'single' } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    await searchSettled(ad, 'anh-1');
    await until(() => ids().length && ids().every((id) => assetName(id).includes('anh-1')), 3000, 'filtered grid');
    await until(() => ticked() === 'm19', 3000, 'm19 (first result) selected');
    expect(item('m19').hasAttribute('data-selected'), 'card ticked').to.equal(true);
    expect(disabled(), 'Chèn enabled').to.equal(false);
    expect(curShown(), 'the selection is in the grid: no chip').to.equal(false);
    await until(() => log.some((l) => /Đã chọn sẵn: anh-19\.jpg/.test(l)), 3000, 'announcement names the new pick');
    expect(events.length, 'no selection-change').to.equal(0);
    confirmBtn().click();
    expect((await promise).selection.map((s) => s.assetId)).to.deep.equal(['m19']);
  });

  it('2. nothing selectable in the result (only a processing asset / empty) → nothing selected, "Chèn" off, no chip; clearing the search selects the first again', async () => {
    const events = selEvents();
    const { ad } = await open({ selection: { mode: 'single' } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    await searchSettled(ad, 'anh-7'); // only m7, status processing
    await until(() => ids().join() === 'm7', 3000, 'only m7');
    expect(ticked(), 'm7 is not selectable').to.equal('');
    expect(disabled(), 'Chèn disabled').to.equal(true);
    expect(curShown(), 'no selection → no chip').to.equal(false);
    await searchSettled(ad, 'khong-co-gi-ca');
    await until(() => ids().length === 0, 3000, 'empty result');
    expect(disabled(), 'Chèn disabled (empty)').to.equal(true);
    expect(curShown()).to.equal(false);
    await searchSettled(ad, '');
    await until(() => ticked() === 'm60', 3000, 'the provisional state survived: m60 selected again');
    expect(disabled()).to.equal(false);
    expect(events.length, 'no selection-change anywhere').to.equal(0);
  });

  it('3a. a facet ("Của tôi") → the first result of the new list is selected', async () => {
    const events = selEvents();
    const { ad } = await open({ selection: { mode: 'single' } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    await until(() => q('.td-media-picker__facets td-toggle input'), 3000, 'facets');
    q('.td-media-picker__facets td-toggle input').click();
    await until(() => lastList(ad).filters.scope === 'mine', 3000, 'filtered request');
    await pageSettled(ad);
    await until(() => ticked() === 'm59', 3000, 'm59 (first odd id) selected');
    expect(disabled()).to.equal(false);
    expect(curShown()).to.equal(false);
    expect(events.length).to.equal(0);
  });

  it('3b. entering a collection and going back → the selection follows each list', async () => {
    const events = selEvents();
    const { ad } = await open({ selection: { mode: 'single' } }, { collections: true });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    search('anh'); // the strip shows for a query at the top level
    await until(() => stripShown() && cards().length > 0, 3000, 'collection strip');
    await pageSettled(ad);
    await until(() => ticked() === 'm60', 3000, 'm60 (first match) selected');
    click(card('c1'));
    await until(() => inColl() && lastList(ad).collectionId === 'c1', 3000, 'inside c1');
    await pageSettled(ad);
    await until(() => ticked() === 'm57', 3000, 'm57 (first of c1) selected');
    expect(curShown()).to.equal(false);
    press(backBtn());
    await until(() => !inColl() && lastList(ad).collectionId === null, 3000, 'back at the top level');
    await pageSettled(ad);
    await until(() => ticked() === 'm60', 3000, 'm60 selected again');
    expect(events.length).to.equal(0);
  });

  it('3c. "Xoá bộ lọc" of the empty state → the first asset of the unfiltered list is selected', async () => {
    const events = selEvents();
    const { ad } = await open({ selection: { mode: 'single' } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    await searchSettled(ad, 'khong-co-gi-ca');
    await until(() => emptyBtns().length === 1, 3000, 'the "Xoá bộ lọc" action');
    expect(disabled()).to.equal(true);
    emptyBtns()[0].click();
    await until(() => ticked() === 'm60', 3000, 'm60 selected after the reset');
    expect(searchInput().value).to.equal('');
    expect(disabled()).to.equal(false);
    expect(events.length).to.equal(0);
  });

  it('9. the filter sheet (< 1024) "Áp dụng" → the first asset of the filtered list is selected', async () => {
    await setViewport({ width: 768, height: 1024 });
    const events = selEvents();
    const { ad } = await open({ selection: { mode: 'single' } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    await until(() => q('.td-media-picker__filter-btn') && q('.td-media-picker__facet'), 3000, 'facets');
    q('.td-media-picker__filter-btn').click();
    await until(() => sheet(), 4000, 'sheet open');
    const tg = sheet().querySelector('.td-media-picker__facet[data-key="scope"] td-toggle');
    tg.setAttribute('checked', '');
    tg.dispatchEvent(new Event('change', { bubbles: true }));
    sheet().querySelector('.td-media-picker-filters__apply').click();
    await until(() => !sheet(), 4000, 'sheet closed');
    await until(() => lastList(ad).filters.scope === 'mine', 3000, 'filtered request');
    await pageSettled(ad);
    await until(() => ticked() === 'm59', 3000, 'm59 selected after Áp dụng');
    expect(disabled()).to.equal(false);
    expect(events.length).to.equal(0);
  });

  it('10. facet reconciliation drops an active filter → the reload selects the first asset of the new list', async () => {
    const events = selEvents();
    const { ad } = await open({ selection: { mode: 'single' }, initialFilters: { scope: 'mine' } });
    await until(() => ticked() === 'm59', 3000, 'm59 auto-selected (filtered open)');
    await until(() => q('.td-media-picker__facet[data-key="scope"]'), 3000, 'scope facet');
    const original = ad.facets;
    ad.facets = (req) => original(req).then((list) => list.filter((f) => f.key !== 'scope')); // the facet is gone
    const lists = ad.calls.list.length;
    host()._loadFacets({ fresh: true });
    await until(() => ad.calls.list.length > lists, 3000, 'reload after the reconciliation');
    await pageSettled(ad);
    expect(lastList(ad).filters && 'scope' in lastList(ad).filters, 'scope no longer requested').to.equal(false);
    await until(() => ticked() === 'm60', 3000, 'm60 selected by the reload');
    expect(disabled()).to.equal(false);
    expect(events.length).to.equal(0);
  });

  it('11. a filter change, the list fails, "Thử lại" → the first asset of the retried list is selected, silently', async () => {
    const events = selEvents();
    const ad = createMockAdapter({ manual: true });
    TdMediaPicker.open({ adapter: ad, selection: { mode: 'single' } });
    await until(() => ad.calls.list.length === 1, 3000, 'first list requested');
    ad.calls.list[0].resolve();
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    search('anh-1');
    await until(() => ad.calls.list.length === 2, 3000, 'search requested');
    failNetwork(ad.calls.list[1]);
    await until(errorShown, 3000, 'error shown');
    q('.td-media-picker__retry').click();
    await until(() => ad.calls.list.length === 3, 3000, 'retry requested');
    expect(ad.calls.list[2].args[0].query).to.equal('anh-1');
    ad.calls.list[2].resolve();
    await until(() => ticked() === 'm19', 3000, 'm19 selected by the retry');
    expect(disabled()).to.equal(false);
    expect(curShown()).to.equal(false);
    expect(events.length, 'no selection-change').to.equal(0);
  });

  it('6. crop: after a filter change "Chèn" opens the crop step for the ticked asset', async () => {
    const { ad, promise } = await open({ selection: { mode: 'single' }, crop: { enabled: true } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    await searchSettled(ad, 'anh-1');
    await until(() => ticked() === 'm19', 3000, 'm19 selected');
    confirmBtn().click();
    await until(() => cropRoot()?.getAttribute('data-state') === 'open', 4000, 'crop dialog open');
    const c = cropRoot().querySelector('td-cropper');
    await until(() => c.getAttribute('src'), 3000, 'cropper src');
    expect(new URL(c.getAttribute('src')).pathname, 'm19 image (m60 would be 4.svg)').to.equal('/test/fixtures/3.svg');
    await until(() => c.getAttribute('data-state') === 'ready', 4000, 'cropper ready');
    cropRoot().querySelector('.td-crop-dialog__confirm').click();
    expect((await promise).selection.map((s) => s.assetId)).to.deep.equal(['m19']);
  });
});

describe('v0.138.0 single picker — the "Đang chọn" strip (v0.160.1; was the footer chip) (cases 4, 5, 7, 8)', () => {
  it('4a. the user picks B, a search drops B → B stays selected, the strip names it, "Chèn" returns B', async () => {
    const events = selEvents();
    const { ad, promise } = await open({ selection: { mode: 'single' } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    expect(curShown(), 'in the grid: no chip').to.equal(false);
    click(opener('m58'));
    await until(() => ticked() === 'm58', 3000, 'm58 picked by the user');
    expect(events.length, 'the user pick is an event').to.equal(1);
    await searchSettled(ad, 'anh-1');
    await until(() => ids().length && ids().every((id) => assetName(id).includes('anh-1')), 3000, 'filtered grid');
    expect(ticked(), 'm58 is not in the grid').to.equal('');
    await until(curShown, 3000, 'chip shown');
    expect(curName()).to.equal('Đang chọn: anh-58.jpg');
    expect(curClear().getAttribute('aria-label')).to.equal('Bỏ chọn anh-58.jpg');
    expect(disabled(), 'Chèn enabled').to.equal(false);
    expect(events.length, 'a user pick ends the provisional state: no re-pick').to.equal(1);
    confirmBtn().click();
    expect((await promise).selection.map((s) => s.assetId)).to.deep.equal(['m58']);
  });

  it('4b. clicking the chip deselects (one selection-change, removedIds [B]), "Chèn" off, chip gone, focus on the search', async () => {
    const events = selEvents();
    const { ad } = await open({ selection: { mode: 'single' } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    click(opener('m58'));
    await until(() => ticked() === 'm58', 3000, 'm58 picked');
    await searchSettled(ad, 'anh-1');
    await until(curShown, 3000, 'chip shown');
    events.length = 0;
    press(curClear());
    await until(() => disabled(), 3000, 'Chèn disabled');
    expect(curShown(), 'chip hidden').to.equal(false);
    expect(events.length).to.equal(1);
    expect(events[0].removedIds).to.deep.equal(['m58']);
    expect(events[0].selection.length).to.equal(0);
    expect(document.activeElement === searchInput(), 'focus on the search input').to.equal(true);
  });

  it('5. the auto-selected asset is on page 1: page 2 shows the chip, page 1 hides it', async () => {
    const { ad } = await open({ selection: { mode: 'single' }, pageSize: 20 });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    expect(curShown()).to.equal(false);
    nextBtn().click();
    await until(() => ids()[0] === 'm40', 3000, 'page 2');
    await pageSettled(ad);
    expect(ticked(), 'm60 is not on page 2').to.equal('');
    await until(curShown, 3000, 'chip on page 2');
    expect(curName()).to.equal('Đang chọn: anh-60.jpg');
    expect(disabled()).to.equal(false);
    prevBtn().click();
    await until(() => ids()[0] === 'm60', 3000, 'page 1 back');
    await until(() => !curShown(), 3000, 'chip hidden on page 1');
    expect(ticked()).to.equal('m60');
  });

  it('7. multiple (autoSelectFirst: true) keeps the old contract: a search keeps m60, the chip is the count, never "Đang chọn"', async () => {
    const events = selEvents();
    const { ad } = await open({ autoSelectFirst: true, selection: { mode: 'multiple' } });
    await until(() => ticked() === 'm60', 3000, 'm60 auto-selected');
    await searchSettled(ad, 'anh-1');
    await until(() => ids().length && ids().every((id) => assetName(id).includes('anh-1')), 3000, 'filtered grid');
    expect(ticked(), 'm60 is not re-picked').to.equal('');
    expect(selCount(), 'still one selected').to.equal(1);
    expect(chipShown()).to.equal(true);
    expect(chipName().includes('Đang chọn'), 'not the single chip').to.equal(false);
    expect(btnText(confirmBtn())).to.equal('Chèn (1)');
    expect(events.length).to.equal(0);
  });

  it('8. initialIds that are not in the first page → the chip names the asset at once, no auto-select', async () => {
    const events = selEvents();
    await open({ selection: { mode: 'single', initialIds: ['m5'] }, pageSize: 20 });
    await until(curShown, 3000, 'chip shown');
    expect(curName()).to.equal('Đang chọn: anh-5.jpg');
    expect(ticked(), 'nothing in the grid is ticked').to.equal('');
    expect(disabled(), 'Chèn enabled').to.equal(false);
    expect(events.length).to.equal(0);
  });
});
