import { test } from 'node:test';
import assert from 'node:assert/strict';

// v0.133.0 (plan docs/internal/plans/v0.133.0-toolbar.md) — td-toolbar's pure key helpers. Roving focus, labels and
// layout: td-v1330-toolbar.engines.browser-test.js.
class MockHTMLElement {
  getAttribute() { return null; }
  hasAttribute() { return false; }
  setAttribute() {}
}
globalThis.HTMLElement ??= MockHTMLElement;
globalThis.customElements ??= { define() {}, get() {} };
globalThis.document ??= { createElement: () => ({}), head: {}, addEventListener() {} };

const { nextIndex, isTextEntry } = await import('./td-toolbar.js');

test('nextIndex: ArrowRight / ArrowLeft wrap around, Home / End, other keys -1', () => {
  assert.equal(nextIndex(0, 3, 'ArrowRight'), 1);
  assert.equal(nextIndex(2, 3, 'ArrowRight'), 0);
  assert.equal(nextIndex(0, 3, 'ArrowLeft'), 2);
  assert.equal(nextIndex(2, 3, 'ArrowLeft'), 1);
  assert.equal(nextIndex(1, 3, 'Home'), 0);
  assert.equal(nextIndex(1, 3, 'End'), 2);
  for (const k of ['ArrowUp', 'ArrowDown', 'Tab', 'Enter', ' ', 'a']) assert.equal(nextIndex(1, 3, k), -1, k);
});

test('nextIndex: one item stays on itself, no items → -1', () => {
  assert.equal(nextIndex(0, 1, 'ArrowRight'), 0);
  assert.equal(nextIndex(0, 1, 'ArrowLeft'), 0);
  assert.equal(nextIndex(0, 1, 'End'), 0);
  assert.equal(nextIndex(0, 0, 'ArrowRight'), -1);
  assert.equal(nextIndex(0, 0, 'Home'), -1);
});

const el = (tagName, attrs = {}, extra = {}) => ({
  tagName, isContentEditable: false, ...extra,
  getAttribute: (n) => (n in attrs ? attrs[n] : null),
});

test('isTextEntry: caret controls keep their arrows, button-like controls do not', () => {
  assert.equal(isTextEntry(el('INPUT')), true, 'input without type = text');
  assert.equal(isTextEntry(el('INPUT', { type: 'search' })), true);
  assert.equal(isTextEntry(el('INPUT', { type: 'range' })), true, 'range: arrows move the value');
  assert.equal(isTextEntry(el('INPUT', { type: ' Checkbox ' })), false);
  assert.equal(isTextEntry(el('INPUT', { type: 'button' })), false);
  assert.equal(isTextEntry(el('TEXTAREA')), true);
  assert.equal(isTextEntry(el('SELECT')), true);
  assert.equal(isTextEntry(el('DIV', {}, { isContentEditable: true })), true);
  assert.equal(isTextEntry(el('DIV', { contenteditable: '' })), true);
  assert.equal(isTextEntry(el('DIV', { contenteditable: 'false' })), false);
  assert.equal(isTextEntry(el('BUTTON')), false);
  assert.equal(isTextEntry(el('A', { href: '#' })), false);
  assert.equal(isTextEntry(null), false);
});
