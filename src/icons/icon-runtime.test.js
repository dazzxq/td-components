// v0.148.0 (K1, ADR 0054): the icon runtime without the facade — lazy fallback for core names whose geometry is not
// installed (pending svg completed in place, one loader call, failure = empty + one warning), SSR adoption, the
// reserved core names, listIcons() canonical order, and lazy = eager markup parity. Minimal DOM shim (no jsdom).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import v8 from 'node:v8';
import vm from 'node:vm';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SVG_NS = 'http://www.w3.org/2000/svg';

class El {
  constructor(tag, ns) { this.localName = tag; this.namespaceURI = ns; this._attrs = new Map(); this.children = []; this.textContent = ''; }
  setAttribute(k, v) { this._attrs.set(k, String(v)); }
  getAttribute(k) { return this._attrs.has(k) ? this._attrs.get(k) : null; }
  hasAttribute(k) { return this._attrs.has(k); }
  getAttributeNames() { return [...this._attrs.keys()]; }
  get nodeType() { return 1; }
  get childNodes() { return this.children; }
  removeAttribute(k) { this._attrs.delete(k); }
  get attributes() { return [...this._attrs].map(([name, value]) => ({ name, value })); }
  appendChild(c) { this.children.push(c); return c; }
  replaceChildren(...c) { this.children = c; }
  querySelectorAll(sel) {
    const m = /^\[([a-z-]+)\]$/.exec(sel);
    const out = [];
    const walk = (n) => { for (const c of n.children) { if (c._attrs.has(m[1])) out.push(c); walk(c); } };
    walk(this);
    return out;
  }
  get outerHTML() {
    const a = [...this._attrs].map(([k, v]) => ` ${k}="${v}"`).join('');
    return `<${this.localName}${a}>${this.textContent}${this.children.map((c) => c.outerHTML).join('')}</${this.localName}>`;
  }
}
globalThis.document = { createElementNS: (ns, tag) => new El(tag, ns), createElement: (tag) => new El(tag, null) };

const settle = async (state) => { for (let i = 0; i < 200 && ['idle', 'loading'].includes(state().status); i += 1) await new Promise((r) => setTimeout(r, 5)); };
const html = (svg) => svg.outerHTML;

const rt = await import('./icon-runtime.js');
let loads = 0;
rt._setIconLoader(() => { loads += 1; return import('./registry.js'); });

test('whenCoreIconsLoaded(): starts the single load and settles true once it landed (separate instance)', async () => {
  const w = await import('./icon-runtime.js?when');
  let calls = 0;
  w._setIconLoader(() => { calls += 1; return import('./registry.js'); });
  const [a, b] = await Promise.all([w.whenCoreIconsLoaded(), w.whenCoreIconsLoaded()]);
  assert.equal(a, true);
  assert.equal(b, true);
  assert.equal(calls, 1);
  assert.equal(w._iconLazyState().status, 'loaded');
  assert.equal(await w.whenCoreIconsLoaded(), true);
  assert.equal(calls, 1);
});

test('core name not installed: hasIcon / resolve true, pending svg, one loader call, completed in place', async () => {
  assert.deepEqual(rt.listIcons(), []);
  assert.equal(rt.hasIcon('close'), true);
  assert.equal(rt.hasIcon('x'), true);
  assert.equal(rt.resolveIconName('x'), 'close');
  assert.equal(rt.hasIcon('no-such-icon'), false);
  // reserved before its geometry arrives (like 0.146.0); aliases are not reserved
  assert.throws(() => rt.registerIcons({ ban: { nodes: [['path', { d: 'M1 1' }]] } }), /"ban" already exists/);

  const close = rt.tdIcon('close');
  assert.equal(close.getAttribute('data-icon'), 'close');
  assert.equal(close.getAttribute('class'), 'td-icon td-icon--m');
  assert.equal(close.getAttribute('aria-hidden'), 'true');
  assert.equal(close.getAttribute('viewBox'), null);
  assert.equal(close.children.length, 0);
  const alias = rt.tdIcon('x', { size: 20 });
  assert.equal(alias.getAttribute('data-icon'), 'close');
  const filled = rt.tdIcon('eye', { variant: 'filled', label: 'Xem' });
  assert.equal(filled.getAttribute('data-icon'), 'eye-filled');
  assert.equal(rt.tdIcon('close', { variant: 'filled' }).getAttribute('data-icon'), 'close'); // no close-filled
  const many = [];
  for (let i = 0; i < 50; i += 1) many.push(rt.tdIcon('trash', { class: 'a b' }));
  assert.equal(rt._iconLazyState().pending, 54);
  assert.deepEqual(rt._iconLazyState().requested.sort(), ['close', 'eye-filled', 'trash']);

  await settle(rt._iconLazyState);
  assert.equal(loads, 1);
  assert.deepEqual(rt._iconLazyState(), { requested: rt._iconLazyState().requested, pending: 0, status: 'loaded' });
  assert.equal(close.getAttribute('viewBox'), '0 0 24 24');
  assert.ok(close.children.length > 0);
  // lazy = eager: same markup, attribute order included
  assert.equal(html(close), html(rt.tdIcon('close')));
  assert.equal(html(alias), html(rt.tdIcon('x', { size: 20 })));
  assert.equal(html(filled), html(rt.tdIcon('eye', { variant: 'filled', label: 'Xem' })));
  assert.equal(html(many[49]), html(rt.tdIcon('trash', { class: 'a b' })));
  assert.equal(loads, 1);
  rt.installCoreIcons({}); // idempotent / no throw
  const CORE = (await import('./registry.js')).default;
  rt.installCoreIcons(CORE);
  rt.installCoreIcons({ close: CORE.close });
  assert.throws(() => rt.installCoreIcons({ 'site-x': CORE.close }), /not a core icon/);
});

test('a failed load: one warning, pending forgotten, no retry, later renders empty without warning', async () => {
  const f = await import('./icon-runtime.js?fail');
  let calls = 0;
  f._setIconLoader(() => { calls += 1; return Promise.reject(new Error('offline')); });
  const warns = [];
  const orig = console.warn;
  console.warn = (...a) => warns.push(a.join(' '));
  try {
    const a = f.tdIcon('close');
    f.tdIcon('trash');
    assert.equal(f._iconLazyState().pending, 2);
    await settle(f._iconLazyState);
    assert.equal(f._iconLazyState().status, 'failed');
    assert.equal(f._iconLazyState().pending, 0);
    assert.equal(a.children.length, 0);
    const b = f.tdIcon('close');
    assert.equal(b.getAttribute('data-icon'), 'close');
    assert.equal(b.children.length, 0);
    assert.equal(f._iconLazyState().pending, 0);
    assert.equal(calls, 1);
    assert.equal(warns.length, 1);
    assert.match(warns[0], /failed to load/);
    assert.equal(f.tdIcon('nope'), null); // unknown names: unchanged (warn + null)
    assert.equal(warns.length, 2);
    // the strict SSR gates wait on this: false after a failed load, no second loader call
    assert.equal(await f.whenCoreIconsLoaded(), false);
    assert.equal(calls, 1);
  } finally {
    console.warn = orig;
  }
});

test('fillIconSlots: keeps a matching SSR svg (no load), replaces one that does not match', () => {
  return import('./icon-runtime.js?ssr').then((s) => {
    let calls = 0;
    s._setIconLoader(() => { calls += 1; return new Promise(() => {}); }); // never lands: only the call count matters
    // the server markup of td_icon(): root attributes of the contract + allowlisted shapes
    const ssrSvg = (icon, cls, { attrs = {}, kids = [['path', { d: 'M18 6 6 18' }]] } = {}) => {
      const e = new El('svg', SVG_NS);
      for (const [k, v] of Object.entries({ class: cls, 'data-icon': icon, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', ...attrs })) {
        if (v !== null) e.setAttribute(k, v);
      }
      for (const [tag, a, ns = SVG_NS] of kids) { const k = new El(tag, ns); for (const [n, v] of Object.entries(a)) k.setAttribute(n, v); e.appendChild(k); }
      return e;
    };
    const root = new El('div', null);
    const keep = new El('span', null);
    keep.setAttribute('data-td-icon', 'x'); // alias: the SSR markup carries the resolved name
    const kept = ssrSvg('close', 'td-icon td-icon--m');
    keep.appendChild(kept);
    const keepFilled = new El('span', null);
    keepFilled.setAttribute('data-td-icon', 'eye');
    keepFilled.setAttribute('data-td-icon-variant', 'filled');
    keepFilled.setAttribute('data-td-icon-size', 's');
    const keptFilled = ssrSvg('eye-filled', 'td-icon td-icon--s');
    keepFilled.appendChild(keptFilled);
    root.appendChild(keep);
    root.appendChild(keepFilled);
    s.fillIconSlots(root);
    assert.equal(keep.children[0], kept);
    assert.equal(keepFilled.children[0], keptFilled);
    assert.equal(calls, 0);
    assert.equal(s._iconLazyState().pending, 0);
    // class differs (size) → replaced by a pending svg, which loads
    const other = new El('span', null);
    other.setAttribute('data-td-icon', 'close');
    other.setAttribute('data-td-icon-size', 'l');
    const wrong = ssrSvg('close', 'td-icon td-icon--m');
    other.appendChild(wrong);
    const root2 = new El('div', null);
    root2.appendChild(other);
    s.fillIconSlots(root2);
    assert.notEqual(other.children[0], wrong);
    assert.equal(other.children[0].getAttribute('class'), 'td-icon td-icon--l');
    assert.equal(s._iconLazyState().pending, 1);
    // security review: only the whole icon markup contract is kept — anything else in the tree is replaced
    const bad = {
      'root onload': { attrs: { onload: 'alert(1)' } },
      'root style': { attrs: { style: 'color:red' } },
      'no viewBox': { attrs: { viewBox: null } },
      'bad paint': { attrs: { fill: 'url(#x)' } },
      foreignObject: { kids: [['foreignObject', {}]] },
      use: { kids: [['use', { href: '#x' }]] },
      'a href': { kids: [['a', { href: 'javascript:alert(1)' }]] },
      'shape onclick': { kids: [['path', { d: 'M1 1', onclick: 'x()' }]] },
      'shape style': { kids: [['circle', { cx: '1', cy: '1', r: '1', style: 'fill:red' }]] },
      'html child': { kids: [['img', { src: 'x' }, 'http://www.w3.org/1999/xhtml']] },
      'no shapes': { kids: [] },
      'too many shapes': { kids: Array.from({ length: 65 }, () => ['path', { d: 'M1 1' }]) },
    };
    for (const [why, o] of Object.entries(bad)) {
      const slot = new El('span', null);
      slot.setAttribute('data-td-icon', 'close');
      const svg = ssrSvg('close', 'td-icon td-icon--m', o);
      slot.appendChild(svg);
      const r = new El('div', null);
      r.appendChild(slot);
      s.fillIconSlots(r);
      assert.notEqual(slot.children[0], svg, why);
      assert.equal(slot.children[0].children.length, 0, `${why}: replaced by a pending svg`);
    }
    // a nested child inside an allowlisted shape
    const nest = ssrSvg('close', 'td-icon td-icon--m');
    nest.children[0].appendChild(new El('animate', SVG_NS));
    const ns = new El('span', null);
    ns.setAttribute('data-td-icon', 'close');
    ns.appendChild(nest);
    const r3 = new El('div', null);
    r3.appendChild(ns);
    s.fillIconSlots(r3);
    assert.notEqual(ns.children[0], nest);
    return new Promise((r) => setTimeout(r, 5)).then(() => assert.equal(calls, 1)); // the loader starts a microtask later
  });
});

test('pending svgs are held weakly: a stalled load keeps no discarded svg alive (pruned as the set grows)', async () => {
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc');
  const p = await import('./icon-runtime.js?weak');
  p._setIconLoader(() => new Promise(() => {})); // never settles
  for (let i = 0; i < 5000; i += 1) p.tdIcon('close'); // discarded at once
  await new Promise((r) => setTimeout(r, 0));
  gc();
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(p._iconLazyState().pending < 50, `${p._iconLazyState().pending} discarded pending svgs still alive`);
  const keep = p.tdIcon('trash');
  assert.equal(p._iconLazyState().pending >= 1, true);
  void keep;
});

test('listIcons(): canonical order whatever the import / install order (child processes)', () => {
  const run = (code) => {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: HERE, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  };
  const SITE = "{ viewBox: '0 0 24 24', nodes: [['path', { d: 'M1 1' }]] }";
  const core = run("import C from './registry.js'; console.log(JSON.stringify(Object.keys(C)));");
  assert.equal(core.length, 241);
  // facade directly, site icon after
  assert.deepEqual(run(`import { listIcons, registerIcons } from './td-icon.js'; registerIcons({ 'site-a': ${SITE} });
    console.log(JSON.stringify(listIcons()));`), [...core, 'site-a']);
  // a component's subset first (reverse order), a site icon, then the facade, then another site icon
  assert.deepEqual(run(`import C from './registry.js'; import { installCoreIcons, registerIcons, listIcons } from './icon-runtime.js';
    installCoreIcons({ trash: C.trash, close: C.close }); registerIcons({ 'site-a': ${SITE} });
    console.log(JSON.stringify(listIcons()));`), ['close', 'trash', 'site-a']);
  assert.deepEqual(run(`import C from './registry.js'; import { installCoreIcons, registerIcons } from './icon-runtime.js';
    installCoreIcons({ trash: C.trash, close: C.close }); registerIcons({ 'site-a': ${SITE} });
    const { listIcons } = await import('./td-icon.js'); (await import('./td-icon.js')).registerIcons({ 'site-b': ${SITE} });
    console.log(JSON.stringify(listIcons()));`), [...core, 'site-a', 'site-b']);
  // the barrel (.) needs a browser (HTMLElement): td-v148-icons-lazy.browser-test.js
});
