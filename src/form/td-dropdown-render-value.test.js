import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// v0.134.0 (plan docs/internal/plans/v0.134.0-dropdown-render-value.md) — the `renderValue` property contract under a
// minimal DOM shim (the trigger drawing itself is covered by td-v1340-dropdown-render-value.engines.browser-test.js).
class MockHTMLElement {
  constructor() { this._attributes = new Map(); }
  getAttribute(n) { return this._attributes.get(n) ?? null; }
  setAttribute(n, v) { this._attributes.set(n, String(v)); }
  removeAttribute(n) { this._attributes.delete(n); }
  hasAttribute(n) { return this._attributes.has(n); }
  addEventListener() {}
  removeEventListener() {}
  querySelector() { return null; }
  attachInternals() { return { setFormValue() {}, setValidity() {} }; }
}
const registry = new Map();
globalThis.HTMLElement ??= MockHTMLElement;
globalThis.customElements ??= {
  get: (n) => registry.get(n),
  define: (n, c) => { if (!registry.has(n)) registry.set(n, c); },
  whenDefined: () => Promise.resolve(),
};

const { TdDropdown } = await import('./td-dropdown.js');

describe('v0.134.0 td-dropdown renderValue property', () => {
  it('keeps a function, anything else is null', () => {
    const el = new TdDropdown();
    assert.equal(el.renderValue, null);
    const fn = () => 'x';
    el.renderValue = fn;
    assert.equal(el.renderValue, fn);
    for (const bad of ['fn', 1, {}, undefined, null]) {
      el.renderValue = fn;
      el.renderValue = bad;
      assert.equal(el.renderValue, null);
    }
  });

  it('re-draws the trigger value only once initialised (the SSR / placeholder span is left alone before)', () => {
    const el = new TdDropdown();
    let calls = 0;
    el._updateValueText = () => { calls++; };
    el._initialized = false;
    el.renderValue = () => 'x';
    assert.equal(calls, 0);
    el._initialized = true;
    el.renderValue = () => 'y';
    el.renderValue = null; // removing re-draws too
    assert.equal(calls, 2);
  });

  it('a pre-upgrade own property is replayed onto the accessor (UPGRADE_PROPS)', () => {
    const el = new TdDropdown();
    const fn = () => 'x';
    Object.defineProperty(el, 'renderValue', { value: fn, writable: true, configurable: true, enumerable: true });
    el._selectChecked = true; // skip the <select> enhancement branch of connectedCallback
    try { el.connectedCallback(); } catch { /* the shim has no DOM to render into */ }
    assert.equal(Object.prototype.hasOwnProperty.call(el, 'renderValue'), false);
    assert.equal(el.renderValue, fn);
  });
});
