import { expect } from '@esm-bundle/chai';

// v0.132.0 (plan docs/internal/plans/v0.132.0-media-picker-hooks.md) — the `badges` / `detailFacts` hooks and
// `MediaAsset.extra` of <td-media-picker> in Chromium, Firefox AND WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const { TdMediaPicker } = await import('./td-media-picker.js');
const { TdModal } = await import('./td-modal.js');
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
const items = () => [...(pickerRoot()?.querySelectorAll('[data-td-media-item]') || [])];
const item = (id) => items().find((i) => i.getAttribute('data-id') === id) || null;
const opener = (id) => item(id)?.querySelector('[data-td-media-open]') || null;
const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0 }));

/** Open with the mock adapter; `patch(db)` edits the raw assets first. Resolves once the first page is shown. */
async function openReady(opts = {}, patch = null) {
  const ad = createMockAdapter();
  if (patch) patch(ad.db);
  const promise = TdMediaPicker.open({ autoSelectFirst: false, ...opts, adapter: ad });
  promise.catch(() => {});
  await until(() => items().length > 0, 4000, 'first page');
  return { ad, promise };
}
const edit = (db, id, patch) => Object.assign(db.get(id), patch);

async function closeAll() {
  for (const h of document.querySelectorAll('td-media-picker')) if (h.isOpen) h.close('programmatic');
  TdModal.closeAll();
  TdMediaPicker.cancelUploads();
  await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-modal'), 4000, 'all closed').catch(() => {});
  document.querySelectorAll('td-media-picker').forEach((h) => h.remove());
}
afterEach(async () => {
  await closeAll();
  TdMediaPicker.configureDefaults({});
  _resetCoreWarnings();
});

const cardBadges = (id) => [...(item(id)?.querySelectorAll('.td-media-picker__badges .td-badge') || [])].map((b) => b.textContent);
const detail = () => pickerRoot()?.querySelector('.td-media-picker__detail') || null;
const detailBadges = () => [...(detail()?.querySelectorAll(':scope .td-media-picker__badges .td-badge') || [])].map((b) => b.textContent);
const facts = () => [...(detail()?.querySelectorAll('.td-media-picker__facts .td-media-picker__fact') || [])]
  .map((r) => [r.querySelector('dt').textContent, r.querySelector('dd').textContent]);
const BADGES = [{ key: 'draft', label: 'Nháp', tone: 'warning' }, { key: 'new', label: 'Mới', tone: 'success' }];
const seed = (db) => edit(db, 'm60', { badges: BADGES, extra: { uploader: 'Lan <b>A</b>', views: 12, hideBadge: 'draft' } });

async function view(id) {
  click(opener(id));
  await until(() => item(id).hasAttribute('data-viewing') && detail()?.getAttribute('data-state') === 'ready'
    && facts().length > 0, 4000, 'detail of ' + id);
}
async function capture(fn) {
  const errs = [];
  const orig = console.error;
  console.error = (...a) => errs.push(a);
  try { await fn(); } finally { console.error = orig; }
  return errs;
}

describe('td-media-picker — badges / detailFacts hooks (v0.132.0)', () => {
  it('no hooks = today; hooks returning the defaults render the same DOM', async () => {
    await openReady({}, seed);
    await view('m60');
    const info = item('m60').querySelector('.td-media-picker__info').innerHTML;
    const dl = detail().querySelector('.td-media-picker__facts').outerHTML;
    expect(cardBadges('m60')).to.deep.equal(['Nháp', 'Mới']);
    expect(detailBadges()).to.deep.equal(['Nháp', 'Mới']);
    expect(facts()[0][0]).to.equal('Kích thước:');
    expect(facts().map((f) => f[0])).to.include('Bởi:');
    await closeAll();
    await openReady({ badges: (a, { defaults }) => defaults, detailFacts: (a, { defaults }) => defaults }, seed);
    await view('m60');
    expect(item('m60').querySelector('.td-media-picker__info').innerHTML).to.equal(info);
    expect(detail().querySelector('.td-media-picker__facts').outerHTML).to.equal(dl);
  });

  it('badges: hide one by key (from extra) on card and detail; place and frozen extra seen; [] removes the row', async () => {
    const places = new Set();
    let frozen = null;
    await openReady({
      badges: (a, { defaults, place }) => {
        places.add(place);
        if (a.id === 'm60') frozen = Object.isFrozen(a.extra);
        if (a.id === 'm59') return [];
        return defaults.filter((b) => b.key !== a.extra?.hideBadge);
      },
    }, (db) => { seed(db); edit(db, 'm59', { badges: BADGES }); });
    expect(cardBadges('m60')).to.deep.equal(['Mới']);
    expect(item('m59').querySelector('.td-media-picker__badges')).to.equal(null);
    expect(frozen).to.equal(true);
    await view('m60');
    expect(detailBadges()).to.deep.equal(['Mới']);
    expect([...places].sort()).to.deep.equal(['card', 'detail']);
  });

  it('badges: the reused chip / status marker are not badges', async () => {
    await openReady({ badges: () => [] }, (db) => { seed(db); edit(db, 'm60', { status: 'processing' }); });
    expect(item('m60').querySelector('.td-media-picker__badges')).to.equal(null);
    expect(item('m60').querySelector('.td-media-picker__status')).to.not.equal(null);
  });

  it('badges: a throwing hook → defaults on every card + exactly one console.error per open', async () => {
    const errs = await capture(async () => {
      await openReady({ badges: () => { throw new Error('boom'); } }, seed);
      await view('m60');
    });
    expect(cardBadges('m60')).to.deep.equal(['Nháp', 'Mới']);
    expect(detailBadges()).to.deep.equal(['Nháp', 'Mới']);
    expect(items().length).to.be.greaterThan(5);
    expect(errs.length).to.equal(1);
    expect(String(errs[0][0])).to.contain('badges');
    await closeAll();
    const errs2 = await capture(() => openReady({ badges: () => [{ key: 'a', label: 'A' }, { key: 'a', label: 'B' }] }, seed));
    expect(cardBadges('m60')).to.deep.equal(['Nháp', 'Mới']);
    expect(errs2.length).to.equal(1, 'logged again in a new open');
  });

  it('detailFacts: add an uploader fact from extra (text only), drop one, ctx helpers', async () => {
    let ctx = null;
    await openReady({
      detailFacts: (a, c) => {
        ctx = c;
        const rows = c.defaults.filter((r) => r.key !== 'uploadedBy');
        if (a.extra) rows.push({ key: 'uploader', label: 'Người đăng', value: a.extra.uploader }, { key: 'views', label: 'Lượt xem', value: a.extra.views });
        return rows;
      },
    }, seed);
    await view('m60');
    const f = facts();
    expect(f.map((r) => r[0])).to.not.include('Bởi:');
    expect(f.at(-2)).to.deep.equal(['Người đăng:', 'Lan <b>A</b>']);
    expect(f.at(-1)).to.deep.equal(['Lượt xem:', '12']);
    expect(detail().querySelector('.td-media-picker__facts b')).to.equal(null);
    expect(Object.keys(ctx).sort()).to.deep.equal(['defaults', 'formatDate', 'formatSize', 'now']);
    expect(ctx.formatSize(1536)).to.equal('1.5 KB');
    expect(ctx.formatDate('2026-11-17T02:02:00Z')).to.match(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
    expect(ctx.defaults[0]).to.deep.equal({ key: 'size', label: 'Kích thước', value: ctx.defaults[0].value });
  });

  it('detailFacts: a Promise → the built-in rows + one console.error; [] → an empty list', async () => {
    let base;
    await openReady({}, seed);
    await view('m60');
    base = facts();
    await closeAll();
    const errs = await capture(async () => {
      await openReady({ detailFacts: () => Promise.resolve([]) }, seed);
      await view('m60');
      await view('m59');
      await view('m60');
    });
    expect(facts()).to.deep.equal(base);
    expect(errs.length).to.equal(1);
    expect(String(errs[0][0])).to.contain('detailFacts');
    await closeAll();
    await openReady({ detailFacts: () => [] }, seed);
    click(opener('m60'));
    await until(() => detail()?.querySelector('.td-media-picker__facts'), 4000, 'facts list');
    expect(facts()).to.deep.equal([]);
  });

  it('configureDefaults hooks apply; open() hooks replace them', async () => {
    TdMediaPicker.configureDefaults({ badges: () => [{ label: 'D' }], detailFacts: () => [{ key: 'd', label: 'D', value: 'd' }] });
    await openReady({}, seed);
    await view('m60');
    expect(cardBadges('m60')).to.deep.equal(['D']);
    expect(facts()).to.deep.equal([['D:', 'd']]);
    await closeAll();
    await openReady({ badges: () => [{ label: 'O' }], detailFacts: () => [{ key: 'o', label: 'O', value: 'o' }] }, seed);
    await view('m60');
    expect(cardBadges('m60')).to.deep.equal(['O']);
    expect(facts()).to.deep.equal([['O:', 'o']]);
  });
});
