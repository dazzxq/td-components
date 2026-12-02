import { expect } from '@esm-bundle/chai';

// v0.135.0 (plan docs/internal/plans/v0.135.0-leaks-feedback.md) — memory-leak gate for src/feedback + src/display.
// Every listener on window / document / <body> / document.fonts / visualViewport is counted (net, by target + type;
// {signal} aborts and {once} honoured), every Resize / Mutation / IntersectionObserver that observes and was not
// disconnected is counted, live setInterval handles are counted, and the body's children are snapshotted. Each case:
// a warm-up run (one-time module-level wiring is not a leak), then mount → open its popup / panel → remove the host (or
// the anchor) while open → a few frames → everything back to the baseline, no orphan portal node, no rAF loop. Then
// the same with 3 × disconnect + reconnect (open each time) before the final removal. Synthetic events only.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

// ---- instrumentation (installed BEFORE the kit modules are imported) ----
const origAdd = EventTarget.prototype.addEventListener;
const origRemove = EventTarget.prototype.removeEventListener;
const watched = (t) => t === window || t === document || t === document.body || (!!t && (t === document.fonts || t === window.visualViewport));
const tname = (t) => (t === window ? 'window' : t === document ? 'document' : t === document.body ? 'body' : t === document.fonts ? 'fonts' : 'visualViewport');
/** @type {Array<{ t: EventTarget, type: string, fn: unknown, cap: boolean }>} */
const live = [];
const capOf = (o) => (typeof o === 'boolean' ? o : !!(o && o.capture));
const find = (t, type, fn, cap) => live.findIndex((e) => e.t === t && e.type === type && e.fn === fn && e.cap === cap);
const drop = (entry) => { const i = live.indexOf(entry); if (i >= 0) live.splice(i, 1); };
EventTarget.prototype.addEventListener = function add(type, fn, opts) {
  origAdd.call(this, type, fn, opts);
  if (!fn || !watched(this)) return;
  const cap = capOf(opts);
  const signal = opts && typeof opts === 'object' ? opts.signal : null;
  if (signal && signal.aborted) return;
  if (find(this, type, fn, cap) >= 0) return; // the browser ignores a duplicate registration too
  const entry = { t: this, type, fn, cap };
  live.push(entry);
  if (signal) origAdd.call(signal, 'abort', () => drop(entry), { once: true });
  if (opts && typeof opts === 'object' && opts.once) origAdd.call(this, type, () => drop(entry), { once: true, capture: cap });
};
EventTarget.prototype.removeEventListener = function remove(type, fn, opts) {
  origRemove.call(this, type, fn, opts);
  if (!fn || !watched(this)) return;
  const i = find(this, type, fn, capOf(opts));
  if (i >= 0) live.splice(i, 1);
};

/** observers observing something, not disconnected */
const liveObs = new Set();
for (const name of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver']) {
  const O = window[name];
  if (typeof O !== 'function') continue;
  window[name] = class extends O {
    constructor(cb, o) { super(cb, o); this.__targets = new Set(); this.__kind = name; }
    observe(t, o) { super.observe(t, o); this.__targets.add(t); liveObs.add(this); }
    unobserve(t) { super.unobserve(t); this.__targets.delete(t); if (!this.__targets.size) liveObs.delete(this); }
    disconnect() { super.disconnect(); this.__targets.clear(); liveObs.delete(this); }
  };
}

const intervals = new Set();
const origSetInterval = window.setInterval;
const origClearInterval = window.clearInterval;
window.setInterval = function setI(...a) { const id = origSetInterval.apply(window, a); intervals.add(id); return id; };
window.clearInterval = function clearI(id) { intervals.delete(id); return origClearInterval.call(window, id); };

let rafCalls = 0;
const origRaf = window.requestAnimationFrame;
window.requestAnimationFrame = function raf(cb) { rafCalls += 1; return origRaf.call(window, cb); };

// ---- kit (imported after the instrumentation) ----
await import('../display/td-carousel.js');
await import('../display/td-copy.js');
await import('../display/td-diff.js');
await import('../display/td-empty-state.js');
await import('../display/td-filter-chips.js');
await import('../display/td-masked-value.js');
await import('../display/td-media-grid.js');
await import('../display/td-page-actions.js');
await import('../display/td-pagination.js');
await import('../display/td-rating.js');
await import('../display/td-selection-bar.js');
await import('../display/td-sortable.js');
await import('../display/td-steps.js');
await import('../display/td-table.js');
await import('../display/td-tabs.js');
await import('../display/td-timeline.js');
await import('./td-alert.js');
await import('./td-progress.js');
await import('./td-scroll-top.js');
const { TdDrawer } = await import('./td-drawer.js');
const { TdMediaPicker } = await import('./td-media-picker.js');
const { TdMenu } = await import('./td-menu.js');
const { TdHovercard } = await import('./td-hovercard.js');
const { TdLightbox } = await import('./td-lightbox.js');
const { TdModal } = await import('./td-modal.js');
const { TdToast } = await import('./td-toast.js');
const { TdLoading } = await import('./td-loading.js');
await import('./td-tooltip.js');
const { createMockAdapter } = await import('../../test/fixtures/media-adapter.js');

const root = document.createElement('div');
root.id = 'leak-root';
document.body.appendChild(root);

const frame = () => new Promise((r) => origRaf.call(window, () => r()));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = async (n) => { for (let i = 0; i < n; i++) await frame(); };
async function waitFor(cond, timeout = 3000) {
  const end = performance.now() + timeout;
  while (performance.now() < end) {
    let ok = false;
    try { ok = !!cond(); } catch { ok = false; }
    if (ok) return true;
    await wait(16);
  }
  return false;
}
/** the opener must really open (else the case proves nothing) */
async function must(cond, what, timeout = 3000) {
  if (!(await waitFor(cond, timeout))) throw new Error('did not open: ' + what);
}
const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0 }));

function snapshot() {
  const counts = {};
  for (const e of live) {
    const k = tname(e.t) + ':' + e.type + (e.cap ? '(capture)' : '');
    counts[k] = (counts[k] || 0) + 1;
  }
  const obs = {};
  for (const o of liveObs) obs[o.__kind] = (obs[o.__kind] || 0) + 1;
  return { counts, obs, intervals: intervals.size, body: new Set(document.body.children) };
}
/** what grew since \`base\` ('' = nothing) */
function grown(base) {
  const now = snapshot();
  const out = [];
  for (const [k, n] of Object.entries(now.counts)) if (n > (base.counts[k] || 0)) out.push(k + ' +' + (n - (base.counts[k] || 0)));
  for (const [k, n] of Object.entries(now.obs)) if (n > (base.obs[k] || 0)) out.push(k + ' +' + (n - (base.obs[k] || 0)));
  if (now.intervals > base.intervals) out.push('setInterval +' + (now.intervals - base.intervals));
  for (const el of now.body) {
    if (!base.body.has(el)) out.push('orphan <' + el.localName + (el.className ? ' class="' + el.className + '"' : '') + '>');
  }
  return out.join(', ');
}
/** rAF requests made during n frames once everything settled (a loop that outlived its host keeps asking) */
async function rafQuiet(n = 4) {
  const before = rafCalls;
  await frames(n);
  return rafCalls - before;
}
async function settled(base) {
  await frames(3);
  await waitFor(() => grown(base) === '', 2500);
  return grown(base);
}

// ---- fixtures ----
const mediaItems = (p, n) => Array.from({ length: n }, (_, i) => '<div data-td-media-item data-id="' + p + (i + 1) + '">'
  + '<button type="button" data-td-media-open aria-label="' + p + ' ' + (i + 1) + '"><img src="/test/fixtures/1.svg" alt="" width="120" height="90"></button></div>').join('');
const BAR_ACTIONS = '<button type="button" data-td-action="download" data-td-action-icon="download">Tải về</button>'
  + '<button type="button" data-td-action="tag" data-td-action-icon="tag" data-td-in-menu>Gắn thẻ</button>'
  + '<button type="button" data-td-action="delete" data-td-action-icon="trash" data-td-tone="danger">Xoá</button>';
const PA_ACTIONS = '<button class="td-btn td-btn--secondary" type="button">Sắp xếp</button>'
  + '<button class="td-btn td-btn--secondary" type="button" data-td-in-menu>Xuất CSV</button>'
  + '<button class="td-btn td-btn--primary" type="button">Tải lên</button>';
const html = (s) => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstElementChild; };
const isOpenNode = (sel) => () => !!document.body.querySelector(':scope > ' + sel);
const pending = () => new Promise(() => {});

/**
 * Case table. \`make()\` → the host (appended to #leak-root by the runner); \`open(host)\` opens its popup / panel and
 * resolves once it is open (optional). \`host: false\` = an imperative API: \`open\` opens it, \`detach(ctx)\` removes
 * the anchor / closes it (the runner then checks the baseline). \`reconnect: false\` = no host to move.
 */
const CASES = [
  { name: 'td-carousel', make: () => html('<td-carousel label="C" per-view="2"><div><a href="#a">A</a></div><div><a href="#b">B</a></div><div><a href="#c">C</a></div></td-carousel>'),
    open: async (h) => { h.querySelector('[data-td-carousel="next"]')?.click(); await frames(2); } },
  { name: 'td-copy', make: () => html('<td-copy value="abc" label="Copy"></td-copy>'),
    open: async (h) => { h.querySelector('button')?.click(); await frames(2); } },
  { name: 'td-diff', make: () => { const d = document.createElement('td-diff'); d.before = { a: 1, b: 'x' }; d.after = { a: 2, c: 'y' }; return d; } },
  { name: 'td-empty-state', make: () => { const e = html('<td-empty-state heading="Trống" description="Không có gì"></td-empty-state>'); e.actions = [{ label: 'Tạo', onClick: () => {} }]; return e; } },
  { name: 'td-filter-chips', make: () => { const e = document.createElement('td-filter-chips'); e.items = [{ key: 'q', label: 'Tìm', value: 'a' }, { key: 'b', label: 'B', value: '1' }]; return e; } },
  { name: 'td-masked-value (revealed)', make: () => { const e = html('<td-masked-value label="SĐT" masked="09xx" copyable></td-masked-value>'); e.reveal = async () => '0912345678'; return e; },
    open: async (h) => { h.querySelector('button.td-masked__toggle').click(); await must(() => h.revealed, 'revealed'); } },
  { name: 'td-masked-value (loading)', make: () => { const e = html('<td-masked-value label="SĐT" masked="09xx"></td-masked-value>'); e.reveal = () => pending(); return e; },
    open: async (h) => { h.querySelector('button.td-masked__toggle').click(); await must(() => h.querySelector('.td-masked__toggle .td-spinner'), 'loading'); } },
  { name: 'td-media-grid (selected)', make: () => html('<td-media-grid label="G">' + mediaItems('g', 3) + '</td-media-grid>'),
    open: async (h) => { h.select(['g1']); await must(() => h.selectedIds.length === 1, 'selected'); } },
  { name: 'td-page-actions (menu open)', make: () => html('<td-page-actions>' + PA_ACTIONS + '</td-page-actions>'),
    open: async (h) => {
      await waitFor(() => h.querySelector(':scope > .td-page-actions__more:not([hidden])'));
      click(h.querySelector(':scope > .td-page-actions__more'));
      await must(isOpenNode('.td-menu'), 'page-actions menu');
    } },
  { name: 'td-pagination', make: () => html('<td-pagination total-items="200" items-per-page="10" current-page="3"></td-pagination>') },
  { name: 'td-rating', make: () => html('<td-rating value="3.5" max="5"></td-rating>') },
  { name: 'td-selection-bar (+ grid, menu open)', make: () => html('<div><td-media-grid id="lk-a" label="A" selection-group="lk">' + mediaItems('a', 3) + '</td-media-grid><td-selection-bar group="lk">' + BAR_ACTIONS + '</td-selection-bar></div>'),
    open: async (h) => {
      h.querySelector('td-media-grid').select(['a1', 'a2']);
      const bar = h.querySelector('td-selection-bar');
      await must(() => bar.querySelector('.td-selection-bar__more:not([hidden])'), 'bar more');
      click(bar.querySelector('.td-selection-bar__more'));
      await must(isOpenNode('.td-menu'), 'bar menu');
    } },
  { name: 'td-sortable', make: () => html('<td-sortable label="S"><div data-id="1" data-td-sortable-item>1</div><div data-id="2" data-td-sortable-item>2</div></td-sortable>') },
  { name: 'td-steps', make: () => { const e = html('<td-steps current="1" navigation></td-steps>'); e.steps = [{ label: 'A' }, { label: 'B' }, { label: 'C' }]; return e; } },
  { name: 'td-table (column menu open, sticky)', make: () => {
    const t = html('<td-table column-menu></td-table>');
    t.columns = [{ key: 'name', label: 'Tên' }, { key: 'role', label: 'Vai trò' }, { key: 'ops', label: 'Thao tác', sticky: 'end' }];
    t.data = [{ name: 'A', role: 'x', ops: '-' }, { name: 'B', role: 'y', ops: '-' }];
    return t;
  },
  open: async (h) => { await waitFor(() => h.querySelector('.td-table__columns')); click(h.querySelector('.td-table__columns')); await must(isOpenNode('.td-menu'), 'column menu'); } },
  { name: 'td-tabs (links + match-hash)', make: () => { const e = html('<td-tabs match-hash></td-tabs>'); e.tabs = [{ id: 'a', label: 'A', href: '#a' }, { id: 'b', label: 'B', href: '#b' }]; return e; } },
  { name: 'td-tabs (panels)', make: () => { const e = document.createElement('td-tabs'); e.tabs = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]; return e; } },
  { name: 'td-timeline (page pending)', make: () => {
    const e = html('<td-timeline has-more></td-timeline>');
    e.items = [{ id: 'a', time: '2026-10-05T01:00:00Z', title: 'A' }];
    e.loadMore = () => pending();
    return e;
  },
  open: async (h) => { await waitFor(() => h.querySelector('button.td-timeline__more')); h.querySelector('button.td-timeline__more').click(); await must(() => h.querySelector('button.td-timeline__more[aria-busy="true"]'), 'page pending'); } },
  { name: 'td-alert', make: () => html('<td-alert variant="info" heading="H" dismissible>Nội dung</td-alert>') },
  { name: 'td-progress', make: () => html('<td-progress value="40" max="100" label="P"></td-progress>') },
  { name: 'td-scroll-top', make: () => html('<td-scroll-top threshold="0"></td-scroll-top>') },
  { name: 'td-drawer (open)', make: () => html('<td-drawer label="D"><p>Nội dung</p></td-drawer>'),
    open: async (h) => { h.show(); await must(isOpenNode('.td-drawer-root[data-state="open"]'), 'drawer'); } },
  { name: 'td-media-picker (open)', make: () => { const p = document.createElement('td-media-picker'); p.options = { adapter: createMockAdapter(), autoSelectFirst: false }; return p; },
    open: async (h) => { h.open().catch(() => {}); await must(isOpenNode('.td-media-picker[data-state="open"]'), 'picker'); await wait(150); } },
  { name: 'td-media-picker (upload dialog open)', make: () => { const p = document.createElement('td-media-picker'); p.options = { adapter: createMockAdapter(), autoSelectFirst: false }; return p; },
    open: async (h) => {
      h.open().catch(() => {});
      await must(isOpenNode('.td-media-picker[data-state="open"]'), 'picker');
      const btn = document.body.querySelector(':scope > .td-media-picker .td-media-picker__upload-btn');
      await must(() => btn && btn.isConnected, 'upload button');
      click(btn.querySelector('button') || btn);
      await must(isOpenNode('.td-media-picker-upload'), 'upload dialog');
    } },
  { name: 'td-drawer (menu open inside)', make: () => html('<td-drawer label="D"><button type="button" data-lk-menu>Menu</button></td-drawer>'),
    open: async (h) => {
      h.show();
      await must(isOpenNode('.td-drawer-root[data-state="open"]'), 'drawer');
      const b = document.body.querySelector(':scope > .td-drawer-root [data-lk-menu]');
      TdMenu.open(b, [{ label: 'Một' }, { label: 'Hai' }]);
      await must(isOpenNode('.td-menu'), 'menu in drawer');
    } },
  // ---- imperative APIs: the anchor is removed / the layer closed ----
  { name: 'TdMenu.bind (anchor removed while open)', make: () => { const b = html('<button type="button">Menu</button>'); TdMenu.bind(b, [{ label: 'Một' }, { label: 'Hai' }]); return b; },
    open: async (h) => { click(h); await must(isOpenNode('.td-menu'), 'menu'); } },
  { name: 'TdHovercard.bind (anchor removed while open)', make: () => {
    const b = html('<a href="#u">Người dùng</a>');
    TdHovercard.bind(b, { content: () => { const d = document.createElement('div'); d.textContent = 'Thẻ'; return d; } });
    return b;
  },
  open: async (h) => { h.focus(); await must(() => [...document.body.children].some((c) => c.classList.contains('td-hovercard') && !c.hidden), 'hovercard'); } },
  { name: 'tooltip (anchor removed while shown)', make: () => html('<button type="button" data-tooltip="Gợi ý">?</button>'),
    open: async (h) => { h.focus(); await must(() => document.querySelector('[role="tooltip"]:not([hidden])'), 'tooltip'); } },
  { name: 'TdLightbox.bind (root removed while open, then closed)', make: () => {
    const d = html('<div><a href="/test/fixtures/1.svg" data-td-lightbox>1</a><a href="/test/fixtures/1.svg" data-td-lightbox>2</a></div>');
    d._unbind = TdLightbox.bind(d);
    return d;
  },
  open: async (h) => { click(h.querySelector('a')); await must(isOpenNode('.td-lightbox'), 'lightbox'); },
  after: async (h) => { TdLightbox.close(); h._unbind?.(); } },
  { name: 'TdModal.show → close', host: false, open: async () => { TdModal.show({ title: 'M', content: 'x' }); await must(isOpenNode('.td-modal'), 'modal'); }, detach: async () => TdModal.closeAll() },
  { name: 'TdModal.confirm → close', host: false, open: async () => { Promise.resolve(TdModal.confirm({ title: 'C', message: 'x' })).catch(() => {}); await must(isOpenNode('.td-modal'), 'confirm'); }, detach: async () => TdModal.closeAll() },
  { name: 'TdToast.show → clear', host: false, open: async () => { TdToast.show('Xin chào', 'info', 0); await must(() => document.querySelector('.td-toast-root .td-toast'), 'toast'); }, detach: async () => TdToast.clear() },
  { name: 'TdLoading.show → hide', host: false, open: async () => { TdLoading.show('Đang tải'); await must(() => document.body.querySelector(':scope > .td-loading-overlay, :scope > [class*="td-loading"]'), 'loading'); }, detach: async () => TdLoading.hide() },
  { name: 'TdDrawer.open → close', host: false, open: async (c) => { c.d = TdDrawer.open({ title: 'D', content: 'x' }); await must(isOpenNode('td-drawer'), 'drawer'); }, detach: async (c) => { c.d.close(); await c.d.closed; } },
];

async function runOnce(c) {
  if (c.host === false) {
    const ctx = {};
    await c.open(ctx);
    await c.detach(ctx);
    return;
  }
  const h = c.make();
  root.appendChild(h);
  await frames(2);
  if (c.open) await c.open(h);
  h.remove(); // removed WHILE open
  await frames(2);
  if (c.after) await c.after(h);
}

async function runMoves(c) {
  const h = c.make();
  root.appendChild(h);
  await frames(2);
  for (let i = 0; i < 3; i++) {
    if (c.open) await c.open(h);
    h.remove();
    await frames(1);
    root.appendChild(h);
    await frames(2);
  }
  if (c.open) await c.open(h);
  h.remove();
  await frames(2);
  if (c.after) await c.after(h);
}

afterEach(async () => {
  TdModal.closeAll();
  TdLightbox.close();
  TdMenu.close();
  TdToast.clear();
  root.replaceChildren();
  document.querySelectorAll('body > td-drawer, body > td-media-picker').forEach((n) => n.remove());
  await frames(2);
});

describe('v0.135.0 leaks — feedback + display: back to the baseline after removal while open', () => {
  for (const c of CASES) {
    it(c.name + ': removed while open', async () => {
      await runOnce(c); // warm-up: one-time module wiring (press states, tooltip, toast root…)
      await settled(snapshot());
      const base = snapshot();
      await runOnce(c);
      expect(await settled(base), 'grew').to.equal('');
      expect(await rafQuiet(), 'rAF requests after removal').to.equal(0);
    });
    if (c.host !== false) {
      it(c.name + ': 3 × disconnect + reconnect, then removed', async () => {
        await runOnce(c);
        await settled(snapshot());
        const base = snapshot();
        await runMoves(c);
        expect(await settled(base), 'grew').to.equal('');
        expect(await rafQuiet(), 'rAF requests after removal').to.equal(0);
      });
    }
  }
});

describe('v0.135.0 leaks — targeted', () => {
  it('td-page-actions: one customElements.whenDefined wait per undefined tag per page, not per connect or per instance', async () => {
    // the page loads td-action-button through other kit modules: hide it from customElements.get so the host takes the
    // "not defined yet" path it takes on a site that never loads it (the wait itself never settles: a fresh promise)
    const real = customElements.whenDefined;
    const realGet = customElements.get;
    const seen = [];
    customElements.whenDefined = function (tag) { seen.push(tag); return tag === 'td-action-button' ? new Promise(() => {}) : real.call(this, tag); };
    customElements.get = function (tag) { return tag === 'td-action-button' ? undefined : realGet.call(this, tag); };
    try {
      for (let n = 0; n < 2; n++) {
        const h = html('<td-page-actions>' + PA_ACTIONS + '</td-page-actions>');
        for (let i = 0; i < 4; i++) {
          root.appendChild(h);
          await frames(2);
          h.remove();
          await frames(1);
        }
      }
    } finally {
      customElements.whenDefined = real;
      customElements.get = realGet;
    }
    expect(seen.filter((s) => s === 'td-action-button').length, 'waits for td-action-button').to.equal(1);
    expect(seen.filter((s) => s === 'td-button').length, 'td-button is defined: no wait').to.equal(0);
  });
});

describe('v0.135.0 leaks — re-render while connected does not stack listeners', () => {
  // live listeners per target, through EventTarget.prototype (whatever wraps it already keeps working underneath)
  const RERENDERS = [
    { name: 'td-tabs (panels)', make: () => { const e = document.createElement('td-tabs'); e.tabs = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]; return e; },
      poke: (h, i) => { h.tabs = [{ id: 'a', label: 'A' + i }, { id: 'b', label: 'B' }]; h.setAttribute('size', i % 2 ? 'sm' : 'md'); h.setAttribute('active-tab', i % 2 ? 'b' : 'a'); } },
    { name: 'td-tabs (links + match-hash)', make: () => { const e = html('<td-tabs match-hash></td-tabs>'); e.tabs = [{ id: 'a', label: 'A', href: '#a' }, { id: 'b', label: 'B', href: '#b' }]; return e; },
      poke: (h, i) => { h.tabs = [{ id: 'a', label: 'A' + i, href: '#a' }, { id: 'b', label: 'B', href: '#b' }]; h.toggleAttribute('match-hash', i % 2 === 0); } },
    { name: 'td-selection-bar', make: () => html('<div><td-media-grid id="rr-a" label="A" selection-group="rr">' + mediaItems('r', 3) + '</td-media-grid><td-selection-bar group="rr">' + BAR_ACTIONS + '</td-selection-bar></div>'),
      poke: (h, i) => { const b = h.querySelector('td-selection-bar'); b.setAttribute('label', 'L' + i); b.toggleAttribute('disabled', i % 2 === 1); b.setAttribute('surface', i % 2 ? 'raised' : 'flat'); b.setAttribute('fold', String(i)); } },
    { name: 'td-media-grid', make: () => html('<td-media-grid label="G">' + mediaItems('m', 3) + '</td-media-grid>'),
      poke: (h, i) => { h.setAttribute('layout', i % 2 ? 'list' : 'grid'); h.toggleAttribute('disabled', i % 2 === 1); h.setAttribute('label', 'G' + i); } },
    { name: 'td-alert', make: () => html('<td-alert variant="info" heading="H" dismissible>Nội dung</td-alert>'),
      poke: (h, i) => { h.setAttribute('variant', i % 2 ? 'danger' : 'info'); h.setAttribute('heading', 'H' + i); h.toggleAttribute('dismissible', i % 2 === 0); } },
    { name: 'td-carousel', make: () => html('<td-carousel label="C" per-view="2"><div><a href="#a">A</a></div><div><a href="#b">B</a></div><div><a href="#c">C</a></div></td-carousel>'),
      poke: (h, i) => { h.setAttribute('label', 'C' + i); h.setAttribute('per-view', String(1 + (i % 2))); } },
    { name: 'td-copy', make: () => html('<td-copy value="abc" label="Copy"></td-copy>'),
      poke: (h, i) => { h.setAttribute('label', 'Copy ' + i); h.setAttribute('value', 'v' + i); } },
    { name: 'td-masked-value', make: () => html('<td-masked-value label="SĐT" masked="09xx"></td-masked-value>'),
      poke: (h, i) => { h.setAttribute('label', 'L' + i); h.setAttribute('masked', '09x' + i); h.toggleAttribute('disabled', i % 2 === 1); } },
  ];

  /** @returns {number} live listeners on the host and its connected descendants */
  function liveOn(h, live) {
    let n = 0;
    for (const [t, keys] of live) if (t === h || (t instanceof Node && h.contains(t))) n += keys.size;
    return n;
  }

  for (const c of RERENDERS) {
    it(c.name + ': 4 re-renders while connected keep the listener count', async () => {
      const proto = EventTarget.prototype;
      const add = proto.addEventListener;
      const rem = proto.removeEventListener;
      const live = new Map();
      const key = (type, fn, o) => type + '|' + (typeof o === 'boolean' ? o : !!o?.capture) + '|' + fnId(fn);
      const ids = new WeakMap();
      let next = 0;
      const fnId = (fn) => { if (!fn || (typeof fn !== 'function' && typeof fn !== 'object')) return String(fn); if (!ids.has(fn)) ids.set(fn, ++next); return ids.get(fn); };
      proto.addEventListener = function (type, fn, o) {
        if (!(o && typeof o === 'object' && o.signal)) { if (!live.has(this)) live.set(this, new Set()); live.get(this).add(key(type, fn, o)); }
        return add.call(this, type, fn, o);
      };
      proto.removeEventListener = function (type, fn, o) { live.get(this)?.delete(key(type, fn, o)); return rem.call(this, type, fn, o); };
      try {
        const h = c.make();
        root.appendChild(h);
        await frames(3);
        c.poke(h, 0);
        await frames(3);
        const base = liveOn(h, live);
        for (let i = 1; i <= 4; i++) {
          c.poke(h, i);
          await frames(2);
        }
        c.poke(h, 0);
        await frames(3);
        expect(liveOn(h, live), 'live listeners on the host subtree').to.equal(base);
      } finally {
        proto.addEventListener = add;
        proto.removeEventListener = rem;
      }
    });
  }
});
