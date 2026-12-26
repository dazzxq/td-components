// v0.164.0 (garagesale): JS tdBadge() === PHP td_badge() for a matrix of options (src/display/badge.js). The JS side runs on a
// minimal DOM shim (no jsdom); attribute order inside a tag is normalised (the icon runtime and PHP order svg attributes differently).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { HAS_PHP, runPhp } from './php.mjs';

const skip = !HAS_PHP && 'php >= 8.0 CLI not found';
const SVG_NS = 'http://www.w3.org/2000/svg';
const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => escText(s).replace(/"/g, '&quot;');

class Text { constructor(t) { this.data = t; } get outerHTML() { return escText(this.data); } }
class El {
  constructor(tag, ns) { this.localName = tag; this.namespaceURI = ns; this._attrs = new Map(); this.children = []; }
  setAttribute(k, v) { this._attrs.set(k, String(v)); }
  getAttribute(k) { return this._attrs.has(k) ? this._attrs.get(k) : null; }
  hasAttribute(k) { return this._attrs.has(k); }
  getAttributeNames() { return [...this._attrs.keys()]; }
  removeAttribute(k) { this._attrs.delete(k); }
  get attributes() { return [...this._attrs].map(([name, value]) => ({ name, value })); }
  get nodeType() { return 1; }
  get childNodes() { return this.children; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { for (const x of c) this.children.push(typeof x === 'string' ? new Text(x) : x); }
  replaceChildren(...c) { this.children = c; }
  set textContent(t) { this.children = t === '' ? [] : [new Text(String(t))]; }
  querySelectorAll() { return []; }
  get outerHTML() {
    const a = [...this._attrs].sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
    return `<${this.localName}${a}>${this.children.map((c) => c.outerHTML).join('')}</${this.localName}>`;
  }
}
globalThis.document = { createElementNS: (ns, tag) => new El(tag, ns), createElement: (tag) => new El(tag, null) };

/** sort the attributes of every tag in PHP's markup the same way the shim does */
const normPhp = (html) => html.replace(/<([a-z]+)((?:\s+[a-zA-Z-]+="[^"]*")*)\s*>/g, (m, tag, attrs) => {
  const list = [...attrs.matchAll(/\s+([a-zA-Z-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]).sort(([x], [y]) => (x < y ? -1 : 1));
  return `<${tag}${list.map(([k, v]) => ` ${k}="${v}"`).join('')}>`;
}).replace(/<(path|circle|line|rect|polyline|polygon|ellipse)([^>]*)\/>/g, '<$1$2></$1>');

const MATRIX = [
  ['Đã duyệt', {}],
  ['Đã duyệt', { variant: 'success' }],
  ['Nháp', { variant: 'warning', stamp: true }],
  ['Hết hạn', { variant: 'danger', outline: true }],
  ['Kính', { variant: 'info', glass: true }],
  ['Tất cả', { variant: 'accent', outline: true, stamp: true, glass: true }],
  ['Lạ', { variant: 'nope' }],
  ['x', { class: 'a b a  c-d' }],
  ['x', { class: ['a', 'b c', '9bad', 'ok_1', 'a'] }],
  ['x', { class: 'bad"token <b> good' }],
  ['x', { id: 'badge-1' }],
  ['x', { id: '' }],
  ['x', { id: 7 }],
  ['<b>&</b>', { variant: 'info' }],
  ['0', {}],
  ['', {}],
  ['Đã duyệt', { variant: 'success', icon: 'check' }],
  ['Alias', { icon: 'x', stamp: true, class: 'extra', id: 'i1' }],
  ['Lạ', { icon: 'no-such-icon-xyz' }],
  ['Rỗng', { icon: '' }],
];

let jsMod;
let php;
before(async () => {
  if (!HAS_PHP) return;
  const rt = await import('../../src/icons/icon-runtime.js');
  rt.installCoreIcons((await import('../../src/icons/registry.js')).default);
  jsMod = await import('../../src/display/badge.js');
  php = runPhp(MATRIX.map(([text, o]) => ({ fn: 'td_badge', args: [text, o] }))).map((r) => { if (r.error) throw new Error(r.message); return r.out; });
});

for (const [i, [text, o]] of MATRIX.entries()) {
  test(`tdBadge === td_badge: ${JSON.stringify(text)} ${JSON.stringify(o)}`, { skip }, () => {
    assert.equal(jsMod.tdBadge(text, o).outerHTML, normPhp(php[i]));
  });
}

test('tdBadge: no innerHTML — hostile text stays text; non-object opts and non-string text are safe', { skip }, () => {
  const el = jsMod.tdBadge('<img src=x onerror=alert(1)>');
  assert.equal(el.children.length, 1);
  assert.equal(el.children[0].constructor.name, 'Text');
  assert.equal(jsMod.tdBadge(null, null).outerHTML, '<span class="td-badge td-badge--neutral"></span>');
  assert.equal(jsMod.tdBadge(5, 'x').outerHTML, '<span class="td-badge td-badge--neutral">5</span>');
});

test('tdBadge: the icon case really draws an svg (parity is not vacuous); ./badge export + root barrel', { skip }, async () => {
  assert.match(jsMod.tdBadge('x', { icon: 'check' }).outerHTML, /<span aria-hidden="true" class="td-badge__icon"><svg [^>]*data-icon="check"[^>]*><path /);
  const { readFile } = await import('node:fs/promises');
  const pkg = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.exports['./badge'], './src/display/badge.js');
  assert.match(await readFile(new URL('../../index.js', import.meta.url), 'utf8'), /export \{ tdBadge \} from '\.\/src\/display\/badge\.js';/);
});
