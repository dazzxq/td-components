
import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';

// ---- instrumentation (installed before any component module is imported) ----
const ET = EventTarget.prototype;
const origAdd = ET.addEventListener;
const origRemove = ET.removeEventListener;
/** @type {Map<EventTarget, Map<string, Set<Function|object>>>} */
const live = new Map();
// + the connected hosts themselves (td-*): a host listener added per re-render stacks handlers (each holding the old DOM)
const isHost = (t) => t instanceof HTMLElement && t.localName.startsWith('td-');
const watched = (t) => t === window || t === document || t === document.body || t === document.fonts
  || (typeof MediaQueryList !== 'undefined' && t instanceof MediaQueryList) || isHost(t);
const keyOf = (type, opts) => type + '|' + (typeof opts === 'boolean' ? opts : !!(opts && opts.capture));
const drop = (t, k, fn) => { const m = live.get(t); m?.get(k)?.delete(fn); };
ET.addEventListener = function (type, fn, opts) {
  if (fn && watched(this)) {
    const k = keyOf(type, opts);
    const signal = opts && typeof opts === 'object' ? opts.signal : null;
    if (!signal?.aborted) {
      let m = live.get(this); if (!m) live.set(this, m = new Map());
      let s = m.get(k); if (!s) m.set(k, s = new Set());
      s.add(fn);
      const t = this;
      if (signal) signal.addEventListener('abort', () => drop(t, k, fn), { once: true });
      if (opts && typeof opts === 'object' && opts.once) origAdd.call(this, type, () => drop(t, k, fn), { once: true, capture: !!opts.capture });
    }
  }
  return origAdd.call(this, type, fn, opts);
};
ET.removeEventListener = function (type, fn, opts) {
  if (fn && watched(this)) drop(this, keyOf(type, opts), fn);
  return origRemove.call(this, type, fn, opts);
};
const snapshot = () => {
  const out = {};
  for (const [t, m] of live) {
    if (isHost(t) && !t.isConnected) continue; // a removed host keeps its own listeners — they hold nothing global
    const name = t === window ? 'window' : t === document ? 'document' : t === document.body ? 'body' : t === document.fonts ? 'fonts' : isHost(t) ? 'host:' + t.localName : 'mql:' + t.media;
    for (const [k, s] of m) if (s.size) out[name + ':' + k] = (out[name + ':' + k] || 0) + s.size;
  }
  return out;
};
const observers = new Set();
for (const name of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver']) {
  const Orig = window[name];
  if (!Orig) continue;
  const Wrapped = class extends Orig {
    constructor(cb, o) { super(cb, o); this.__targets = new Set(); this.__kind = name; }
    observe(t, o) { this.__targets.add(t); observers.add(this); return super.observe(t, o); }
    unobserve(t) { this.__targets.delete(t); if (!this.__targets.size) observers.delete(this); return super.unobserve(t); }
    disconnect() { this.__targets.clear(); observers.delete(this); return super.disconnect(); }
  };
  window[name] = Wrapped;
}
const observerCount = () => { const o = {}; for (const x of observers) o[x.__kind] = (o[x.__kind] || 0) + 1; return o; };
const intervals = new Set();
const oSI = window.setInterval, oCI = window.clearInterval;
window.setInterval = function (...a) { const id = oSI.apply(window, a); intervals.add(id); return id; };
window.clearInterval = function (id) { intervals.delete(id); return oCI.call(window, id); };
// pending one-shot timers + animation frames (fired or cleared → gone); the helpers below use the originals
const timeouts = new Set();
const oST = window.setTimeout, oCT = window.clearTimeout;
window.setTimeout = function (fn, ms, ...a) {
  if (typeof fn !== 'function') return oST.call(window, fn, ms, ...a);
  const id = oST.call(window, function (...b) { timeouts.delete(id); return fn.apply(this, b); }, ms, ...a);
  // the test runner's own command timeouts (setViewport → web socket, 20 s) are not the page's
  if (!/__web-dev-server/.test(new Error().stack || '')) timeouts.add(id);
  return id;
};
window.clearTimeout = function (id) { timeouts.delete(id); return oCT.call(window, id); };
const frameIds = new Set();
const oRAF = window.requestAnimationFrame, oCAF = window.cancelAnimationFrame;
window.requestAnimationFrame = function (fn) {
  const id = oRAF.call(window, (t) => { frameIds.delete(id); fn(t); });
  frameIds.add(id);
  return id;
};
window.cancelAnimationFrame = function (id) { frameIds.delete(id); return oCAF.call(window, id); };
const state = () => ({ listeners: snapshot(), observers: observerCount(), intervals: intervals.size,
  timeouts: timeouts.size, frames: frameIds.size,
  body: [...document.body.children].filter((n) => n !== host && n.localName !== 'script').map((n) => n.localName + '.' + n.className) });

const host = document.createElement('div');
host.id = 'leak-host';
document.body.appendChild(host);
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const MODULES = ['td-action-button', 'td-button', 'td-check-matrix', 'td-checkbox', 'td-chip-input', 'td-choice-group',
  'td-color-picker', 'td-cropper', 'td-datetime-picker', 'td-datetime-range', 'td-dropdown', 'td-dropzone', 'td-hint',
  'td-icon-picker', 'td-input-field', 'td-media-field', 'td-media-gallery', 'td-number-input', 'td-otp-input',
  'td-password-meter', 'td-repeater', 'td-rich-text', 'td-scan-input', 'td-slider', 'td-toggle', 'td-tree-select', 'td-tree'];
await Promise.all(MODULES.map((m) => import('./' + m + '.js')));
const { createMockAdapter } = await import('../../test/fixtures/media-adapter.js');

const raf = () => new Promise((r) => oRAF.call(window, () => r()));
const frames = async (n = 3) => { for (let i = 0; i < n; i++) await raf(); };
const until = async (cond, n = 120) => { for (let i = 0; i < n && !cond(); i++) await raf(); return cond(); };
const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
const OPTS = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];
const TREE = [{ value: 'p', label: 'Parent', children: [{ value: 'c', label: 'Child' }] }];

/**
 * Case table: html = the host markup, setup(el) = JS data, open(el) = opens the popup / panel (returns a predicate
 * that is true while it is open), or null when the component has no popup.
 */
const CASES = [
  { tag: 'td-action-button', html: '<td-action-button action="edit"></td-action-button>' },
  { tag: 'td-button', html: '<td-button>Lưu</td-button>' },
  { tag: 'td-check-matrix', html: '<td-check-matrix name="m" label="M"></td-check-matrix>',
    setup: (el) => { el.setData({ columns: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }], rows: [{ key: 'r', label: 'R' }], value: { a: ['r'] } }); } },
  { tag: 'td-checkbox', html: '<td-checkbox name="c" label="C"></td-checkbox>' },
  { tag: 'td-chip-input', html: '<td-chip-input name="t[]" label="T" allow-create></td-chip-input>',
    setup: (el) => { el.options = ['php', 'js']; },
    open: (el) => { el.open(); return () => !!document.querySelector('body > .td-chip-input__menu:not([hidden])'); } },
  { tag: 'td-choice-group', html: '<td-choice-group name="g" label="G" variant="segmented"></td-choice-group>',
    setup: (el) => { el.options = OPTS; } },
  { tag: 'td-color-picker', html: '<td-color-picker name="c" value="#1d4ed8"></td-color-picker>',
    open: (el) => { el.open(); return () => !!document.querySelector('body > .td-color-panel'); } },
  { tag: 'td-cropper', html: '<td-cropper src="/test/fixtures/crop-16x9.svg" alt="x"></td-cropper>' },
  { tag: 'td-datetime-picker', html: '<td-datetime-picker name="d" label="D"></td-datetime-picker>',
    open: (el) => { el._open(); return () => !!el._pop?.isConnected; } },
  { tag: 'td-datetime-range', html: '<td-datetime-range name="r" label="R"></td-datetime-range>',
    open: (el) => { el._open(); return () => !!el._isOpen || !!el._pop?.isConnected; } },
  // editable: the typed input binds a matchMedia(coarse) listener (review round 1: guarded on a detached render)
  { tag: 'td-datetime-picker', name: 'td-datetime-picker[editable]', html: '<td-datetime-picker name="de" label="DE" editable></td-datetime-picker>' },
  { tag: 'td-datetime-range', name: 'td-datetime-range[editable]', html: '<td-datetime-range name="re" label="RE" editable></td-datetime-range>' },
  { tag: 'td-dropdown', html: '<td-dropdown name="d" label="D" searchable></td-dropdown>',
    setup: (el) => { el.options = OPTS; },
    open: (el) => { el.open(); return () => !!el._isOpen; } },
  { tag: 'td-dropzone', html: '<td-dropzone name="f[]" label="F" multiple></td-dropzone>' },
  { tag: 'td-hint', html: '<td-hint text="Gợi ý"></td-hint>' },
  { tag: 'td-icon-picker', html: '<td-icon-picker name="i" label="I"></td-icon-picker>',
    open: (el) => { el.open(); return () => !!el._panel?.isConnected; } },
  { tag: 'td-input-field', html: '<td-input-field name="p" type="password" label="P" reveal></td-input-field>' },
  { tag: 'td-media-field', html: '<td-media-field name="m" label="M"></td-media-field>' },
  { tag: 'td-media-gallery', html: '<td-media-gallery name="g" label="G"></td-media-gallery>' },
  { tag: 'td-number-input', html: '<td-number-input name="n" label="N" stepper></td-number-input>' },
  { tag: 'td-otp-input', html: '<td-otp-input name="o" length="4"></td-otp-input>' },
  { tag: 'td-password-meter', html: '<input id="pw-src" type="password"><td-password-meter for="pw-src"></td-password-meter>' },
  { tag: 'td-repeater', html: '<td-repeater label="R" sortable><template><div data-td-row><input name="x[]"></div></template><div data-td-row><input name="x[]"></div></td-repeater>' },
  { tag: 'td-rich-text', html: '<td-rich-text name="b" label="B"></td-rich-text>' },
  { tag: 'td-scan-input', html: '<td-scan-input name="s" label="S" multiple></td-scan-input>' },
  { tag: 'td-slider', html: '<td-slider name="s" label="S" min="0" max="10" value="3"></td-slider>' },
  { tag: 'td-toggle', html: '<td-toggle name="t" label="T"></td-toggle>' },
  { tag: 'td-tree-select', html: '<td-tree-select name="t" label="T"></td-tree-select>',
    setup: (el) => { el.data = TREE; },
    open: (el) => { el.open(); return () => !!el._isOpen; } },
  { tag: 'td-tree', html: '<td-tree name="t" label="T" selection="multiple" searchable></td-tree>',
    setup: (el) => { el.data = TREE; } },
];

const mount = (c) => {
  const wrap = document.createElement('div');
  wrap.innerHTML = c.html;
  host.appendChild(wrap);
  const el = wrap.querySelector(c.tag);
  c.setup?.(el);
  return { wrap, el };
};

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** close animations (TdModal, popovers) remove their node a little later: wait until the page is back, then a few frames */
const settle = async (before) => { await until(() => same(state(), before), 90); await frames(2); };

describe('form leaks (v0.135.0): listeners / observers / portals back to baseline', () => {
  for (const c of CASES) {
    it((c.name || c.tag) + ': mount → open → remove while open', async () => {
      await frames(2);
      const before = state();
      const { wrap, el } = mount(c);
      await frames(2);
      if (c.open) { const isOpen = c.open(el); expect(await until(isOpen), 'opened').to.equal(true); await frames(2); }
      wrap.remove();
      await settle(before);
      expect(state()).to.deep.equal(before);
    });
    it((c.name || c.tag) + ': disconnect + reconnect 3x (opening each time) → remove', async () => {
      await frames(2);
      const before = state();
      const { wrap, el } = mount(c);
      await frames(2);
      for (let i = 0; i < 3; i++) {
        if (c.open) { c.open(el); await frames(2); }
        el.remove();
        await frames(1);
        wrap.appendChild(el);
        await frames(2);
      }
      wrap.remove();
      await settle(before);
      expect(state()).to.deep.equal(before);
    });
    it((c.name || c.tag) + ': re-render while DETACHED (attribute changes after removal) binds nothing global', async () => {
      await frames(2);
      const before = state();
      const { wrap, el } = mount(c);
      await frames(2);
      wrap.remove();
      await settle(before);
      for (let i = 0; i < 3; i++) {
        for (const [k, v] of Object.entries(c.rerender || { label: 'L' })) el.setAttribute(k, v + 'd' + i);
        el.toggleAttribute('disabled', i % 2 === 0);
        await frames(1);
      }
      el.removeAttribute('disabled');
      await settle(before);
      expect(state()).to.deep.equal(before);
    });
    it((c.name || c.tag) + ': re-render while connected (attribute changes) does not stack global listeners / observers', async () => {
      await frames(2);
      const { wrap, el } = mount(c);
      await frames(2);
      const after = state();
      for (let i = 0; i < 4; i++) {
        for (const [k, v] of Object.entries(c.rerender || { label: 'L' })) el.setAttribute(k, v + i);
        el.toggleAttribute('disabled', i % 2 === 0);
        await frames(1);
      }
      el.removeAttribute('disabled');
      await frames(2);
      expect(state()).to.deep.equal(after);
      wrap.remove();
      await frames(2);
    });
  }

  // the paths a plain open does not reach: another popup mode, work in flight, a drag, a dialog of a dialog
  const pending = () => { const box = { signal: null }; box.fn = (q, { signal }) => { box.signal = signal; return new Promise(() => {}); }; return box; };
  const typeInto = (input, text) => { input.value = text; input.dispatchEvent(new InputEvent('input', { bubbles: true, data: text })); };
  const press = (el, type) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 7,
    pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: 20, clientY: 20 }));
  const SCENARIOS = [
    { name: 'td-datetime-picker: bottom sheet (narrow viewport) removed while open',
      html: '<td-datetime-picker name="d" label="D"></td-datetime-picker>', viewport: { width: 400, height: 800 },
      act: async (el) => { el._open(); expect(await until(() => !!el._modalId), 'sheet').to.equal(true); } },
    { name: 'td-dropdown: search request in flight at removal is aborted',
      html: '<td-dropdown name="d" label="D" searchable></td-dropdown>',
      act: async (el) => {
        const p = pending();
        el.search = p.fn;
        el.open();
        await until(() => !!el._search?.());
        typeInto(el._search(), 'ab');
        expect(await until(() => !!p.signal, 200), 'search started').to.equal(true);
        return () => expect(p.signal.aborted, 'aborted').to.equal(true);
      } },
    { name: 'td-chip-input: search request in flight at removal is aborted',
      html: '<td-chip-input name="t[]" label="T"></td-chip-input>',
      act: async (el) => {
        const p = pending();
        el.search = p.fn;
        const input = el.querySelector('input');
        input.focus();
        typeInto(input, 'ab');
        expect(await until(() => !!p.signal, 200), 'search started').to.equal(true);
        return () => expect(p.signal.aborted, 'aborted').to.equal(true);
      } },
    { name: 'td-rich-text: link dialog open at removal',
      html: '<td-rich-text name="b" label="B" value="<p>xin chao</p>"></td-rich-text>',
      act: async (el) => {
        await until(() => !!el._view);
        el._view.focus();
        el._openLink();
        expect(await until(() => el._linkDialog === 'open'), 'dialog').to.equal(true);
      } },
    { name: 'td-cropper: removed in the middle of a drag',
      html: '<td-cropper mode="pan" aspect-ratio="1/1" src="/test/fixtures/crop-16x9.svg" alt="x"></td-cropper>',
      act: async (el) => {
        expect(await until(() => el.getAttribute('data-state') === 'ready'), 'ready').to.equal(true);
        await frames(2);
        const stage = el.querySelector('.td-cropper__stage');
        const r = stage.getBoundingClientRect();
        stage.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse',
          isPrimary: true, button: 0, buttons: 1, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
        expect(!!el._onEsc, 'drag started').to.equal(true);
      } },
    { name: 'td-slider: removed in the middle of a drag',
      html: '<td-slider name="s" label="S" min="0" max="10" value="3"></td-slider>',
      act: async (el) => { press(el.querySelector('input'), 'pointerdown'); expect(el.isDragging).to.equal(true); } },
    { name: 'td-input-field: password shown at removal',
      html: '<form><td-input-field name="p" type="password" label="P" revealable value="x"></td-input-field></form>', tag: 'td-input-field',
      act: async (el) => { el.reveal(); expect(el.revealed, 'revealed').to.equal(true); } },
    { name: 'td-icon-picker: typing in the popup (status timer) at removal',
      html: '<td-icon-picker name="i" label="I"></td-icon-picker>',
      act: async (el) => { el.open(); await until(() => !!el._panel); typeInto(el._panel.querySelector('input'), 'ho'); } },
    ...[['td-media-field', 'td-media-field__open'], ['td-media-gallery', 'td-media-gallery__add']].map(([tag, cls]) => ({
      name: tag + ': media picker open at removal',
      html: '<' + tag + ' name="m" label="M"></' + tag + '>',
      act: async (el) => {
        el.adapter = createMockAdapter();
        await frames(1);
        click(el.querySelector('.' + cls));
        expect(await until(() => !!document.querySelector('body > td-media-picker')), 'picker').to.equal(true);
        await frames(2);
      },
    })),
  ];
  /** mount → act → remove → wait; returns the page state before + the scenario's own check */
  const runScenario = async (sc) => {
    if (sc.viewport) await setViewport(sc.viewport);
    try {
      await frames(2);
      const before = state();
      const tag = sc.tag || /^<([a-z-]+)/.exec(sc.html)[1];
      const { wrap, el } = mount({ tag, html: sc.html });
      await frames(2);
      const check = await sc.act(el);
      await frames(2);
      wrap.remove();
      await settle(before);
      return { before, check };
    } finally {
      if (sc.viewport) await setViewport({ width: 800, height: 600 });
    }
  };

  before(async () => {
    // warm-up: one-time, per-document / per-window set-ups (press states, tooltip singleton, sortable click tracker,
    // the thumb budget of a host, …) happen once and are shared by every instance — they are not leaks; take them out
    // of the baseline
    for (const c of CASES) {
      const { wrap, el } = mount(c);
      await frames(2);
      if (c.open) { c.open(el); await frames(2); }
      wrap.remove();
      await frames(2);
    }
    for (const sc of SCENARIOS) await runScenario(sc);
    await frames(30);
  });

  for (const sc of SCENARIOS) {
    it(sc.name, async () => {
      const { before, check } = await runScenario(sc);
      await settle(before); // the viewport restore (resize) may schedule its own debounced work
      expect(state()).to.deep.equal(before);
      check?.();
    });
  }

  it('the probe sees a leaked window listener and a live observer (gate sanity)', async () => {
    const before = state();
    const fn = () => {};
    window.addEventListener('resize', fn);
    const ro = new ResizeObserver(() => {});
    ro.observe(document.body);
    expect(state()).to.not.deep.equal(before);
    window.removeEventListener('resize', fn);
    ro.disconnect();
    expect(state()).to.deep.equal(before);
    const ctl = new AbortController();
    document.addEventListener('keydown', fn, { signal: ctl.signal });
    expect(state()).to.not.deep.equal(before);
    ctl.abort();
    expect(state()).to.deep.equal(before);
  });
});
