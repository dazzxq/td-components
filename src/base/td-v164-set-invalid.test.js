// v0.164.0 (garagesale) — TdFormElement.setInvalid(invalid, { describedBy }): the runtime-invalid state machine on a stub
// host (no DOM: the base methods only touch the aria target, the error note and ElementInternals). Every control family
// in real engines: src/base/td-v164-set-invalid.engines.browser-test.js.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

globalThis.HTMLElement ??= class {};
globalThis.customElements ??= { get: () => undefined, define: () => {} };
const { TdFormElement } = await import('./td-form-element.js');

class FakeNode {
  constructor(tag) { this.localName = tag; this.attrs = new Map(); this.id = ''; this.className = ''; this.textContent = ''; this.parent = null; }
  getAttribute(n) { return this.attrs.has(n) ? this.attrs.get(n) : null; }
  setAttribute(n, v) { this.attrs.set(n, String(v)); }
  removeAttribute(n) { this.attrs.delete(n); }
  hasAttribute(n) { return this.attrs.has(n); }
  remove() { if (this.parent) this.parent.kids.delete(this); this.parent = null; }
}
globalThis.document ??= { createElement: (t) => new FakeNode(t) };

class Field extends TdFormElement {
  static get errorContract() { return true; }
}
class NoContract extends TdFormElement {}

/** a connected, rendered stub host: target control, page elements by id, internals log */
function host({ Cls = Field, page = {}, attrs = {} } = {}) {
  const h = Object.create(Cls.prototype);
  const target = new FakeNode('input');
  const kids = new Set();
  const byId = new Map(Object.entries(page).map(([id, text]) => [id, Object.assign(new FakeNode('p'), { id, textContent: text })]));
  const a = new Map(Object.entries(attrs));
  const validity = [];
  Object.assign(h, {
    id: 'f', localName: 'td-test', _initialized: true, kids, target, log: validity,
    _baseFlags: {}, _baseMessage: '', _customMessage: '', _runtimeError: null, _extInvalid: false, _extDescribedBy: [],
    _linkedHints: new Map(),
    _internals: { setValidity: (flags, message) => validity.push({ flags: { ...flags }, message: message ?? '' }) },
    getAttribute: (n) => a.get(n) ?? null, hasAttribute: (n) => a.has(n),
    contains: (n) => n === target || kids.has(n),
    getRootNode: () => ({ getElementById: (id) => byId.get(id) || null }),
    _ariaTarget: () => target, _focusTarget: () => target,
    _mountErrorNote: (note) => { kids.add(note); note.parent = { kids }; },
    _describedByIds: () => [], _applyHelperState: () => {},
  });
  return h;
}
const desc = (h) => (h.target.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
const last = (h) => h.log[h.log.length - 1];
const note = (h) => [...h.kids].find((k) => k.className === 'td-field-error') || null;

describe('TdFormElement.setInvalid (v0.164.0)', () => {
  it('true → aria-invalid, no error note, no aria-errormessage; false → all gone', () => {
    const h = host();
    h.setInvalid(true);
    assert.equal(h.target.getAttribute('aria-invalid'), 'true');
    assert.equal(h.target.hasAttribute('aria-errormessage'), false);
    assert.equal(note(h), null);
    assert.equal(h.errorMessage, '');
    h.setInvalid(false);
    assert.equal(h.target.hasAttribute('aria-invalid'), false);
  });

  it('describedBy ids join aria-describedby after the page ids; false removes only them', () => {
    const h = host({ page: { sum: 'Giá bán phải nhỏ hơn giá gốc' } });
    h.target.setAttribute('aria-describedby', 'page-a');
    h.setInvalid(true, { describedBy: ['sum', 'other'] });
    assert.deepEqual(desc(h), ['page-a', 'sum', 'other']);
    h.setInvalid(true, { describedBy: 'sum' }); // each call replaces the state
    assert.deepEqual(desc(h), ['page-a', 'sum']);
    h.setInvalid(false);
    assert.deepEqual(desc(h), ['page-a']);
  });

  it('an id the page wrote itself is never removed by setInvalid(false)', () => {
    const h = host();
    h.target.setAttribute('aria-describedby', 'sum');
    h.setInvalid(true, { describedBy: ['sum'] });
    assert.deepEqual(desc(h), ['sum']);
    h.setInvalid(false);
    assert.deepEqual(desc(h), ['sum']);
  });

  it('ids with whitespace / non-strings are dropped with ONE warning', () => {
    const h = host();
    const warn = console.warn;
    const seen = [];
    console.warn = (m) => seen.push(m);
    try {
      h.setInvalid(true, { describedBy: ['ok', 'a b', 3, '', null] });
      h.setInvalid(true, { describedBy: 'x y' });
    } finally { console.warn = warn; }
    assert.deepEqual(desc(h), []);
    assert.equal(seen.length, 1);
    h.setInvalid(true, { describedBy: ['ok', 'ok'] });
    assert.deepEqual(desc(h), ['ok']);
  });

  it('validity: customError; message = describedBy text (trimmed, ≤ 300) else TdFormElement.labels.invalid', () => {
    const h = host({ page: { sum: '  Tổng   phải\n bằng 100  ', long: 'x'.repeat(400), empty: '  ' } });
    h.setInvalid(true, { describedBy: ['missing', 'empty', 'sum'] });
    assert.deepEqual(last(h), { flags: { customError: true }, message: 'Tổng phải bằng 100' });
    h.setInvalid(true, { describedBy: ['long'] });
    assert.equal(last(h).message.length, 300);
    h.setInvalid(true);
    assert.equal(last(h).message, 'Giá trị không hợp lệ');
    assert.equal(TdFormElement.labels.invalid, 'Giá trị không hợp lệ');
    h.setInvalid(false);
    assert.deepEqual(last(h), { flags: {}, message: '' });
  });

  it('subclass flags keep their message; setCustomValidity wins; setError message wins over describedBy', () => {
    const h = host({ page: { sum: 'Tóm tắt' } });
    h.setInvalid(true, { describedBy: ['sum'] });
    h._setValidity({ valueMissing: true }, 'Bắt buộc');
    assert.deepEqual(last(h), { flags: { valueMissing: true, customError: true }, message: 'Bắt buộc' });
    h._setValidity({});
    assert.deepEqual(last(h), { flags: { customError: true }, message: 'Tóm tắt' });
    h.setError('Lỗi riêng');
    assert.deepEqual(last(h), { flags: { customError: true }, message: 'Lỗi riêng' });
    h.setCustomValidity('Tuỳ chỉnh');
    assert.deepEqual(last(h), { flags: { customError: true }, message: 'Tuỳ chỉnh' });
    h.setCustomValidity('');
    h.setError('');
    assert.deepEqual(last(h), { flags: { customError: true }, message: 'Tóm tắt' });
  });

  it('setError and setInvalid are independent: clearing one keeps the other', () => {
    const h = host({ page: { sum: 'S' } });
    h.setInvalid(true, { describedBy: ['sum'] });
    h.setError('Sai');
    assert.equal(note(h)?.textContent, 'Sai');
    assert.equal(h.target.getAttribute('aria-errormessage'), 'f-error');
    assert.deepEqual(desc(h), ['f-error', 'sum']);
    h.setError('');
    assert.equal(note(h), null);
    assert.equal(h.target.getAttribute('aria-invalid'), 'true'); // setInvalid still on
    assert.equal(h.target.hasAttribute('aria-errormessage'), false);
    assert.deepEqual(desc(h), ['sum']);
    h.setError('Sai');
    h.setInvalid(false);
    assert.equal(h.target.getAttribute('aria-invalid'), 'true'); // setError still on
    assert.deepEqual(desc(h), ['f-error']);
    assert.deepEqual(last(h), { flags: {}, message: '' });
  });

  it('a later _applyErrorState (every re-render path) keeps the state', () => {
    const h = host();
    h.setInvalid(true, { describedBy: ['x'] });
    h.target = new FakeNode('input'); // a re-render replaced the control
    h._ariaTarget = () => h.target;
    h._applyErrorState();
    assert.equal(h.target.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(desc(h), ['x']);
  });

  it('form reset clears both setError and setInvalid (and the customError)', () => {
    const h = host();
    h._restoreDefaults = () => {};
    h.setInvalid(true, { describedBy: ['x'] });
    h.setError('Sai');
    h.formResetCallback();
    assert.equal(h.errorMessage, '');
    assert.equal(h.target.hasAttribute('aria-invalid'), false);
    assert.deepEqual(desc(h), []);
    assert.deepEqual(last(h), { flags: {}, message: '' });
  });

  it('before the first render: state kept, validity set at once; aria applied by the first _applyErrorState', () => {
    const h = host();
    h._initialized = false;
    h.setInvalid(true);
    assert.equal(h.target.hasAttribute('aria-invalid'), false);
    assert.deepEqual(last(h).flags, { customError: true });
    h._initialized = true;
    h._applyErrorState();
    assert.equal(h.target.getAttribute('aria-invalid'), 'true');
  });

  it('a control without the error contract ignores it, like setError()', () => {
    const h = host({ Cls: NoContract });
    h.setInvalid(true, { describedBy: ['x'] });
    assert.equal(h._extInvalid, false);
    assert.equal(h.target.hasAttribute('aria-invalid'), false);
    assert.equal(h.log.length, 0);
  });

  it('defaults untouched: no setInvalid → the error contract markup is exactly as before', () => {
    const h = host();
    h.setError('Sai');
    assert.deepEqual([...h.target.attrs], [['aria-invalid', 'true'], ['aria-errormessage', 'f-error'], ['aria-describedby', 'f-error']]);
    h.setError('');
    assert.deepEqual([...h.target.attrs], []);
    assert.equal(h.log.length, 0); // setError alone never touches validity
  });
});
