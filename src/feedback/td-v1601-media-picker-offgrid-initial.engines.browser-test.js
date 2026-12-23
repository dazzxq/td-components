import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';

// v0.160.1 — single-mode <td-media-picker>: an `initialIds` asset that is NOT in the grid shown (later page / filtered out) is named by the
// "Đang chọn" strip above the grid (thumbnail, selected border, × deselect); no other tile reads as the current one (no data-selected /
// data-viewing / auto preview); "Chèn" stays on until the user deselects; a picked tile replaces it. An initialId IN the grid is unchanged.
// Chromium, Firefox AND WebKit (group `engines`). Helpers copied from td-v138-media-picker-hidden-selection.engines.browser-test.js.
// Mock adapter: test/fixtures/media-adapter.js (m60 newest first). DOM nodes are compared as booleans (a failing chai assertion carrying
// DOM nodes hangs the runner).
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
const chipHidden = () => !chip() || chip().hidden;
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


/** a search settled: the last list request carries `query` and every list call is done */
async function searchSettled(ad, text) {
  search(text);
  await until(() => ad.calls.list.at(-1).args[0].query === text, 3000, `query ${text} requested`);
  await pageSettled(ad);
}

const cur = () => q('.td-media-picker__current');
const curShown = () => !!cur() && !cur().hidden;
const curText = () => cur()?.textContent.trim() || '';
const curClear = () => q('.td-media-picker__current-clear');
const viewing = () => items().filter((i) => i.hasAttribute('data-viewing')).map((i) => i.getAttribute('data-id')).join();
const detailName = () => q('.td-media-picker__detail-name')?.textContent || '';
const detailState = () => q('.td-media-picker__detail')?.getAttribute('data-state') || '';

describe('v0.160.1 single picker — off-grid initialIds', () => {
  it('1. the strip names the asset above the grid; no tile is selected / viewed / previewed; "Chèn" is on and returns it', async () => {
    const events = selEvents();
    const { ad, promise } = await open({ selection: { mode: 'single', initialIds: ['m5'] }, pageSize: 20 });
    await until(curShown, 3000, 'strip shown');
    await pageSettled(ad);
    await wait(100);
    expect(curText()).to.equal('Đang chọn: anh-5.jpg');
    expect(cur().hasAttribute('data-selected'), 'selected styling hook').to.equal(true);
    expect(cur().getAttribute('role')).to.equal('group');
    expect(cur().getAttribute('aria-labelledby') === cur().querySelector('.td-media-picker__current-text').id, 'named by its text').to.equal(true);
    expect(curClear().getAttribute('aria-label')).to.equal('Bỏ chọn anh-5.jpg');
    expect(!!cur().querySelector('.td-media-picker__current-thumb img, .td-media-picker__current-thumb svg'), 'a thumbnail or an icon').to.equal(true);
    expect(!!(cur().compareDocumentPosition(grid()) & Node.DOCUMENT_POSITION_FOLLOWING), 'strip comes before the grid (focus order)').to.equal(true);
    expect(!!(q('.td-media-picker__results-heading').compareDocumentPosition(cur()) & Node.DOCUMENT_POSITION_FOLLOWING), 'inside the results section').to.equal(true);
    expect(ids().includes('m5'), 'not injected into the page').to.equal(false);
    expect(ticked(), 'no tile is selected').to.equal('');
    expect(viewing(), 'no tile reads as the current one').to.equal('');
    expect(detailState(), 'no auto preview').to.not.equal('ready');
    expect(detailName()).to.equal('');
    expect(disabled(), 'Chèn enabled').to.equal(false);
    expect(chipHidden(), 'the footer chip is not used in single mode').to.equal(true);
    const bb = curClear().querySelector('button').getBoundingClientRect();
    expect(bb.height >= 43.5 && bb.width >= 43.5, `44px target (${bb.width}x${bb.height})`).to.equal(true);
    expect(events.length, 'initialIds is not a user change').to.equal(0);
    confirmBtn().click();
    expect((await promise).selection.map((s) => s.assetId)).to.deep.equal(['m5']);
  });

  it('2. the × deselects: one selection-change, strip gone, "Chèn" off, focus on the search', async () => {
    const events = selEvents();
    await open({ selection: { mode: 'single', initialIds: ['m5'] }, pageSize: 20 });
    await until(curShown, 3000, 'strip shown');
    press(curClear());
    await until(() => disabled(), 3000, 'Chèn disabled');
    expect(curShown(), 'strip hidden').to.equal(false);
    expect(events.length).to.equal(1);
    expect(events[0].removedIds).to.deep.equal(['m5']);
    expect(events[0].selection.length).to.equal(0);
    expect(document.activeElement === searchInput(), 'focus on the search input').to.equal(true);
  });

  it('3. picking a tile replaces the off-grid selection: strip gone, the tile is selected, "Chèn" returns it', async () => {
    const events = selEvents();
    const { promise } = await open({ selection: { mode: 'single', initialIds: ['m5'] }, pageSize: 20 });
    await until(curShown, 3000, 'strip shown');
    await until(() => opener('m58'), 3000, 'm58 tile rendered'); // Firefox: the tile may not be in the grid yet when the strip shows
    click(opener('m58'));
    await until(() => ticked() === 'm58', 3000, 'm58 selected');
    await until(() => !curShown(), 3000, 'strip hidden');
    expect(events.length).to.equal(1);
    expect(events[0].addedIds).to.deep.equal(['m58']);
    expect(events[0].removedIds).to.deep.equal(['m5']);
    expect(disabled()).to.equal(false);
    confirmBtn().click();
    expect((await promise).selection.map((s) => s.assetId)).to.deep.equal(['m58']);
  });

  it('4. a filter that leaves the asset out also shows the strip; clearing the filter hides it again', async () => {
    const { ad } = await open({ selection: { mode: 'single', initialIds: ['m58'] }, pageSize: 20 });
    await until(() => ticked() === 'm58', 3000, 'm58 ticked in the grid');
    expect(curShown(), 'in the grid: no strip').to.equal(false);
    await searchSettled(ad, 'anh-1');
    await until(() => ids().length && ids().every((id) => assetName(id).includes('anh-1')), 3000, 'filtered grid');
    await until(curShown, 3000, 'strip shown');
    expect(curText()).to.equal('Đang chọn: anh-58.jpg');
    expect(viewing() === '' || !ids().includes(viewing()), 'a tile of the filtered list is not viewed as the current one').to.equal(true);
    await searchSettled(ad, '');
    await until(() => ticked() === 'm58', 3000, 'm58 ticked again');
    expect(curShown(), 'strip hidden').to.equal(false);
  });

  it('5. the initial get arriving AFTER the first page drops the auto preview of the first tile', async () => {
    const { ad } = await open({ selection: { mode: 'single', initialIds: ['m5'] }, pageSize: 20, autoSelectFirst: false }, { manual: true });
    await until(() => ad.calls.list.length && ad.calls.get.length, 3000, 'list + get requested');
    ad.calls.list[0].resolve();
    await until(() => ids().length > 0, 3000, 'first page');
    await until(() => viewing() === 'm60', 3000, 'auto preview of the first tile');
    ad.calls.get.find((c) => c.args[0] === 'm5').resolve();
    await until(curShown, 3000, 'strip shown');
    await until(() => viewing() === '', 3000, 'auto preview dropped');
    expect(detailState(), 'detail panel empty again').to.not.equal('ready');
    expect(ticked()).to.equal('');
    expect(disabled()).to.equal(false);
  });

  it('6. the initial get arriving BEFORE the first page: no auto preview at all', async () => {
    const { ad } = await open({ selection: { mode: 'single', initialIds: ['m5'] }, pageSize: 20, autoSelectFirst: false }, { manual: true });
    await until(() => ad.calls.list.length && ad.calls.get.length, 3000, 'list + get requested');
    ad.calls.get.find((c) => c.args[0] === 'm5').resolve();
    await wait(50);
    ad.calls.list[0].resolve();
    await until(() => ids().length > 0, 3000, 'first page');
    await wait(100);
    expect(curShown()).to.equal(true);
    expect(viewing(), 'no tile viewed').to.equal('');
    expect(detailState()).to.not.equal('ready');
  });

});

describe('v0.160.1 single picker — strip thumbnail', () => {
  it('10. an image shows a decorative <img>; a file asset shows the icon placeholder; a broken picture falls back to the icon', async () => {
    await open({ selection: { mode: 'single', initialIds: ['m5'] }, pageSize: 20 });
    await until(curShown, 3000, 'strip shown');
    const img = cur().querySelector('.td-media-picker__current-thumb img');
    expect(!!img, 'an image asset: <img>').to.equal(true);
    expect(img.getAttribute('alt')).to.equal('');
    expect(cur().querySelector('.td-media-picker__current-thumb').getAttribute('aria-hidden')).to.equal('true');
    img.dispatchEvent(new Event('error'));
    await until(() => !cur().querySelector('.td-media-picker__current-thumb img') && !!cur().querySelector('.td-media-picker__current-thumb svg'), 3000, 'icon fallback');
    await closeAll();
    await open({ selection: { mode: 'single', initialIds: ['m11'] }, pageSize: 20 });
    await until(curShown, 3000, 'strip shown (file)');
    expect(!cur().querySelector('.td-media-picker__current-thumb img') && !!cur().querySelector('.td-media-picker__current-thumb svg'), 'a file: icon only').to.equal(true);
  });
});

describe('v0.160.1 single picker — in-grid initialIds is unchanged', () => {
  it('8. no strip; the tile is selected and previewed; "Chèn" returns it', async () => {
    const { ad, promise } = await open({ selection: { mode: 'single', initialIds: ['m58'] }, pageSize: 20 });
    await until(() => ticked() === 'm58', 3000, 'm58 ticked');
    await pageSettled(ad);
    await detailReady('m58');
    expect(curShown(), 'no strip').to.equal(false);
    expect(viewing()).to.equal('m58');
    expect(disabled()).to.equal(false);
    confirmBtn().click();
    expect((await promise).selection.map((s) => s.assetId)).to.deep.equal(['m58']);
  });

  it('9a. the initial get arriving after the first page keeps the auto preview of the tile (in the grid, selected)', async () => {
    const { ad } = await open({ selection: { mode: 'single', initialIds: ['m58'] }, pageSize: 20, autoSelectFirst: false }, { manual: true });
    await until(() => ad.calls.list.length && ad.calls.get.length, 3000, 'list + get requested');
    ad.calls.list[0].resolve();
    await until(() => viewing() === 'm60', 3000, 'auto preview of the first tile');
    ad.calls.get.find((c) => c.args[0] === 'm58').resolve();
    await until(() => ticked() === 'm58', 3000, 'm58 ticked');
    await wait(100);
    expect(curShown(), 'no strip').to.equal(false);
    expect(viewing(), 'the preview is untouched').to.equal('m60');
  });

  it('9b. …and when a filter later leaves that selection out, the unrelated auto preview is dropped too (no tile reads as current)', async () => {
    const { ad } = await open({ selection: { mode: 'single', initialIds: ['m58'] }, pageSize: 20, autoSelectFirst: false }, { manual: true });
    await until(() => ad.calls.list.length && ad.calls.get.length, 3000, 'list + get requested');
    ad.calls.list[0].resolve();
    await until(() => viewing() === 'm60', 3000, 'auto preview of the first tile');
    ad.calls.get.find((c) => c.args[0] === 'm58').resolve();
    await until(() => ticked() === 'm58', 3000, 'm58 ticked');
    search('0'); // keeps m60 (anh-60), drops m58
    await until(() => ad.calls.list.at(-1).args[0].query === '0', 3000, 'query 0 requested');
    ad.calls.list.at(-1).resolve();
    await until(() => ids().length && ids().every((id) => assetName(id).includes('0')), 3000, 'filtered grid');
    await until(curShown, 3000, 'strip shown');
    expect(curText()).to.equal('Đang chọn: anh-58.jpg');
    expect(ids().includes('m60'), 'm60 is still listed').to.equal(true);
    expect(viewing(), 'its stale auto preview is gone').to.equal('');
    expect(detailState()).to.not.equal('ready');
  });

  it('9c. narrow viewport: a desktop auto preview is dropped too once the selection leaves the grid', async () => {
    const { ad } = await open({ selection: { mode: 'single', initialIds: ['m58'] }, pageSize: 20, autoSelectFirst: false }, { manual: true });
    await until(() => ad.calls.list.length && ad.calls.get.length, 3000, 'list + get requested');
    ad.calls.list[0].resolve();
    await until(() => viewing() === 'm60', 3000, 'auto preview of the first tile');
    ad.calls.get.find((c) => c.args[0] === 'm58').resolve();
    await until(() => ticked() === 'm58', 3000, 'm58 ticked');
    await setViewport({ width: 600, height: 800 });
    await frames(3);
    search('0');
    await until(() => ad.calls.list.at(-1).args[0].query === '0', 3000, 'query 0 requested');
    ad.calls.list.at(-1).resolve();
    await until(() => ids().length && ids().every((id) => assetName(id).includes('0')), 3000, 'filtered grid');
    await until(curShown, 3000, 'strip shown');
    expect(viewing(), 'its stale auto preview is gone').to.equal('');
  });

  it('9. multiple: no strip, the footer count chip as before', async () => {
    await open({ selection: { mode: 'multiple', initialIds: ['m5'] }, pageSize: 20 });
    await until(() => selCount() === 1, 3000, 'one selected');
    expect(!!cur() && !cur().hidden, 'no strip in multiple').to.equal(false);
    expect(btnText(confirmBtn())).to.equal('Chèn (1)');
  });
});
