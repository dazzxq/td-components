import { expect } from '@esm-bundle/chai';

// v0.135.0 leak audit (docs/internal/plans/v0.135.0-leaks-base.md) — base + utils + theme + embed + icons. Every case
// mounts a component, opens its popup when it has one, removes it WHILE OPEN, and checks that the long-lived targets
// (window, document, <body>, visualViewport) hold exactly the listeners they held before, that no observer still
// watches a connected node, and that no portaled node is left in <body>; then the same after 3 moves (disconnect +
// connect) and a final removal. The utils (floating, layers, inert-lock, external-overlay, portal, value-title,
// sortable-controller, media-selection-group, press) are exercised through the components that use them.
// Strings only in assertions (a failing chai assertion carrying DOM nodes hangs the runner).

/* ---------- instrumentation (installed BEFORE the kit modules load) ---------- */

const origAdd = EventTarget.prototype.addEventListener;
const origRemove = EventTarget.prototype.removeEventListener;
const isTracked = (t) => t === window || t === document || t === document.body || (!!window.visualViewport && t === window.visualViewport);
const nameOf = (t) => (t === window ? 'window' : t === document ? 'document' : t === document.body ? 'body' : 'visualViewport');
/** @type {Map<EventTarget, Map<string, Array<{ cb: unknown, capture: boolean, once: boolean }>>>} */
const reg = new Map();
const swept = new Set();
const captureOf = (o) => (typeof o === 'boolean' ? o : !!(o && o.capture));

function drop(target, type, cb, capture) {
  const list = reg.get(target)?.get(type);
  if (!list) return;
  const i = list.findIndex((e) => e.cb === cb && e.capture === capture);
  if (i >= 0) list.splice(i, 1);
}

EventTarget.prototype.addEventListener = function add(type, cb, opts) {
  origAdd.call(this, type, cb, opts);
  if (!cb || !isTracked(this)) return;
  const signal = opts && typeof opts === 'object' ? opts.signal : null;
  if (signal && signal.aborted) return;
  const capture = captureOf(opts);
  const once = !!(opts && typeof opts === 'object' && opts.once);
  let byType = reg.get(this);
  if (!byType) reg.set(this, (byType = new Map()));
  let list = byType.get(type);
  if (!list) byType.set(type, (list = []));
  if (list.some((e) => e.cb === cb && e.capture === capture)) return; // the DOM ignores a duplicate too
  list.push({ cb, capture, once });
  const target = this;
  if (signal) origAdd.call(signal, 'abort', () => drop(target, type, cb, capture), { once: true });
  if (once && !swept.has(`${nameOf(this)}:${type}`)) {
    // a fired `once` listener is gone: forget the once entries of this type when one is dispatched here
    swept.add(`${nameOf(this)}:${type}`);
    origAdd.call(this, type, () => {
      const l = reg.get(target)?.get(type);
      if (l) for (let i = l.length - 1; i >= 0; i--) if (l[i].once) l.splice(i, 1);
    }, true);
  }
};
EventTarget.prototype.removeEventListener = function remove(type, cb, opts) {
  origRemove.call(this, type, cb, opts);
  if (cb && isTracked(this)) drop(this, type, cb, captureOf(opts));
};

/** observers that observe something (until disconnect) */
const observing = new Set();
for (const name of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver']) {
  const Orig = window[name];
  if (typeof Orig !== 'function') continue;
  const Tracked = class extends Orig {
    constructor(...a) { super(...a); this._tdTargets = new Set(); }
    observe(t, o) { super.observe(t, o); this._tdTargets.add(t); observing.add(this); }
    unobserve(t) { super.unobserve(t); this._tdTargets.delete(t); }
    disconnect() { super.disconnect(); this._tdTargets.clear(); observing.delete(this); }
  };
  Object.defineProperty(Tracked, 'name', { value: name });
  window[name] = Tracked;
}

/* ---------- kit ---------- */

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

await Promise.all([
  import('../icons/td-icon-element.js'),
  import('./sample/td-sample.js'),
  import('../form/td-checkbox.js'),
  import('../form/td-input-field.js'),
  import('../form/td-dropdown.js'),
  import('../form/td-color-picker.js'),
  import('../form/td-chip-input.js'),
  import('../form/td-tree-select.js'),
  import('../form/td-icon-picker.js'),
  import('../display/td-sortable.js'),
  import('../display/td-media-grid.js'),
]);

const root = document.createElement('div');
document.body.appendChild(root);

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const settle = async () => { await Promise.resolve(); await raf(); await raf(); await new Promise((r) => setTimeout(r, 0)); };

/** listeners per target:type, live observers per kind (watching a connected node), the <body> children */
function snapshot() {
  const listeners = {};
  for (const [t, byType] of reg) {
    for (const [type, list] of byType) if (list.length) listeners[`${nameOf(t)}:${type}`] = list.length;
  }
  const observers = {};
  for (const o of observing) {
    if ([...o._tdTargets].some((n) => n.isConnected !== false)) observers[o.constructor.name] = (observers[o.constructor.name] || 0) + 1;
  }
  return { listeners, observers, body: [...document.body.children] };
}

/** '' when `now` holds nothing more than `base` (else a readable list of what was left behind) */
function leftOver(base, now) {
  const out = [];
  for (const k of new Set([...Object.keys(base.listeners), ...Object.keys(now.listeners)])) {
    const a = base.listeners[k] || 0;
    const b = now.listeners[k] || 0;
    if (a !== b) out.push(`listener ${k}: ${a} → ${b}`);
  }
  for (const k of new Set([...Object.keys(base.observers), ...Object.keys(now.observers)])) {
    const a = base.observers[k] || 0;
    const b = now.observers[k] || 0;
    if (a !== b) out.push(`observer ${k}: ${a} → ${b}`);
  }
  for (const el of now.body) {
    if (!base.body.includes(el)) out.push(`orphan <body> child <${el.localName} class="${el.className}">`);
  }
  return out.join('; ');
}

const expanded = () => !!document.querySelector('[aria-expanded="true"]');
const items = (prefix, n) => Array.from({ length: n }, (_, i) => `<div data-td-media-item data-id="${prefix}${i + 1}">`
  + `<button type="button" data-td-media-open aria-label="${prefix} ${i + 1}"><img src="/test/fixtures/1.svg" alt="" width="40" height="30"></button></div>`).join('');
const sortItems = (n) => Array.from({ length: n }, (_, i) => `<div data-td-sort-item data-id="s${i}" data-td-sort-label="Mục ${i}">M${i}</div>`).join('');
const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0 }));

/**
 * One case: `html` (one element, the subject), optional `setup(el)` before connect, `open(el)` (its popup / panel /
 * selection: something that registers listeners on long-lived targets) + `isOpen(el)` to prove it did.
 */
const CASES = [
  { name: 'td-icon', html: '<td-icon name="close"></td-icon>' },
  { name: 'td-sample (base listen)', html: '<td-sample label="A"></td-sample>' },
  { name: 'td-checkbox (checkable base)', html: '<td-checkbox label="A"></td-checkbox>' },
  { name: 'td-input-field (form base)', html: '<td-input-field label="A"></td-input-field>' },
  {
    name: 'td-dropdown open (floating, layers, portal, value-title)',
    html: '<td-dropdown label="A"></td-dropdown>',
    setup: (el) => { el.options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]; el.value = 'a'; },
    open: (el) => el.open(),
    isOpen: expanded,
  },
  {
    name: 'td-color-picker open',
    html: '<td-color-picker label="Màu"></td-color-picker>',
    open: (el) => el.open(),
    isOpen: expanded,
  },
  {
    name: 'td-chip-input open',
    html: '<td-chip-input label="Thẻ"></td-chip-input>',
    setup: (el) => { el.options = [{ value: 'php', label: 'PHP' }, { value: 'js', label: 'JS' }]; },
    open: (el) => el.open(),
    isOpen: expanded,
  },
  {
    name: 'td-tree-select open',
    html: '<td-tree-select label="Cây"></td-tree-select>',
    setup: (el) => { el.data = [{ value: 'p', label: 'Cha', children: [{ value: 'a', label: 'Con A' }] }]; },
    open: (el) => el.open(),
    isOpen: expanded,
  },
  {
    name: 'td-icon-picker open',
    html: '<td-icon-picker label="Icon"></td-icon-picker>',
    setup: (el) => { el.icons = ['home', 'user', 'settings']; },
    open: (el) => el.open(),
    isOpen: expanded,
  },
  { name: 'td-sortable (sortable-controller)', html: `<td-sortable label="Danh sách">${sortItems(3)}</td-sortable>` },
  {
    name: 'td-media-grid selected, own Escape listener',
    html: `<td-media-grid label="g">${items('g', 3)}</td-media-grid>`,
    open: (el) => click(el.querySelector('[data-id="g1"] .td-media-grid__tick')),
    isOpen: (el) => el.selectedIds.length === 1,
  },
  {
    name: 'td-media-grid selected in a selection-group (media-selection-group)',
    html: `<td-media-grid label="h" selection-group="leaks">${items('h', 3)}</td-media-grid>`,
    open: (el) => click(el.querySelector('[data-id="h1"] .td-media-grid__tick')),
    isOpen: (el) => el.selectedIds.length === 1,
  },
];

function mount(c) {
  const t = document.createElement('template');
  t.innerHTML = c.html;
  const el = /** @type {HTMLElement} */ (t.content.firstElementChild);
  c.setup?.(el);
  root.appendChild(el);
  return el;
}

async function openIt(c, el) {
  if (!c.open) return;
  await settle();
  c.open(el);
  await settle();
  expect(c.isOpen(el), `${c.name}: opened`).to.equal(true);
  c.whileOpen = snapshot(); // what the open state holds (kept for debugging a failure)
}

afterEach(async () => {
  root.replaceChildren();
  await settle();
});

describe('v0.135.0 leaks — the instrumentation itself', () => {
  it('sees a listener / observer / <body> child left behind, and forgets aborted and fired-once listeners', async () => {
    const base = snapshot();
    const fn = () => {};
    const ctrl = new AbortController();
    document.addEventListener('keydown', fn, true);
    window.addEventListener('resize', () => {}, { signal: ctrl.signal });
    window.addEventListener('td-leak-probe', () => {}, { once: true });
    const mo = new MutationObserver(() => {});
    mo.observe(document.body, { childList: true });
    const orphan = document.createElement('div');
    orphan.className = 'probe';
    document.body.appendChild(orphan);
    const seen = leftOver(base, snapshot());
    expect(seen.includes('listener document:keydown: 0 → 1') || seen.includes('listener document:keydown'), seen).to.equal(true);
    expect(seen.includes('listener window:resize'), seen).to.equal(true);
    expect(seen.includes('listener window:td-leak-probe'), seen).to.equal(true);
    expect(seen.includes('observer MutationObserver'), seen).to.equal(true);
    expect(seen.includes('orphan <body> child <div class="probe">'), seen).to.equal(true);
    document.removeEventListener('keydown', fn, true);
    ctrl.abort();
    window.dispatchEvent(new Event('td-leak-probe'));
    mo.disconnect();
    orphan.remove();
    expect(leftOver(base, snapshot())).to.equal('');
  });
});

describe('v0.135.0 leaks — removal while open / repeated moves bring every long-lived target back to its baseline', () => {
  for (const c of CASES) {
    it(`${c.name}: removed while open`, async () => {
      // warm-up: shared one-time module listeners (press states, the per-window click tracker…) are part of the baseline
      const warm = mount(c);
      await openIt(c, warm);
      warm.remove();
      await settle();
      const base = snapshot();

      const el = mount(c);
      await openIt(c, el);
      // the open state really holds long-lived listeners / observers / a portal (else this case proves nothing)
      if (c.open) expect(leftOver(base, c.whileOpen), `${c.name}: open state`).to.not.equal('');
      el.remove();
      await settle();
      expect(leftOver(base, snapshot()), c.name).to.equal('');
    });

    it(`${c.name}: 3 moves (disconnect + connect) then removed`, async () => {
      const warm = mount(c);
      await openIt(c, warm);
      warm.remove();
      await settle();
      const base = snapshot();

      const el = mount(c);
      await openIt(c, el);
      for (let i = 0; i < 3; i++) {
        el.remove();
        await settle();
        root.appendChild(el);
        await settle();
      }
      el.remove();
      await settle();
      expect(leftOver(base, snapshot()), c.name).to.equal('');
    });
  }
});

describe('v0.135.0 leaks — TdBaseElement bookkeeping does not grow while connected', () => {
  for (const [tag, attr] of [['td-sample', 'label'], ['td-checkbox', 'label']]) {
    it(`<${tag}>: 40 re-renders keep _cleanups at its size (discarded nodes are not retained)`, async () => {
      const el = mount({ html: `<${tag} ${attr}="v0"></${tag}>` });
      await settle();
      const size = el._cleanups.length;
      for (let i = 1; i <= 40; i++) el.setAttribute(attr, `v${i}`);
      await settle();
      expect(el._cleanups.length).to.equal(size);
      // the CURRENT nodes stay wired: td-sample's button still increments
      if (tag === 'td-sample') {
        click(el.querySelector('button'));
        expect(el.getAttribute('count')).to.equal('1');
      }
    });
  }

  it('this.setTimeout(): a timer that ran drops its cleanup entry; a pending one is still cleared on disconnect', async () => {
    const el = mount({ html: '<td-sample label="t"></td-sample>' });
    await settle();
    const size = el._cleanups.length;
    let ran = 0;
    for (let i = 0; i < 20; i++) el.setTimeout(() => { ran++; }, 0);
    expect(el._cleanups.length).to.equal(size + 20);
    await new Promise((r) => setTimeout(r, 20));
    expect(ran).to.equal(20);
    expect(el._cleanups.length).to.equal(size);
    let late = 0;
    el.setTimeout(() => { late++; }, 30);
    el.remove();
    await new Promise((r) => setTimeout(r, 60));
    expect(late).to.equal(0);
  });
});
