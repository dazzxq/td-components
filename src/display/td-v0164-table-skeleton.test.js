import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

// v0.164.0 (garagesale): td-table skeleton shape — column `skeleton: { lead, width }` markup + validation, and the
// `loading-reserve-pagination` decision in _syncPag (stubbed DOM). Real layout / heights:
// td-v0164-table-skeleton.engines.browser-test.js.
class MockHTMLElement {
  constructor() { this._a = new Map(); }
  addEventListener() {}
  getAttribute(n) { return this._a.get(n) ?? null; }
  hasAttribute(n) { return this._a.has(n); }
  setAttribute(n, v) { this._a.set(n, String(v)); }
}
globalThis.HTMLElement = MockHTMLElement;
globalThis.customElements = { define() {}, get() {} };
globalThis.document = { createElement: () => ({}), head: {}, addEventListener() {}, activeElement: null };
globalThis.window = globalThis;
const { TdTable } = await import('./td-table.js');

const BAR = '<span class="td-table__skeleton"></span>';
const markup = (columns) => { const el = new TdTable(); el._columns = columns; return { el, html: el._skeletonHtml() }; };

describe('td-table skeleton shape (v0.164.0) markup', () => {
  let warns;
  const origWarn = console.warn;
  beforeEach(() => { warns = []; console.warn = (...a) => { warns.push(a.join(' ')); }; });
  afterEach(() => { console.warn = origWarn; });

  it('no option: byte-identical markup, no warning', () => {
    const plain = markup([{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }]).html;
    for (const off of [undefined, null]) {
      assert.equal(markup([{ key: 'a', label: 'A', skeleton: off }, { key: 'b', label: 'B' }]).html, plain);
    }
    assert.ok(!plain.includes('skeleton-lead') && !plain.includes('skeleton-group'));
    assert.equal((plain.match(new RegExp(BAR, 'g')) || []).length, 2 * 5);
    assert.deepEqual(warns, []);
  });

  it('lead circle / square: group + lead before the bar, only for that column', () => {
    const { html } = markup([{ key: 'a', label: 'A', skeleton: { lead: 'circle' } }, { key: 'b', label: 'B', skeleton: { lead: 'square' } }, { key: 'c', label: 'C' }]);
    assert.match(html, /<td [^>]*data-col="0"[^>]*><span class="td-table__skeleton-group"><span class="td-table__skeleton-lead td-table__skeleton-lead--circle"><\/span><span class="td-table__skeleton"><\/span><\/span><\/td>/);
    assert.match(html, /td-table__skeleton-lead--square/);
    assert.match(html, /<td [^>]*data-col="2"[^>]*><span class="td-table__skeleton"><\/span><\/td>/);
    assert.deepEqual(warns, []);
  });

  it('invalid lead / width / shape: ignored with one warning each, markup as without', () => {
    const plain = markup([{ key: 'a', label: 'A' }]).html;
    const m = markup([{ key: 'a', label: 'A', skeleton: { lead: 'triangle', width: 'url(x)' } }]);
    assert.equal(m.html, plain);
    assert.equal(m.el._skeletonCol(m.el._columns[0]).width, undefined);
    assert.equal(warns.length, 2);
    markup([{ key: 'a', skeleton: 'wide' }]);
    assert.equal(warns.length, 3);
    // repeated renders do not repeat the warning
    const el = new TdTable();
    el._columns = [{ key: 'a', skeleton: { lead: 'x' } }];
    el._skeletonHtml(); el._skeletonHtml();
    assert.equal(warns.length, 4);
  });

  it('width: validated through safeCssDimension', () => {
    const el = new TdTable();
    assert.equal(el._skeletonCol({ skeleton: { width: '40%' } }).width, '40%');
    assert.equal(el._skeletonCol({ skeleton: { width: '6rem' } }).width, '6rem');
    assert.equal(el._skeletonCol({ skeleton: { width: '120px' } }).width, '120px');
    assert.equal(el._skeletonCol({ skeleton: { width: 'calc(1px; x)' } }).width, undefined);
  });
});

/** Run _syncPag against a stubbed table; returns what it decided. */
function sync({ attr = true, total, loading = true, server = false, awaiting = false, page = 1 }) {
  const mkPag = () => {
    const a = new Map();
    return { a, hasAttribute: (n) => a.has(n), getAttribute: (n) => a.get(n) ?? null, setAttribute: (n, v) => a.set(n, String(v)), removeAttribute: (n) => a.delete(n), toggleAttribute() {} };
  };
  const el = (extra = {}) => { const s = new Set(); return { hidden: true, contains: () => false, hasAttribute: (n) => s.has(n), toggleAttribute: (n, f) => { if (f) s.add(n); else s.delete(n); }, ...extra }; };
  const top = el();
  const footer = el();
  const cls = new Set();
  const pagTop = Object.assign(mkPag(), { parentElement: top, contains: () => false });
  const t = {
    _awaiting: awaiting, _infoMemo: new Map(), _currentPage: page, _refocusPagination: null,
    hasAttribute: (n) => (n === 'loading-reserve-pagination' ? attr : false),
    _getActiveColor: () => '', _getPerPage: () => 10, _treeOn: () => false, _syncPagInfo() {}, _getTitle: () => '', _colMenuOn: () => false,
    _pagTop: pagTop, _pagBottom: mkPag(), _footer: footer, _header: { hidden: false },
    _root: { classList: { contains: (c) => cls.has(c), toggle: (c, f) => { if (f) cls.add(c); else cls.delete(c); } } },
    _warnOnce: (m) => warns.push(m),
  };
  const warns = [];
  const shown = TdTable.prototype._syncPag.call(t, total, loading, server);
  return { shown, footerHidden: footer.hidden, topHidden: top.hidden, footerInert: footer.hasAttribute('inert'), topInert: top.hasAttribute('inert'),
    reserved: cls.has('td-table--pag-reserved'), totalAttr: t._pagBottom.getAttribute('total-items'), pageAttr: t._pagBottom.getAttribute('current-page'), warns };
}

describe('td-table loading-reserve-pagination (v0.164.0) _syncPag', () => {
  it('off (default): loading hides the bars exactly as before', () => {
    const r = sync({ attr: false, total: 50 });
    assert.deepEqual([r.shown, r.footerHidden, r.reserved, r.footerInert], [false, true, false, false]);
  });

  it('on + loading + a known total: bars stay in layout, hidden + inert, real total, shown=false for focus logic', () => {
    const r = sync({ total: 50, page: 3 });
    assert.deepEqual([r.shown, r.footerHidden, r.topHidden, r.reserved, r.footerInert, r.topInert], [false, false, false, true, true, true]);
    assert.equal(r.totalAttr, '50');
    assert.equal(r.pageAttr, '3');
  });

  it('on + first load without a total (client 0 / server null): one-page placeholder, no warning', () => {
    for (const o of [{ total: 0 }, { total: null, server: true }]) {
      const r = sync(o);
      assert.deepEqual([r.footerHidden, r.reserved, r.footerInert, r.totalAttr, r.pageAttr, r.warns], [false, true, true, '1', '1', []]);
    }
  });

  it('loading ends: reservation lifted; with a total the bars show, without one (server) they hide + warn', () => {
    const ok = sync({ total: 50, loading: false });
    assert.deepEqual([ok.shown, ok.footerHidden, ok.reserved, ok.footerInert], [true, false, false, false]);
    const none = sync({ total: null, server: true, loading: false });
    assert.deepEqual([none.shown, none.footerHidden, none.reserved], [false, true, false]);
    assert.equal(none.warns.length, 1);
  });

  it('a controlled request in flight (awaiting) keeps the bars as before: shown, not reserved', () => {
    const r = sync({ total: 50, awaiting: true });
    assert.deepEqual([r.shown, r.reserved, r.footerInert], [true, false, false]);
  });

  it('without the attribute, server mode with no total stays hidden while loading', () => {
    const r = sync({ attr: false, total: null, server: true });
    assert.deepEqual([r.shown, r.footerHidden, r.reserved, r.warns], [false, true, false, []]);
  });
});
