import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// K-DCMS-01 td-table `tree-lines`: property / attribute surface and the CSS contract that a browser cannot show
// (forced colours, the cards rule inside the responsive variants block, the default being untouched). Behaviour and
// geometry: td-k-dcms-01-tree-lines.engines.browser-test.js.
class MockHTMLElement {
  constructor() { this._a = new Map(); }
  addEventListener() {}
  getAttribute(n) { return this._a.get(n) ?? null; }
  hasAttribute(n) { return this._a.has(n); }
  setAttribute(n, v) { this._a.set(n, String(v)); }
  removeAttribute(n) { this._a.delete(n); }
  toggleAttribute(n, force) {
    const on = force === undefined ? !this._a.has(n) : !!force;
    if (on) this._a.set(n, ''); else this._a.delete(n);
    return on;
  }
}
globalThis.HTMLElement = MockHTMLElement;
globalThis.customElements = { define() {}, get() {} };
globalThis.document = { createElement: () => ({}), head: {}, addEventListener() {} };
globalThis.window = globalThis;
const { TdTable } = await import('./td-table.js');
const css = readFileSync(new URL('../styles/components/table.css', import.meta.url), 'utf8');

describe('td-table tree-lines (K-DCMS-01) surface', () => {
  it('is an observed boolean attribute, absent by default', () => {
    assert.ok(TdTable.observedAttributes.includes('tree-lines'));
    assert.ok(TdTable.booleanAttributes.includes('tree-lines'));
    const el = new TdTable();
    assert.equal(el.hasAttribute('tree-lines'), false);
  });

  it('the default render markup does not mention the guides', () => {
    const el = new TdTable();
    el._columns = [{ key: 'a', label: 'A' }];
    el.setAttribute('tree', '');
    const html = el.render();
    assert.ok(!html.includes('tree-guide') && !html.includes('tree-line'));
  });
});

describe('td-table tree-lines (K-DCMS-01) CSS contract', () => {
  it('declares the token with the documented default, and no second geometry token', () => {
    assert.match(css, /--td-table-tree-line:\s*var\(--td-table-tree-guide\);/);
    assert.ok(!/--td-table-tree-line-(w|width|size)/.test(css));
  });

  it('the line is a fixed 1px and uses logical properties only (RTL-aware)', () => {
    const block = css.slice(css.indexOf('K-DCMS-01 `tree-lines`'), css.indexOf('Status row of a lazy branch'));
    assert.ok(block.length > 500);
    assert.ok(!/(?:^|[\s;{])(?:left|right|margin-left|margin-right|border-left|border-right|padding-left|padding-right)\s*:/m.test(block));
    for (const w of block.match(/border-(?:inline|block)-(?:start|end)-width:\s*[^;]+;/g)) assert.match(w, /:\s*1px;/);
  });

  it('is gated on the attribute: the cell is only positioned with [tree-lines] (never a pinned cell; an unpinned one is)', () => {
    assert.match(css, /:where\(td-table\[tree-lines\]\) \.td-table--tree:not\(\.td-table--sticky-end\) \.td-table__cell--tree/);
    assert.match(css, /:where\(td-table\[tree-lines\]\) \.td-table--tree\.td-table--sticky-end \.td-table__cell--tree:not\(\.td-table__sticky-end\)/);
    assert.ok(!/^\t\.td-table__cell--tree\s*\{[^}]*position:/m.test(css));
  });

  it('forced colours: every line is CanvasText', () => {
    const fc = css.slice(css.indexOf('@media (forced-colors: active)'));
    const at = fc.indexOf('connector lines keep a visible');
    assert.ok(at > 0);
    const rule = fc.slice(at, fc.indexOf('}', at));
    assert.match(rule, /border-color:\s*CanvasText/);
    for (const sel of ['--rail::before', '--tee::before', '--elbow::before', '--tee::after', '--elbow::after', 'tree-guides::after']) assert.ok(rule.includes(sel), sel);
  });

  it('cards hide the guides inside the @td-variants block (all three card-below copies)', () => {
    const start = css.indexOf('@td-variants source=');
    const end = css.indexOf('@td-variants-end');
    const block = css.slice(start, end);
    assert.match(block, /:where\(td-table\[layout="cards"\]\) \.td-table__tree-guides\s*\{\s*display:\s*none;/);
  });

  it('the coarse-pointer toggle slot is mirrored into the private slot variable', () => {
    assert.match(css, /--_td-tree-t:\s*var\(--td-touch-min\)/);
    assert.match(css, /:where\(td-table\[tree-lines\]\)\s*\{\s*--_td-tree-t:\s*max\(var\(--td-table-tree-toggle-size\), 24px\);/);
  });
});
