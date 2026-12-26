// v0.164.0 (garagesale): TdModal.setTitle() + setActionState({ hidden }) on fake instances (no DOM, no dialog build):
// the state logic only. Real focus / accessible names: td-v0164-modal-title-hidden.engines.browser-test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';

class Fake {
  constructor(tag) { this.tag = tag; this.attrs = new Map(); this.children = []; this.hidden = false; this.className = ''; this.focused = 0; this._text = ''; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  removeAttribute(k) { this.attrs.delete(k); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  replaceChildren(...c) { this.children = c; this._text = ''; }
  set textContent(t) { this._text = String(t); this.children = []; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  focus() { this.focused += 1; globalThis.document.activeElement = this; }
}
const body = new Fake('body');
globalThis.HTMLElement ??= class {};
globalThis.customElements ??= { define() {}, get() {} };
globalThis.document ??= {};
Object.assign(globalThis.document, {
  activeElement: body,
  body,
  head: globalThis.document.head ?? {},
  createElement: (t) => new Fake(t),
  addEventListener() {},
});

const { TdModal } = await import('./td-modal.js');
const { TdModalStackManager } = await import('./td-modal-stack.js');

function fakeModal({ showHeader = true } = {}) {
  const title = new Fake('h2');
  const header = new Fake('div');
  header.hidden = !showHeader;
  const dialog = new Fake('div');
  const btn = new Fake('button');
  const element = { querySelector: (s) => (s === '.td-modal__title' ? title : s === '.td-modal__header' ? header : null) };
  const entry = { btn, disabled: false };
  const inst = { id: 'm-fake', element, dialog, closed: false, busy: false, actionEntries: [entry], actionIds: new Map([['ok', entry]]) };
  TdModalStackManager.stack.push(inst);
  return { inst, title, dialog, btn, header };
}
const drop = (inst) => { TdModalStackManager.stack.splice(TdModalStackManager.stack.indexOf(inst), 1); };

test('setTitle: text only, true; unknown / closed modal → false', () => {
  const m = fakeModal();
  assert.equal(TdModal.setTitle('m-fake', '<b>Tên</b>'), true);
  assert.equal(m.title.textContent, '<b>Tên</b>');
  assert.equal(m.dialog.getAttribute('aria-label'), null); // header shown: aria-labelledby does the naming
  assert.equal(TdModal.setTitle('nope', 'x'), false);
  m.inst.closed = true;
  assert.equal(TdModal.setTitle('m-fake', 'x'), false);
  drop(m.inst);
});

test('setTitle: showHeader:false keeps aria-label in sync; empty text removes it', () => {
  const m = fakeModal({ showHeader: false });
  TdModal.setTitle('m-fake', 'Chi tiết');
  assert.equal(m.dialog.getAttribute('aria-label'), 'Chi tiết');
  TdModal.setTitle('m-fake', '');
  assert.equal(m.dialog.getAttribute('aria-label'), null);
  drop(m.inst);
});

test('setTitle pending: skeleton bar (aria-hidden) + td-sr-only labels.loading; next setTitle replaces it', () => {
  const m = fakeModal({ showHeader: false });
  assert.equal(TdModal.setTitle('m-fake', 'ignored', { pending: true }), true);
  const [bar, sr] = m.title.children;
  assert.equal(bar.className, 'td-skeleton td-skeleton--w-50');
  assert.equal(bar.getAttribute('aria-hidden'), 'true');
  assert.equal(sr.className, 'td-sr-only');
  assert.equal(sr.textContent, 'Đang tải');
  assert.equal(m.title.textContent, 'Đang tải');
  assert.equal(m.dialog.getAttribute('aria-label'), 'Đang tải');
  TdModal.setTitle('m-fake', 'Đơn #12');
  assert.equal(m.title.children.length, 0);
  assert.equal(m.title.textContent, 'Đơn #12');
  assert.equal(m.dialog.getAttribute('aria-label'), 'Đơn #12');
  TdModal.labels.loading = 'Loading';
  TdModal.setTitle('m-fake', '', { pending: true });
  assert.equal(m.title.textContent, 'Loading');
  TdModal.labels.loading = 'Đang tải';
  drop(m.inst);
});

test('setActionState hidden: sets button.hidden; focused button hands focus to the dialog first', () => {
  const m = fakeModal();
  assert.equal(TdModal.setActionState('m-fake', 'ok', { hidden: true }), true);
  assert.equal(m.btn.hidden, true);
  assert.equal(m.dialog.focused, 0); // not focused → no focus move
  assert.equal(TdModal.setActionState('m-fake', 'ok', { hidden: false }), true);
  assert.equal(m.btn.hidden, false);
  globalThis.document.activeElement = m.btn;
  TdModal.setActionState('m-fake', 0, { hidden: true });
  assert.equal(m.dialog.focused, 1);
  assert.equal(globalThis.document.activeElement, m.dialog);
  assert.equal(m.btn.hidden, true);
  assert.equal(m.btn.disabled, undefined); // hidden is not disabled
  TdModal.setActionState('m-fake', 0, {}); // no key → untouched
  assert.equal(m.btn.hidden, true);
  drop(m.inst);
});
