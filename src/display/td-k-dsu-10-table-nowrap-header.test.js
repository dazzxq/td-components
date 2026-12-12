import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// K-DSU-10: td-table one-line headers (opt-in) — markup only. Layout: td-k-dsu-10-table-nowrap-header.engines.browser-test.js.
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

const head = (columns) => {
  const el = new TdTable();
  el._columns = columns;
  return el.render();
};
const ths = (html) => html.match(/<th class="[^"]*"/g) || [];

describe('td-table nowrapHeader (K-DSU-10) markup', () => {
  it('default: no column option -> no header class (markup identical to before)', () => {
    const plain = head([{ key: 'a', label: 'A' }, { key: 'b', label: 'B', sortable: true }]);
    assert.ok(!plain.includes('td-table__th--nowrap'));
    assert.ok(!plain.includes('td-table__th--wrap'));
    for (const v of [undefined, null, 0, '', 'yes']) {
      assert.equal(head([{ key: 'a', label: 'A', nowrapHeader: v }, { key: 'b', label: 'B', sortable: true }]), plain);
    }
  });

  it('true -> th--nowrap, false -> th--wrap, only on that column', () => {
    const h = ths(head([
      { key: 'a', label: 'A', nowrapHeader: true },
      { key: 'b', label: 'B', nowrapHeader: false, sortable: true },
      { key: 'c', label: 'C' },
    ]));
    assert.ok(h[0].includes('td-table__th--nowrap') && !h[0].includes('--wrap'));
    assert.ok(h[1].includes('td-table__th--wrap') && h[1].includes('td-table__th--sortable'));
    assert.ok(!h[2].includes('--nowrap') && !h[2].includes('--wrap'));
  });

  it('host property reflects the attribute, render untouched', () => {
    const el = new TdTable();
    assert.equal(el.nowrapHeader, false);
    el.nowrapHeader = true;
    assert.equal(el.hasAttribute('nowrap-header'), true);
    assert.equal(el.nowrapHeader, true);
    el.nowrapHeader = false;
    assert.equal(el.hasAttribute('nowrap-header'), false);
  });
});
