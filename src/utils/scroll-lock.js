/**
 * Shared, ref-counted page scroll lock for overlays (modal stack, lightbox, …).
 *
 * - Locks on `<html>` (the viewport scroller), NOT `<body>`: `overflow:hidden` on body
 *   while html is `visible` propagates to the viewport anyway, but setting it on body
 *   when html is not `visible` turns body into a scroll container and breaks
 *   `position: sticky` descendants.
 * - Keeps the page from jumping sideways (v0.22.1; v0.150.0 default changed, owner 2026-12-12): with a classic scrollbar
 *   (Windows, macOS "always show"), `overflow:hidden` removes it and the page would widen by its width. Three paths, chosen
 *   once at the first lease, only when the page had a strip (`innerWidth - clientWidth > 0`, v0.99.0: or a host
 *   `scrollbar-gutter: stable` strip that fixed overlays do not cover, measured with a fixed probe):
 *     · DEFAULT (padding path): the measured width is added to `<html>`'s `padding-inline-end` and exposed as
 *       `--td-scroll-lock-gap` on `<html>`. Overlays are full-bleed (nothing is left uncovered); fixed kit elements that
 *       stay visible across the lock (toasts, td-scroll-top) add the var to their inline-end offset so they do not move.
 *     · HOST GUTTER: `<html>` already computes `scrollbar-gutter: stable` (site CSS) → that gutter is respected, no padding,
 *       no gap var; the strip stays, so the gutter colour below applies.
 *     · OPT-IN GUTTER (≤ 0.149 default): `--td-scroll-lock-strategy: gutter` on `:root` / `<html>` → inline
 *       `scrollbar-gutter: stable` while locked.
 *   Both gutter paths are verified after locking (Chromium ignores `scrollbar-gutter` on a root whose scrollbar is a custom
 *   `::-webkit-scrollbar`; WebKit / old engines may not support it): a gutter that did not hold falls back to padding.
 *   Overlay scrollbars take no space and need nothing.
 * - Remembers the host's previous inline `overflow` / `scrollbar-gutter` / `padding-inline-end` on `<html>`
 *   (value and priority) and restores exactly those when the last lease is released (never blindly writes `''`).
 * - Ref-counted: every overlay takes its own lease; the page unlocks only when all
 *   leases are released. Releasing a lease twice is a no-op.
 * - v0.91.0 gutter colour (v0.150.0: only while a GUTTER is kept, never on the padding path): the reserved strip paints only <html>'s background, and fixed
 *   overlays do not cover it, so a light strip stayed beside a dark scrim. `holdGutterColor(scrimEl)` (one colour
 *   lease per overlay, LIFO) sets an inline `background-color` on <html> = the live scrims (v0.138.2: all, bottom → top) composited over
 *   the canvas colour (html, else body, else white), both normalised to sRGBA through a 1x1 canvas (oklch(),
 *   color(display-p3 …), alpha all work). Only when the width measured before the lock is > 0; the previous inline
 *   value + priority comes back with the last scroll lease. Instant (no transition), CSSOM only.
 * - CSSOM writes only (`el.style.x = …`) — allowed under strict CSP.
 */

let _count = 0;
/** @type {string|null} */
let _prevOverflow = null;
/** @type {Array<{ prop: string, value: string, priority: string }>|null} inline declarations we replaced */
let _prevGutter = null;

const GAP_VAR = '--td-scroll-lock-gap';
/** v0.150.0: `gutter` = keep the scrollbar gutter (the ≤ 0.149 default); anything else = the padding path. */
const STRATEGY_VAR = '--td-scroll-lock-strategy';
/** v0.150.0: true while the lock kept a gutter (host or opt-in) — the only case where the strip is painted. */
let _gutterKept = false;

/** v0.91.0 — gutter colour state (see the header). */
let _gap = 0; // stripWidth() measured before the first lease locked (0 = never paint)
/** @type {{ r: number, g: number, b: number }|null} */
let _canvas = null; // canvas colour recorded at the first lease
/** @type {{ value: string, priority: string }|null} */
let _prevBg = null; // html's inline background-color before the kit touched it
let _painted = false;
/** @type {Array<{ el: Element }>} LIFO colour leases (last = topmost) */
const _colorLeases = [];
/** @type {CanvasRenderingContext2D|null|undefined} undefined = not tried yet */
let _ctx;

/** @returns {CanvasRenderingContext2D|null} */
function colorContext() {
  if (_ctx !== undefined) return _ctx;
  _ctx = null;
  try {
    const c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    _ctx = c.getContext('2d', { willReadFrequently: true }) || null;
  } catch { _ctx = null; }
  return _ctx;
}

/**
 * Any CSS colour → sRGBA (0-255 / alpha 0-1) through a 1x1 canvas; null when it cannot be read.
 * @param {string} css
 * @returns {{ r: number, g: number, b: number, a: number }|null}
 */
function toRgba(css) {
  const ctx = colorContext();
  if (!ctx || !css) return null;
  try {
    // an invalid colour leaves fillStyle untouched: it is invalid only if it "keeps" two different sentinels
    // (a single sentinel would reject a scrim that happens to equal it — impl review r1)
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000000';
    ctx.fillStyle = css;
    if (ctx.fillStyle === '#000000') {
      ctx.fillStyle = '#ffffff';
      ctx.fillStyle = css;
      if (ctx.fillStyle === '#ffffff') return null;
    }
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
  } catch { return null; }
}

/** Opaque colour of what the page paints behind the strip: html, else body, else white. */
function readCanvasColor() {
  const white = { r: 255, g: 255, b: 255 };
  try {
    for (const el of [document.documentElement, document.body]) {
      if (!el) continue;
      const c = toRgba(getComputedStyle(el).backgroundColor);
      if (c && c.a > 0) {
        return { r: Math.round(c.a * c.r + (1 - c.a) * 255), g: Math.round(c.a * c.g + (1 - c.a) * 255), b: Math.round(c.a * c.b + (1 - c.a) * 255) };
      }
    }
  } catch { /* white */ }
  return white;
}

function restoreBg(root) {
  if (!_painted) return;
  _painted = false;
  if (_prevBg && _prevBg.value) root.style.setProperty('background-color', _prevBg.value, _prevBg.priority);
  else root.style.removeProperty('background-color');
}

/**
 * Paint (or unpaint) the strip. v0.138.2: every readable lease composited bottom → top over the canvas (every open
 * overlay's scrim / surface really renders: a scrim over a full-viewport surface sits on that surface, not on the page);
 * ≤ 0.138.1 only the topmost lease over the canvas. One lease = the same colour as before.
 */
function repaintGutter() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (_count <= 0 || !(_gap > 0) || !_canvas || !_gutterKept) return;
  let r = _canvas.r;
  let g = _canvas.g;
  let b = _canvas.b;
  let any = false;
  for (let i = 0; i < _colorLeases.length; i += 1) {
    let c = null;
    try { c = toRgba(getComputedStyle(_colorLeases[i].el).backgroundColor); } catch { /* skip */ }
    if (!c) continue;
    any = true;
    r = c.a * c.r + (1 - c.a) * r;
    g = c.a * c.g + (1 - c.a) * g;
    b = c.a * c.b + (1 - c.a) * b;
  }
  if (!any) { restoreBg(root); return; }
  _painted = true;
  root.style.setProperty('background-color', `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`);
}

/**
 * v0.91.0: one colour lease per overlay. While the page is scroll-locked and a scrollbar strip was reserved, `<html>`
 * is painted with the topmost live scrim over the canvas colour. Take the SCROLL lease first and call this after the
 * overlay's theme scope is applied (the scrim's computed colour is read then and again on every change).
 * @param {Element} scrimEl the element whose computed `background-color` is the overlay's scrim
 * @returns {(() => void) & { retarget(el: Element): void }} release (idempotent); v0.138.2 `retarget(el)` reads another
 *   element for the same lease, keeping its place in the stack (a dialog that is centred or full viewport by media query)
 */
export function holdGutterColor(scrimEl) {
  const noop = Object.assign(() => {}, { retarget() {} });
  if (typeof document === 'undefined' || !scrimEl) return noop;
  const lease = { el: scrimEl };
  _colorLeases.push(lease);
  repaintGutter();
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    const i = _colorLeases.indexOf(lease);
    if (i !== -1) _colorLeases.splice(i, 1);
    repaintGutter();
  };
  return Object.assign(release, {
    /** @param {Element} el */
    retarget(el) {
      if (released || !el || el === lease.el) return;
      lease.el = el;
      repaintGutter();
    },
  });
}

/**
 * v0.99.0: width of the strip a fixed overlay leaves uncovered at the inline end. `innerWidth - clientWidth` alone
 * misses a host `html { scrollbar-gutter: stable }` on a page that does not overflow: CSSOM `clientWidth` subtracts
 * only a scrollbar that is drawn, yet layout (and every fixed overlay) is still narrower by the reserved gutter. A
 * temporary `position: fixed; inset: 0` probe measures what overlays really get. Appended to <html> (not <body>) so a
 * transformed / contained body cannot become its containing block. CSSOM writes only; any failure → the old formula.
 * @param {HTMLElement} root
 */
function stripWidth(root) {
  let w = 0;
  try { w = window.innerWidth - root.clientWidth; } catch { return 0; }
  try {
    const probe = document.createElement('div');
    for (const [k, v] of [['position', 'fixed'], ['top', '0'], ['right', '0'], ['bottom', '0'], ['left', '0'],
      ['visibility', 'hidden'], ['pointer-events', 'none']]) {
      probe.style.setProperty(k, v, 'important');
    }
    root.appendChild(probe);
    let pw = 0;
    try { pw = probe.getBoundingClientRect().width; } finally { probe.remove(); }
    if (pw > 0) w = Math.max(w, Math.round(window.innerWidth - pw));
  } catch { /* keep the clientWidth reading */ }
  return w > 0 ? w : 0;
}

function gutterSupported() {
  try { return typeof CSS !== 'undefined' && CSS.supports('scrollbar-gutter', 'stable'); } catch { return false; }
}

/** @param {HTMLElement} root @param {string[]} props */
function remember(root, props) {
  _prevGutter = props.map((prop) => ({
    prop, value: root.style.getPropertyValue(prop), priority: root.style.getPropertyPriority(prop),
  }));
}

/** v0.150.0: the host's own (computed) `scrollbar-gutter` on <html> asks for a stable gutter. */
function hostGutter(root) {
  try {
    const cs = getComputedStyle(root);
    return /\bstable\b/.test(cs.getPropertyValue('scrollbar-gutter') || cs.scrollbarGutter || '');
  } catch { return false; }
}

/** v0.150.0: the site opted into the old gutter-keeping lock (`--td-scroll-lock-strategy: gutter`). */
function wantsGutter(root) {
  try { return getComputedStyle(root).getPropertyValue(STRATEGY_VAR).trim() === 'gutter'; } catch { return false; }
}

/**
 * Hide the page scrollbar without moving the page (paths: see the header). Measured before the scrollbar goes away;
 * a gutter path is verified after locking and falls back to padding when the gutter did not hold.
 * @param {HTMLElement} root
 */
function hideKeepingGutter(root) {
  const width = stripWidth(root); // v0.99.0: includes an empty host-reserved gutter
  if (!(width > 0)) { // no classic scrollbar (overlay / none) → nothing will disappear
    root.style.overflow = 'hidden';
    return;
  }
  remember(root, ['scrollbar-gutter', 'padding-inline-end', GAP_VAR]);
  const host = hostGutter(root);
  if ((host || wantsGutter(root)) && gutterSupported()) {
    if (!host) root.style.setProperty('scrollbar-gutter', 'stable'); // opt-in; a host gutter is left as the site set it
    root.style.overflow = 'hidden';
    // the gutter held = the strip is still there. v0.99.0: measured like `width` (was `clientWidth <= before`, which on a
    // tall page with a host `scrollbar-gutter: stable` saw the now-empty gutter as gone → needless padding = double gutter)
    if (stripWidth(root) >= width) { _gutterKept = true; return; }
    restoreGutter(root, false); // it did not: undo, use padding instead
  } else {
    root.style.overflow = 'hidden';
  }
  let pad = 0;
  try { pad = parseFloat(getComputedStyle(root).paddingInlineEnd) || 0; } catch { /* 0 */ }
  root.style.setProperty('padding-inline-end', `${pad + width}px`, 'important');
  // fixed kit elements visible across the lock (toasts, td-scroll-top) add this to their inline-end offset: the viewport
  // itself grew by `width`. Overlays (modal, drawer, lightbox, loading) stay full-bleed (v0.150.0: modal inset 0).
  root.style.setProperty(GAP_VAR, `${width}px`);
}

/** @param {HTMLElement} root @param {boolean} [clear=true] forget what was remembered */
function restoreGutter(root, clear = true) {
  if (!_prevGutter) return;
  for (const { prop, value, priority } of _prevGutter) {
    if (value) root.style.setProperty(prop, value, priority);
    else root.style.removeProperty(prop);
  }
  if (clear) _prevGutter = null;
}

/**
 * Acquire a scroll-lock lease.
 * @returns {() => void} release function (idempotent)
 */
export function lockScroll() {
  if (typeof document === 'undefined') return () => {};
  const root = document.documentElement;
  if (_count === 0) {
    // value + priority: a site's inline `overflow: … !important` comes back exactly (v0.22.1 review)
    _prevOverflow = { value: root.style.getPropertyValue('overflow'), priority: root.style.getPropertyPriority('overflow') };
    // v0.91.0: everything the gutter colour needs is read BEFORE the lock changes anything
    _gap = stripWidth(root); // v0.99.0: also an empty host `scrollbar-gutter: stable` strip on a short page
    _prevBg = null;
    _canvas = null;
    _gutterKept = false;
    if (_gap > 0) {
      _prevBg = { value: root.style.getPropertyValue('background-color'), priority: root.style.getPropertyPriority('background-color') };
      _canvas = colorContext() ? readCanvasColor() : null;
    }
    hideKeepingGutter(root);
    _count += 1;
    repaintGutter(); // colour leases recorded before the lock (they painted nothing while unlocked)
  } else {
    _count += 1;
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    _count -= 1;
    if (_count <= 0) {
      _count = 0;
      if (_prevOverflow && _prevOverflow.value) root.style.setProperty('overflow', _prevOverflow.value, _prevOverflow.priority);
      else root.style.removeProperty('overflow');
      _prevOverflow = null;
      restoreGutter(root);
      restoreBg(root);
      _gutterKept = false;
      _gap = 0;
      _canvas = null;
      _prevBg = null;
    }
  };
}

/** @returns {boolean} true while at least one lease is held */
export function isScrollLocked() {
  return _count > 0;
}
