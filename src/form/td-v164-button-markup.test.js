// v0.164.0 (garagesale) — tdButton() builds the tree native PHP td_button() prints (shared cases:
// button-markup-cases.fixture.js; PHP side test/php/td-v164-button-markup.test.js). A minimal self-written DOM with a
// browser-style serializer; the real engines: td-v164-button-markup.engines.browser-test.js.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BUTTON_MARKUP_CASES } from './button-markup-cases.fixture.js';

class FakeText {
  constructor(data) { this.nodeType = 3; this.data = data; this.parentNode = null; }
}
class FakeElement {
  constructor(localName, doc, ns = null) {
    this.nodeType = 1;
    this.localName = localName;
    this.namespaceURI = ns;
    this.ownerDocument = doc;
    this.parentNode = null;
    this.childNodes = [];
    this.attrs = new Map();
    const self = this;
    this.classList = { contains: (c) => (self.attrs.get('class') || '').split(/\s+/).includes(c) };
  }
  get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
  get hidden() { return this.attrs.has('hidden'); }
  set hidden(v) { if (v) this.attrs.set('hidden', ''); else this.attrs.delete('hidden'); }
  set textContent(v) { this.childNodes = [new FakeText(String(v))]; }
  getAttribute(n) { return this.attrs.has(n) ? this.attrs.get(n) : null; }
  setAttribute(n, v) { this.attrs.set(n, String(v)); }
  appendChild(c) { return this.insertBefore(c, null); }
  insertBefore(c, ref) {
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c);
    c.parentNode = this;
    return c;
  }
}
const doc = {
  createElement: (t) => new FakeElement(t, doc),
  createElementNS: (ns, t) => new FakeElement(t, doc, ns),
};
globalThis.document = doc;

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/\u00a0/g, '&nbsp;');
/** browser outerHTML of the fake tree */
function html(n) {
  if (n.nodeType === 3) return escText(n.data);
  const attrs = [...n.attrs].map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
  return `<${n.localName}${attrs}>${n.childNodes.map(html).join('')}</${n.localName}>`;
}
/** the PHP markup as a browser would serialize it after parsing (bare booleans, self-closed svg shapes, quote entities) */
function browserForm(php) {
  return php
    .replace(/<(path|circle|rect|line|polyline|polygon|ellipse)((?: [^>]*?)?)\/>/g, '<$1$2></$1>')
    .replace(/ (disabled|hidden)(?=[ >])/g, ' $1=""')
    .replace(/&#039;/g, "'")
    .replace(/>([^<]*)</g, (m, t) => `>${t.replace(/&quot;/g, '"')}<`);
}

await import('../icons/td-icon.js'); // the full facade: core geometry installed (a component would import per-icon modules)
const { tdButton } = await import('./button-markup.js');

describe('tdButton (v0.164.0) = native td_button', () => {
  BUTTON_MARKUP_CASES.forEach(([label, o, php], i) => {
    it(`case ${i}: ${JSON.stringify(label)} ${JSON.stringify(o)}`, () => {
      assert.equal(html(tdButton(label, o)), browserForm(php));
    });
  });

  it('no options object / junk options → the default secondary md button; never innerHTML', () => {
    const [, , php] = BUTTON_MARKUP_CASES[0];
    assert.equal(html(tdButton('Lưu')), browserForm(php));
    assert.equal(html(tdButton('Lưu', null)), browserForm(php));
    assert.equal(html(tdButton('Lưu', { id: '', ariaLabel: '', class: 42, icon: 7 })), browserForm(php));
    const b = tdButton('<img src=x onerror=alert(1)>');
    assert.equal(b.children[0].childNodes[0].data, '<img src=x onerror=alert(1)>');
  });

  it('the returned button carries the shared spinner once (setButtonBusy finds it)', () => {
    const b = tdButton('Lưu', { icon: 'check' });
    assert.equal(b.children.filter((c) => c.classList.contains('td-btn__spinner')).length, 1);
  });
});
