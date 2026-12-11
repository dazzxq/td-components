/**
 * TdLightbox — image/video viewer (token-native, ADR 0009). CHANGELOG v0.6.0.
 *
 *   const lb = TdLightbox.open(items, options);       // → handle | null
 *   const unbind = TdLightbox.bind(root, options);    // opt-in click delegation
 *
 * Small core; every site-specific concern is a hook (`download`, `downloads`, `video`, `history`, `panel`, `toolbar`,
 * `isAllowedUrl`, `isForeignLayerOpen`, `labels`). No side effects on import, no window globals, no
 * inline `style=""`/injected `<style>` (CSSOM only for continuous values) — styles live in td.css
 * (`src/styles/components/lightbox.css`).
 *
 * @typedef {{ type?: 'image'|'video', src: string, poster?: string, thumb?: string, caption?: string, alt?: string,
 *             provider?: string, data?: *, width?: number, height?: number, srcset?: string, sizes?: string }} TdLightboxItem
 *
 * v0.24.0: side navigation (the SAME prev / next buttons move between the
 * toolbar and a nav mount in the column — `data-nav="side|side-compact|toolbar"`), adjacent preload, an error state with
 * Retry / Next, an optional filmstrip (`filmstrip: false|true|'auto'`, `item.thumb`) and a direction-aware slide.
 *
 * v0.95.0: `preload` also takes `{ ahead, behind, allowCrossOrigin }`
 * (0..5 positions each side, default ±1; a cross-origin gate hook run after `isAllowedUrl`); in-flight requests that
 * leave the window are cancelled on every slide change; a preload in flight is taken over by the main load.
 *
 * v0.96.0 (K10): toolbar spec `pressed(ctx) => boolean` (the kit owns
 * `aria-pressed`, per slide), `pressedIcon` (registry name while on), `busy` (default: has `pressed`; an onClick thenable →
 * aria-busy + aria-disabled until it settles), handle.refreshToolbar(); labels `pressedOn` / `busy` ("Thêm" menu hints).
 *
 * v0.114.0: `fit: 'fill'` (images scaled to the largest size of the
 * remaining image area; overlay [data-fit="fill"] + [data-fit-active] while an IMAGE slide shows; size written as CSSOM
 * custom properties --td-lb-fit-w/h on the img), `item.width/height`, `sheet: 'stack'` (< 1024 px with a panel: the panel
 * in flow below the image, overlay [data-sheet-mode="stack"]), handle.setSheet(open) / handle.sheetOpen.
 */

import { lockScroll, holdGutterColor } from '../utils/scroll-lock.js';
import {
  LAYERS, register as registerLayer, hasActiveAbove, trapTab, setFocusHandoff, clearFocusHandoff, restoreFocus, followFocusHandoff,
  floatingContains, coverFloatingIn,
} from '../utils/layers.js';
// v0.147.0 (K3): no static import of td-menu.js (81 KB source) — the two lightbox menus load it on first use
// (see "lazy menus" below); the download-name sanitiser lives in its own tiny module.
import { sanitizeDownloadName } from '../utils/download-name.js';

const LIGHTBOX_LAYER = LAYERS.lightbox; // --td-z-lightbox
import { tdIcon, hasIcon } from '../icons/icon-runtime.js';
import '../icons/uses/td-lightbox.js';
import { matchesBelow, isCoarsePointer, isShort } from '../utils/breakpoints.js';
import { ensurePressStates } from '../utils/press.js';
import { axisLock, dragSlop, releaseVelocity, rubberBand, swipeOutcome } from '../utils/gesture.js';
import { normalizePreload, preloadWindow } from '../utils/preload-window.js';

const DEFAULT_LABELS = {
  dialog: 'Trình xem ảnh',
  prev: 'Ảnh trước',
  next: 'Ảnh sau',
  close: 'Đóng',
  back: 'Quay lại',
  fullscreen: 'Toàn màn hình',
  download: 'Tải xuống',
  info: 'Thông tin ảnh',
  more: 'Thêm',
  counter: (i, n) => `${i} / ${n}`,
  loadError: 'Không tải được ảnh',
  retry: 'Thử lại',
  thumb: (n) => `Ảnh ${n}`,
  pressedOn: 'Đang bật', // v0.96.0: "Thêm" menu hint of a toggle toolbar button that is on
  busy: 'Đang xử lý…',   // v0.96.0: "Thêm" menu hint of a toolbar button whose action is in flight
};
/** Labels that are functions (the rest are strings). */
const FN_LABELS = new Set(['counter', 'thumb']);

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif|svg)$/i;
const EDGE_GUARD = 24;     // px, v0.36.0: a touch gesture starting this close to the left / right edge is the browser's (back swipe)
const SWIPE_CLOSE = 90;    // px, down → close (dearer than navigating: it loses context)
const SWIPE_SHEET = 60;    // px, up → open the info sheet (undoable → cheaper)
const DOUBLE_TAP_MS = 300;
const MOVE_SLOP = 8;
const MAX_ZOOM = 4;
const CLOSE_DOWN_MS = 190; // fixed timer, not transitionend (never fires under reduced motion / hidden tab)
const NAV_DISC = 48;       // px, side-nav disc (video / zoomed)
const NAV_DISC_GAP = 16;   // px, disc inset from the column edge
const FILMSTRIP_AUTO = 8;  // `filmstrip: 'auto'` → shown from this many items
const FINE_POINTER = '(hover: hover) and (pointer: fine)';

/* ------------------------------------------------------------------ helpers */

/** Chrome icon from the shared registry (src/icons) — one geometry source for every button. */
function icon(name) {
  return tdIcon(name, { class: 'td-lightbox__icon' });
}

/**
 * @param {string} tag
 * @param {Record<string, string|boolean>} [attrs]
 * @param {Node[]} [children]
 */
function h(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, String(v));
  }
  for (const c of children) el.appendChild(c);
  return el;
}

/**
 * Default URL policy (fail-closed): `https:` always; `http:` only when the page itself is `http:`
 * (no cleartext downgrade from an HTTPS page). Other schemes (data:, blob:, file:, app schemes)
 * must be opted into by the site via `isAllowedUrl`.
 */
export function defaultIsAllowedUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  let u;
  try {
    u = new URL(url, baseUrl()); // v0.24.0 SEC-02: resolved like the browser resolves it (honours <base href>)
  } catch {
    return false;
  }
  return u.protocol === 'https:' || (u.protocol === 'http:' && location.protocol === 'http:');
}

/** The base the browser resolves relative URLs against (`<base href>` aware). */
function baseUrl() {
  return typeof document !== 'undefined' && document.baseURI ? document.baseURI : location.href;
}

/**
 * v0.24.0 SEC-02: canonicalise ONCE (`new URL(raw, document.baseURI).href`), run the policy on that canonical URL and
 * return it — so the URL the policy approved is exactly the URL the browser loads (no `<base href>` disagreement).
 */
function allowed(url, item, isAllowedUrl) {
  if (typeof url !== 'string' || !url.trim()) return '';
  let canonical;
  try {
    canonical = new URL(url, baseUrl()).href;
  } catch {
    return '';
  }
  try {
    return isAllowedUrl(canonical, item) ? canonical : '';
  } catch {
    return '';
  }
}

/**
 * Normalize one input item. Returns a sanitized copy or null when nothing viewable remains.
 * @param {*} raw
 * @param {Function} isAllowedUrl
 * @returns {TdLightboxItem|null}
 */
export function normalizeItem(raw, isAllowedUrl) {
  const input = typeof raw === 'string' ? { src: raw } : raw;
  if (!input || typeof input !== 'object') return null;
  const type = input.type === 'video' ? 'video' : 'image';
  const item = {
    type,
    src: '',
    poster: '',
    caption: typeof input.caption === 'string' ? input.caption : '',
    alt: typeof input.alt === 'string' ? input.alt : '',
    provider: typeof input.provider === 'string' && input.provider ? input.provider : 'html5',
    data: input.data,
  };
  item.src = allowed(input.src, input, isAllowedUrl);
  item.poster = allowed(input.poster, input, isAllowedUrl);
  item.thumb = allowed(input.thumb, input, isAllowedUrl); // v0.24.0 filmstrip thumbnail (same policy as src)
  if (!item.src) return null; // every item needs an allowed src (video poster is only a fallback)
  // v0.114.0 (QĐ4): optional intrinsic size → `fit: 'fill'` sizes the frame before the image has loaded
  const w = positiveDim(input.width);
  const hh = positiveDim(input.height);
  if (w) item.width = w;
  if (hh) item.height = hh;
  // K5: responsive sources of an IMAGE item — app-supplied strings, non-strings / blanks dropped; `sizes` only with `srcset`
  const srcset = type === 'image' ? allowedSrcset(input.srcset, input, isAllowedUrl) : '';
  if (srcset) {
    item.srcset = srcset;
    const sizes = typeof input.sizes === 'string' ? input.sizes.trim() : '';
    if (sizes) item.sizes = sizes;
  }
  return item;
}

/**
 * K5: parse a srcset string into [{ url, desc }] (HTML "parse a srcset attribute": a URL is a run of non-space chars,
 * trailing commas end a descriptor-less candidate, descriptors run to the next comma outside parentheses).
 */
export function parseSrcset(s) {
  const out = [];
  const n = s.length;
  let i = 0;
  while (i < n) {
    while (i < n && /[\s,]/.test(s[i])) i++;
    if (i >= n) break;
    let j = i;
    while (j < n && !/\s/.test(s[j])) j++;
    let url = s.slice(i, j);
    i = j;
    let desc = '';
    if (url.endsWith(',')) {
      url = url.replace(/,+$/, '');
    } else {
      const from = i;
      let depth = 0;
      while (i < n) {
        const c = s[i];
        if (c === '(') depth++;
        else if (c === ')') depth = Math.max(0, depth - 1);
        else if (c === ',' && !depth) break;
        i++;
      }
      desc = s.slice(from, i).trim();
    }
    if (url) out.push({ url, desc });
  }
  return out;
}

/**
 * K5: the srcset of an image item, every candidate URL put through the SAME policy as `src` (canonicalised once, then
 * `isAllowedUrl`) and the string rebuilt from the canonical URLs. One rejected candidate → the whole srcset is dropped
 * (the item keeps its `src`). Not a string / blank / no candidate → ''.
 */
function allowedSrcset(raw, item, isAllowedUrl) {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  const cands = parseSrcset(raw);
  if (!cands.length) return '';
  const parts = [];
  for (const c of cands) {
    const url = allowed(c.url, item, isAllowedUrl);
    if (!url) return '';
    parts.push(c.desc ? `${url} ${c.desc}` : url);
  }
  return parts.join(', ');
}

/** K5: the preload / in-flight key — the src, plus the responsive sources when the item has them (the browser may pick another file). */
function loadKey(src, item) {
  return item && item.type === 'image' && item.srcset ? `${src}\n${item.srcset}\n${item.sizes || ''}` : src;
}

/** K5: put the item's responsive sources on an &lt;img&gt; / Image (sizes + srcset BEFORE src), or remove them. */
function applyResponsive(el, item, isElement) {
  const set = (name, v) => { if (typeof el.setAttribute === 'function') el.setAttribute(name, v); else el[name] = v; };
  if (item && item.type === 'image' && item.srcset) {
    if (item.sizes) set('sizes', item.sizes); else if (isElement) el.removeAttribute('sizes');
    set('srcset', item.srcset);
  } else if (isElement) {
    el.removeAttribute('srcset');
    el.removeAttribute('sizes');
  }
}

/** K5: drop the source of an &lt;img&gt; (a leftover srcset would keep it loading). */
function clearImgSource(img) {
  img.removeAttribute('src');
  img.removeAttribute('srcset');
  img.removeAttribute('sizes');
}

/** v0.114.0: a positive finite number (numeric strings accepted, e.g. "1200"), else 0. */
function positiveDim(v) {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** v0.114.0 (QĐ1): `fit` option — only 'fill' (any case, trimmed) → 'fill'; anything else → 'contain'. */
export function normalizeFit(v) {
  return typeof v === 'string' && v.trim().toLowerCase() === 'fill' ? 'fill' : 'contain';
}

/** v0.114.0 (QĐ5): `sheet` option — only 'stack' (any case, trimmed) → 'stack'; anything else → 'overlay'. */
export function normalizeSheet(v) {
  return typeof v === 'string' && v.trim().toLowerCase() === 'stack' ? 'stack' : 'overlay';
}

function mergeLabels(labels) {
  const out = { ...DEFAULT_LABELS };
  if (labels && typeof labels === 'object') {
    for (const k of Object.keys(DEFAULT_LABELS)) {
      if (FN_LABELS.has(k)) {
        if (typeof labels[k] === 'function') out[k] = labels[k];
      } else if (typeof labels[k] === 'string') {
        out[k] = labels[k];
      }
    }
  }
  return out;
}

function sameOrigin(url) {
  try {
    return new URL(url, location.href).origin === location.origin;
  } catch {
    return false;
  }
}

function fileNameOf(url) {
  try {
    const name = new URL(url, location.href).pathname.split('/').pop();
    return name ? decodeURIComponent(name) : 'image';
  } catch {
    return 'image';
  }
}

/** Default video hook: native <video> for html5 sources; other providers decline (→ poster). */
function defaultVideo(item, mount) {
  if (item.provider !== 'html5' || !item.src) return null;
  const video = h('video', { class: 'td-lightbox__video-el', controls: true, playsinline: true, preload: 'metadata' });
  video.src = item.src;
  if (item.poster) video.poster = item.poster;
  mount.appendChild(video);
  return {
    destroy() {
      try { video.pause(); } catch { /* ignore */ }
      video.removeAttribute('src');
      try { video.load(); } catch { /* ignore */ }
      video.remove();
    },
  };
}

function safeDestroy(player) {
  if (player && typeof player.destroy === 'function') {
    try { player.destroy(); } catch { /* a throwing destroy never blocks teardown */ }
  }
}

/* ------------------------------------------------------------------ history */

/** `history: true` — the built-in adapter (same code path as custom adapters). */
const builtinHistory = {
  push(token) {
    const prev = history.state && typeof history.state === 'object' ? history.state : {};
    history.pushState({ ...prev, tdLightbox: token }, '');
  },
  back() {
    history.back();
  },
  onPop(cb) {
    const listener = () => cb();
    window.addEventListener('popstate', listener);
    return () => window.removeEventListener('popstate', listener);
  },
};

function resolveHistoryAdapter(opt) {
  if (opt === true) return builtinHistory;
  if (opt && typeof opt.push === 'function' && typeof opt.back === 'function' && typeof opt.onPop === 'function') {
    return opt;
  }
  return null;
}

// Module-level: history operations can outlive the viewer that started them.
const hist = { pendingPush: 0, pendingBack: 0, unsub: null, adapter: null };

function histUnsettled() {
  return hist.pendingPush > 0 || hist.pendingBack > 0;
}

function histEnsureSub(adapter) {
  if (hist.unsub) return;
  hist.adapter = adapter;
  let u = null;
  try {
    u = adapter.onPop(onHistoryPop);
  } catch {
    u = null;
  }
  hist.unsub = typeof u === 'function' ? u : () => {};
}

function histMaybeUnsub() {
  const live = viewer && !viewer.closed && viewer.hist.state === 'pushed';
  if (!live && !histUnsettled() && hist.unsub) {
    try { hist.unsub(); } catch { /* ignore */ }
    hist.unsub = null;
    hist.adapter = null;
  }
}

/** Programmatic back; its pop is consumed by `onHistoryPop`. Failure un-counts it. */
function histBack(adapter) {
  hist.pendingBack += 1;
  histEnsureSub(adapter);
  let settled = false;
  const undo = () => {
    if (settled) return;
    settled = true;
    hist.pendingBack = Math.max(0, hist.pendingBack - 1);
    histMaybeUnsub();
  };
  let r;
  try {
    r = adapter.back();
  } catch {
    undo();
    return;
  }
  if (r && typeof r.then === 'function') {
    r.then(() => { settled = true; }, undo);
  }
}

/** @param {{state: string, closed: boolean}} rec per-viewer history record */
function histPush(rec, adapter, token) {
  if (!adapter || histUnsettled()) return; // earlier op unsettled → this viewer runs history-less
  rec.state = 'pushing';
  hist.pendingPush += 1;
  const ok = () => {
    hist.pendingPush = Math.max(0, hist.pendingPush - 1);
    if (rec.closed) {
      rec.state = 'none';
      histBack(adapter); // closed while pushing → unwind our own entry
    } else {
      rec.state = 'pushed';
      histEnsureSub(adapter);
    }
    histMaybeUnsub();
  };
  const fail = () => {
    hist.pendingPush = Math.max(0, hist.pendingPush - 1);
    rec.state = 'none';
    histMaybeUnsub();
  };
  let r;
  try {
    r = adapter.push(token);
  } catch {
    fail();
    return;
  }
  if (r && typeof r.then === 'function') r.then(ok, fail);
  else ok();
}

function onHistoryPop() {
  if (hist.pendingBack > 0) {
    hist.pendingBack -= 1; // the pop our own back() produced
    histMaybeUnsub();
    return;
  }
  if (viewer && !viewer.closed && viewer.hist.state === 'pushed') {
    viewer.hist.state = 'none'; // the entry is already gone — close without calling back()
    closeViewer();
  }
  histMaybeUnsub();
}

/* ------------------------------------------------------------------ state */

/** @type {null|Record<string, HTMLElement>} */
let ui = null;
/** Open lifetime (focus, scroll, inert, history). */
let viewer = null;
/** Current gallery session (replaced by a re-entrant open). */
let session = null;
let lifecycle = 'closed'; // 'closed' | 'open'
let tokenSeq = 0;
/** Timers of transient UI states (cleared on navigate/close so they never touch another session). */
const timers = { zoom: 0, closeDown: 0 };
/**
 * v0.36.2 (ADR 0019): the ONE swipe settle (slide out after a committed swipe / spring back) —
 * `{ kind: 'out' | 'back', dir, token, session, timer }`. Every exit goes through clearSwipe().
 */
let swipeSettle = null;
/** Set by bindPanelSwipe(): forgets an in-flight sheet swipe. */
let resetPanelSwipe = () => {};
/** Toolbar buttons added by the current open (removed on the next open and on close). */
let extras = new Map();
/** v0.96.0: busy tokens of toolbar buttons (one per onClick thenable that made its button busy). */
let busySeq = 0;
let renderToken = 0;
let zoom = { scale: 1, x: 0, y: 0 };

/**
 * A keyboard boundary above the viewer — a modal / popup / loading opened over it. v0.21.1: a modal BELOW (the viewer
 * was opened from it and promoted above it) no longer counts. Decided by the registry order (layer, then opening
 * order), so a modal opened later at the same capped band layer still counts as above.
 */
function isForeignLayerOpenDefault() {
  return viewer && viewer.layer ? !viewer.layer.isTop() : hasActiveAbove(LIGHTBOX_LAYER);
}

function ctxOf() {
  if (!session) return null;
  return {
    index: session.index,
    count: session.items.length,
    item: session.items[session.index] || null,
    token: session.token,
    handle: session.handle,
    itemEl: itemElOf(session.items[session.index]),
    groupEl: session.groupEl,
  };
}

/** The item's source element (bind() stores it in item.data), else null. */
function itemElOf(item) {
  return item && typeof Element !== 'undefined' && item.data instanceof Element ? item.data : null;
}

/** Event detail (td-lightbox-open|change|close): index, count, token, item + itemEl / groupEl (v0.15.0). */
function detailOf() {
  const item = session.items[session.index];
  return { index: session.index, count: session.items.length, token: session.token, item, itemEl: itemElOf(item), groupEl: session.groupEl };
}

function emit(name, detail) {
  document.dispatchEvent(new CustomEvent(name, { detail }));
}

/* ------------------------------------------------------------------ DOM */

function build() {
  if (ui) return ui;
  const btn = (cls, iconName, extra = {}) => {
    const b = h('button', { type: 'button', class: `td-lightbox__btn ${cls}`.trim(), ...extra });
    b.appendChild(icon(iconName));
    return b;
  };

  const backdrop = h('div', { class: 'td-lightbox__backdrop' });
  const backBtn = btn('td-lightbox__back', 'back', { hidden: true });
  // v0.24.0: a polite live region → "2 / 5" is read on every slide change without moving focus.
  const counter = h('div', {
    class: 'td-lightbox__counter td-glass-surface td-glass-surface--clear', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true',
  });
  const lead = h('div', { class: 'td-lightbox__lead' }, [backBtn, counter]);
  const spinner = h('div', { class: 'td-lightbox__spinner', hidden: true });
  const img = h('img', { class: 'td-lightbox__img', alt: '', draggable: 'false' });
  const videoMount = h('div', { class: 'td-lightbox__video', hidden: true });
  // v0.24.0 N3: image error state (text via textContent; Retry reloads the same src under a new token).
  const errorText = h('p', { class: 'td-lightbox__error-text' });
  const retryBtn = h('button', { type: 'button', class: 'td-lightbox__error-btn', 'data-action': 'retry' });
  const errorNextBtn = h('button', { type: 'button', class: 'td-lightbox__error-btn', 'data-action': 'error-next' });
  const errorIcon = icon('image');
  const error = h('div', { class: 'td-lightbox__error', role: 'alert', hidden: true }, [
    errorIcon, errorText, h('div', { class: 'td-lightbox__error-actions' }, [retryBtn, errorNextBtn]),
  ]);
  const stage = h('div', { class: 'td-lightbox__stage' }, [spinner, img, videoMount, error]);
  // v0.24.0 N1: the nav mount (side strips) — prev / next are MOVED here on a fine pointer (never cloned).
  const nav = h('div', { class: 'td-lightbox__nav' });
  // v0.24.0 N4: optional filmstrip (second row of the column).
  const filmstrip = h('div', { class: 'td-lightbox__filmstrip', hidden: true });
  // v0.36.0 (revised): the phone rail "‹ 3 / 12 ›" — below 480 px the SAME prev / next buttons and the SAME
  // counter (one live region) are MOVED here (never cloned); a row of the column, above the filmstrip / sheet grabber.
  const rail = h('div', { class: 'td-lightbox__rail td-glass-surface td-glass-surface--clear', hidden: true });
  const col = h('div', { class: 'td-lightbox__col' }, [stage, nav, rail, filmstrip]);
  const caption = h('div', { class: 'td-lightbox__caption', hidden: true });
  const grab = h('button', { type: 'button', class: 'td-lightbox__grab', 'aria-expanded': 'false' }, [
    h('span', { class: 'td-lightbox__grab-bar', 'aria-hidden': 'true' }),
  ]);
  const panelBody = h('div', { class: 'td-lightbox__panel-body' });
  const panel = h('aside', { class: 'td-lightbox__panel', hidden: true }, [grab, panelBody]);
  const prevBtn = btn('', 'prev', { 'data-action': 'prev' });
  const nextBtn = btn('', 'next', { 'data-action': 'next' });
  // v0.36.0: `data-overflow` → moved into the "Thêm" menu below 480 px (CSS); never shown there itself.
  const fsBtn = btn('', 'fullscreen', { 'data-action': 'fullscreen', 'data-overflow': true });
  const dlBtn = h('a', { class: 'td-lightbox__btn', 'data-action': 'download', hidden: true });
  dlBtn.appendChild(icon('download'));
  // ≥ 2 download variants (E6): the same icon, but a menu button opening a TdMenu of `<a download>` items.
  const dlMenuBtn = btn('', 'download', { 'data-action': 'downloads', hidden: true });
  // v0.36.0: overflow menu button, shown only below 480 px (CSS) AND while something overflows (JS).
  const moreBtn = btn('td-lightbox__more', 'more', { 'data-action': 'more', hidden: true });
  const closeBtn = btn('td-lightbox__close', 'close', { 'data-action': 'close' });
  const toolbar = h('div', { class: 'td-lightbox__toolbar td-glass-surface td-glass-surface--clear' }, [
    prevBtn, nextBtn, fsBtn, dlBtn, dlMenuBtn, moreBtn, closeBtn,
  ]);
  const overlay = h('div', { class: 'td-lightbox', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' }, [
    backdrop, lead, col, caption, panel, toolbar,
  ]);

  document.body.appendChild(overlay);
  ui = { overlay, backdrop, lead, backBtn, counter, rail, col, stage, spinner, img, videoMount, caption, panel, grab,
    panelBody, toolbar, prevBtn, nextBtn, fsBtn, dlBtn, dlMenuBtn, moreBtn, closeBtn, nav, filmstrip, error, errorText, retryBtn,
    errorNextBtn };

  backdrop.addEventListener('click', onBackdropClick);
  closeBtn.addEventListener('click', () => closeViewer());
  backBtn.addEventListener('click', () => closeViewer());
  prevBtn.addEventListener('click', (e) => onNavClick(e, -1));
  nextBtn.addEventListener('click', (e) => onNavClick(e, 1));
  retryBtn.addEventListener('click', retryImage);
  errorNextBtn.addEventListener('click', () => navigate(1));
  filmstrip.addEventListener('click', onThumbClick);
  fsBtn.addEventListener('click', toggleFullscreen);
  // Lazy items (the current slide's variants) + the lightbox's own URL policy with the item being viewed (the menu
  // closes on every slide change, so the item at open time is the one on screen).
  // v0.36.0: the lightbox's own menus use the internal 'swallow' dismissal — a mouse press outside only closes the menu
  // (never also zooms / pans / closes the viewer); touch / pen stay pass-through
  // v0.147.0 (K3): the same TdMenu.bind() calls, deferred until one of the two menus is first opened (bindMenus)
  bindLazyMenus();
  grab.addEventListener('click', (e) => { e.stopPropagation(); setSheet(ui.panel.getAttribute('data-sheet') !== 'open'); });
  bindPanelSwipe(panel);
  bindPointer(col);
  // Video players resize (async hooks, metadata) → re-decide the nav mode (v0.24.0 N1; observed while open).
  if (typeof ResizeObserver === 'function') navResize = new ResizeObserver(scheduleNavSync);
  return ui;
}

function applyLabels(labels) {
  ui.overlay.setAttribute('aria-label', labels.dialog);
  const set = (el, text) => { el.setAttribute('aria-label', text); el.title = text; };
  set(ui.backBtn, labels.back);
  set(ui.prevBtn, labels.prev);
  set(ui.nextBtn, labels.next);
  set(ui.fsBtn, labels.fullscreen);
  set(ui.dlBtn, labels.download);
  set(ui.dlMenuBtn, labels.download);
  set(ui.moreBtn, labels.more);
  set(ui.closeBtn, labels.close);
  ui.grab.setAttribute('aria-label', labels.info);
}

/* ------------------------------------------------------------------ toolbar extras */

function unmountToolbar() {
  for (const { button } of extras.values()) button.remove();
  extras = new Map();
}

function mountToolbar(specs) {
  unmountToolbar();
  if (!Array.isArray(specs)) return;
  for (const spec of specs) {
    if (spec && extras.has(spec.id)) continue; // first wins inside one options.toolbar list
    addExtra(spec);
  }
}

/**
 * Build one extra toolbar button (spec validated); returns its button or null. Replaces nothing.
 *
 * v0.96.0 (K10): a spec with `pressed(ctx)` is a TOGGLE — the kit owns
 * its `aria-pressed` (re-read on open, every slide change, addToolbarButton, refreshToolbar() and after onClick); `pressedIcon`
 * swaps the registry icon while on. `busy` (default: a toggle) → an onClick thenable makes the button busy until it settles:
 * `aria-busy` + `aria-disabled`, focus kept, activation swallowed — the busy contract of setButtonBusy (src/form/button-busy.js,
 * ADR 0043) on `.td-lightbox__btn`, without a spinner (the icon keeps showing the on / off state). Busy belongs to the button,
 * not the slide; closing / a new open / replacing the id drops it (no timeout).
 */
function addExtra(spec) {
  if (!spec || typeof spec.id !== 'string' || !spec.id || typeof spec.onClick !== 'function') return null;
  const label = typeof spec.label === 'string' && spec.label ? spec.label : spec.id;
  const b = h('button', { type: 'button', class: 'td-lightbox__btn', 'data-extra': spec.id, 'aria-label': label });
  b.title = label;
  // `icon`: a registry name (core or registerIcons()). `iconNode`: a TRUSTED SVGElement the site
  // built itself (cloned). Never markup strings. No icon → the label is shown as text.
  const named = typeof spec.icon === 'string' ? icon(spec.icon) : null;
  if (named) {
    b.appendChild(named);
  } else if (typeof SVGElement !== 'undefined' && spec.iconNode instanceof SVGElement) {
    const svg = spec.iconNode.cloneNode(true);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    b.appendChild(svg);
  } else {
    b.textContent = label;
    b.setAttribute('data-text', '');
  }
  const pressed = typeof spec.pressed === 'function' ? spec.pressed : null;
  const entry = {
    spec,
    button: b,
    pressed,
    // only with a named icon (the swap is registry → registry); an unknown name keeps `icon` (checked at swap time)
    pressedIcon: pressed && named && typeof spec.pressedIcon === 'string' && spec.pressedIcon ? spec.pressedIcon : null,
    shownIcon: named ? spec.icon : null,
    busyOn: typeof spec.busy === 'boolean' ? spec.busy : !!pressed,
    busy: null, // { token } while an onClick thenable of THIS entry is in flight
  };
  const token = session.token;
  // First listener of the button (the site only gets it after this): a busy button swallows activation entirely.
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (entry.busy) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (!session || session.token !== token) return;
    let r;
    try { r = spec.onClick(ctxOf(), b); } catch (err) { console.error('td-lightbox toolbar onClick', err); r = undefined; }
    if (!entry.pressed && !entry.busyOn) return; // a 0.95.0 spec: the result is ignored as before
    const live = () => extras.get(spec.id) === entry && !!session && session.token === token;
    let then;
    try {
      then = r && (typeof r === 'object' || typeof r === 'function') ? r.then : undefined;
    } catch (err) {
      then = undefined;
      warnOnce(spec.id, 'onClick', err);
    }
    if (typeof then !== 'function') {
      if (live() && entry.pressed) applyPressed(entry, ctxOf());
      return;
    }
    const myBusy = entry.busyOn ? { token: ++busySeq } : null;
    if (myBusy) {
      entry.busy = myBusy;
      setExtraBusy(b, true);
    }
    let settled = false;
    const settle = (ok, err) => {
      if (settled) return; // one settle: resolve-then-reject / a callback called twice → the first only
      settled = true;
      if (!live()) return; // removed / replaced / closed / another open meanwhile
      if (myBusy && entry.busy === myBusy) {
        entry.busy = null;
        setExtraBusy(b, false);
      }
      if (!ok) warnOnce(spec.id, 'onClick', err);
      syncExtra(entry, ctxOf()); // the CURRENT slide, through the `visible` gate
      syncOverflow();
    };
    try { then.call(r, () => settle(true), (err) => settle(false, err)); } catch (err) { settle(false, err); }
  });
  ui.toolbar.insertBefore(b, ui.moreBtn); // "Thêm" + close stay last
  extras.set(spec.id, entry);
  return b;
}

/** Busy marks of a toolbar button (the setButtonBusy contract: never native disabled → focus stays). */
function setExtraBusy(button, on) {
  if (on) {
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
  } else {
    button.removeAttribute('aria-busy');
    button.removeAttribute('aria-disabled');
  }
}

/** One console.warn per toolbar id and failure kind per open (a static message + the error; nothing interpolated). */
function warnOnce(id, kind, err) {
  if (!session) return;
  const key = `${id}\u0000${kind}`;
  if (session.warned.has(key)) return;
  session.warned.add(key);
  console.warn(kind === 'pressed' ? 'td-lightbox toolbar: pressed() failed — the button shows "off"'
    : 'td-lightbox toolbar: onClick failed', err);
}

/** Toggle state of a visible toolbar button: `pressed(ctx) === true` → on; anything else / a throw → off (fail closed). */
function applyPressed(entry, ctx) {
  let on = false;
  try { on = entry.pressed(ctx) === true; } catch (err) { warnOnce(entry.spec.id, 'pressed', err); }
  entry.button.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (!entry.pressedIcon) return;
  const want = on && hasIcon(entry.pressedIcon) ? entry.pressedIcon : entry.spec.icon;
  if (want === entry.shownIcon) return;
  const old = entry.button.querySelector(':scope > svg');
  const svg = icon(want);
  if (!old || !svg) return;
  old.replaceWith(svg);
  entry.shownIcon = want;
}

/** Remove one extra button by id (only `button` when given — a stale remover never drops a replacement). */
function removeExtra(id, button) {
  const e = extras.get(id);
  if (!e || (button && e.button !== button)) return;
  e.button.remove();
  extras.delete(id);
  syncOverflow();
}

/** `visible` decides hidden (a throw hides: fail closed); a shown toggle re-reads `pressed`. Busy marks are kept. */
function syncExtra(entry, ctx) {
  const { spec, button } = entry;
  let visible = true;
  if (typeof spec.visible === 'function') {
    try { visible = spec.visible(ctx) !== false; } catch { visible = false; }
  }
  button.hidden = !visible;
  if (visible && entry.pressed) applyPressed(entry, ctx);
}

function syncExtras(ctx) {
  for (const entry of extras.values()) syncExtra(entry, ctx);
  syncOverflow();
}

/* ------------------------------------------------------------------ v0.36.0 QĐ 59: "Thêm" overflow (< 480 px) */

/**
 * Below 480 px (CSS `@media (max-width: 479.98px)`) the toolbar keeps only download, close, the first visible
 * `pinned: true` extra (e.g. a panel toggle) and the "Thêm" button; prev / next are dropped (swipe + arrow keys
 * still navigate) and every `[data-overflow]` control (fullscreen, the other extras) is listed in the menu instead.
 * JS only marks the controls and decides whether "Thêm" has anything to offer — no width threshold in JS.
 */
function syncOverflow() {
  if (!ui) return;
  let pinnedKept = false;
  let any = !ui.fsBtn.hidden;
  for (const { spec, button } of extras.values()) {
    const keep = !pinnedKept && spec.pinned === true && !button.hidden;
    if (keep) pinnedKept = true;
    button.toggleAttribute('data-overflow', !keep);
    if (!keep && !button.hidden) any = true;
  }
  ui.moreBtn.hidden = !any;
  if (!any) {
    if (menuPending && menuPending.trigger === ui.moreBtn) menuPending = null;
    if (menuMod && menuMod.TdMenu.isOpen(ui.moreBtn)) menuMod.TdMenu.close();
  }
}

/** TdMenu items of "Thêm" (lazy: read at open) — the overflowed controls, in toolbar order; selecting one clicks it. */
function overflowMenuItems() {
  if (!session || lifecycle !== 'open') return null;
  const items = [];
  for (const b of ui.toolbar.querySelectorAll(':scope > [data-overflow]')) {
    if (b.hidden) continue;
    const ex = b.hasAttribute('data-extra') ? extras.get(b.getAttribute('data-extra')) : null;
    const label = b.getAttribute('aria-label') || '';
    if (ex && (ex.pressed || ex.busy)) {
      // v0.96.0: a PLAIN item (not a checkbox — that one flips at once and stays open): the icon on show, the
      // state as a hint, disabled while busy; selecting it closes the menu and clicks the button (its busy guard holds)
      const on = !!ex.pressed && b.getAttribute('aria-pressed') === 'true';
      const hint = ex.busy ? session.labels.busy : on ? session.labels.pressedOn : undefined;
      items.push({ label, icon: ex.shownIcon || undefined, hint, disabled: !!ex.busy, onSelect: () => b.click() });
      continue;
    }
    const iconName = b === ui.fsBtn ? 'fullscreen' : ex && typeof ex.spec.icon === 'string' ? ex.spec.icon : '';
    items.push({ label, icon: iconName || undefined, onSelect: () => b.click() });
  }
  return items.length ? items : null;
}

/* ------------------------------------------------------------------ panel / sheet */

function setSheet(open) {
  if (!ui) return;
  if (open) ui.panel.setAttribute('data-sheet', 'open');
  else ui.panel.removeAttribute('data-sheet');
  ui.grab.setAttribute('aria-expanded', open ? 'true' : 'false');
  scheduleFit(); // v0.114.0: the stack sheet resizes the image area (no-op unless fill is active)
}

function syncPanel(ctx) {
  const p = session.opts.panel;
  let node = null;
  if (typeof p === 'function') {
    try {
      const r = p(ctx);
      node = r instanceof Element ? r : null; // nodes only — strings are ignored (no HTML injection path)
    } catch {
      node = null;
    }
  } else if (p === true) {
    const cap = ctx.item && ctx.item.caption ? ctx.item.caption.trim() : '';
    if (cap) {
      node = h('p', { class: 'td-lightbox__panel-caption' });
      node.textContent = cap;
    }
  }
  const on = !!node;
  if (!on) { // no panel → the mobile sheet is closed and any swipe in progress is dropped (v0.15.0)
    setSheet(false);
    resetPanelSwipe();
  }
  ui.overlay.toggleAttribute('data-panel', on);
  // v0.114.0 (QĐ5): the ONE place that sets / removes the stack mode, together with data-panel
  if (on && session.sheet === 'stack') ui.overlay.setAttribute('data-sheet-mode', 'stack');
  else ui.overlay.removeAttribute('data-sheet-mode');
  ui.panel.hidden = !on;
  ui.backBtn.hidden = !on;
  ui.panelBody.replaceChildren(...(node ? [node] : []));
  ui.panel.scrollTop = 0;
  syncNavMode(); // the column width changed
  scheduleFit(); // v0.114.0: the image area changed (no-op unless fill is active)
}

function bindPanelSwipe(panel) {
  // Touch events (as in dwp), not Pointer Events: the panel scrolls (overflow-y:auto, default touch-action), so the
  // browser claims the gesture and fires pointercancel — a pointer-based swipe would die silently (v0.15.0).
  let y0 = null;
  let atTop = true;
  resetPanelSwipe = () => { y0 = null; atTop = true; };
  panel.addEventListener('touchstart', (e) => {
    // v0.36.0: only a drag that STARTS on the grabber moves the sheet — scrolling the panel content never collapses it
    const onGrab = e.target instanceof Element && !!e.target.closest('.td-lightbox__grab');
    if (e.touches.length !== 1 || !onGrab) { y0 = null; return; }
    y0 = e.touches[0].clientY;
    atTop = panel.scrollTop <= 0;
  }, { passive: true });
  panel.addEventListener('touchend', (e) => {
    if (y0 === null) return;
    const t = e.changedTouches[0];
    const dy = t ? t.clientY - y0 : 0;
    y0 = null;
    if (dy < -32) setSheet(true);
    else if (dy > 32 && atTop) setSheet(false);
  }, { passive: true });
  panel.addEventListener('touchcancel', () => { y0 = null; }, { passive: true });
}

/* ------------------------------------------------------------------ v0.114.0: fit 'fill' */

let fitResize = null;
let fitRaf = 0;

/** Drop the fill size and the active fill layout (every slide render, video / provider / error paths). */
function clearFit() {
  if (session) session.fitDims = null;
  if (!ui) return;
  ui.overlay.removeAttribute('data-fit-active');
  ui.img.style.removeProperty('--td-lb-fit-w');
  ui.img.style.removeProperty('--td-lb-fit-h');
}

/**
 * Size the img to the largest box of the image's aspect ratio inside the stage (CSS stretches the stage over the
 * remaining image area while [data-fit-active]); whole px, rounded down. Uses the size stored for the CURRENT slide
 * (`session.fitDims`: its own preload, else item.width/height) — never the shared <img>, which may still hold the previous
 * slide. Unknown size → no variables (the image is contained by the frame, max 100 %).
 */
function fitImage() {
  if (!ui || !session || session.fit !== 'fill' || !ui.overlay.hasAttribute('data-fit-active')) return;
  const d = session.fitDims;
  const img = ui.img;
  const W = ui.stage.clientWidth;
  const H = ui.stage.clientHeight;
  if (!d || !W || !H) {
    img.style.removeProperty('--td-lb-fit-w');
    img.style.removeProperty('--td-lb-fit-h');
    return;
  }
  const s = Math.min(W / d.w, H / d.h);
  img.style.setProperty('--td-lb-fit-w', `${Math.max(1, Math.floor(d.w * s))}px`);
  img.style.setProperty('--td-lb-fit-h', `${Math.max(1, Math.floor(d.h * s))}px`);
  if (zoom.scale > 1) { // the area changed while zoomed: keep the zoom, re-clamp the pan to the new base size
    clampPan();
    applyZoom();
  }
}

/** Fit on the next frame, coalesced (also the ResizeObserver path: no layout read inside the observer delivery). */
function scheduleFit() {
  if (fitRaf || !ui || !ui.overlay.hasAttribute('data-fit-active')) return;
  fitRaf = requestAnimationFrame(() => { fitRaf = 0; fitImage(); });
}

/** Observe the stage while the session fills; disconnect otherwise (contain session, close). */
function syncFitWatch() {
  const want = !!session && session.fit === 'fill' && lifecycle === 'open';
  if (want && !fitResize && typeof ResizeObserver === 'function') {
    fitResize = new ResizeObserver(scheduleFit);
    fitResize.observe(ui.stage);
  } else if (!want && fitResize) {
    fitResize.disconnect();
    fitResize = null;
  }
  if (!want && fitRaf) { cancelAnimationFrame(fitRaf); fitRaf = 0; }
}

/* ------------------------------------------------------------------ zoom */

function applyZoom() {
  ui.img.style.transform = `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`;
  ui.overlay.toggleAttribute('data-zoomed', zoom.scale > 1);
}

function resetZoom() {
  zoom = { scale: 1, x: 0, y: 0 };
  if (ui) {
    ui.img.style.transform = '';
    ui.img.style.willChange = '';
    ui.overlay.removeAttribute('data-zoomed');
  }
}

/**
 * The visible area is the CLIPPING column, not the stage that hugs the unzoomed image. With a filmstrip the stage is
 * the (clipping) first row of the column.
 */
function viewRect() {
  // v0.114.0: fill (and the stack sheet) stretch the clipping stage over the image area too
  if (session && (session.filmstrip || ui.overlay.hasAttribute('data-fit-active')
    || ui.overlay.getAttribute('data-sheet-mode') === 'stack')) return ui.stage.getBoundingClientRect();
  return (ui.col.getBoundingClientRect().width ? ui.col : ui.stage).getBoundingClientRect();
}

function clampPan() {
  if (zoom.scale <= 1) { zoom.x = 0; zoom.y = 0; return; }
  const v = viewRect();
  const maxX = Math.max(0, (ui.img.offsetWidth * zoom.scale - v.width) / 2);
  const maxY = Math.max(0, (ui.img.offsetHeight * zoom.scale - v.height) / 2);
  zoom.x = Math.max(-maxX, Math.min(maxX, zoom.x));
  zoom.y = Math.max(-maxY, Math.min(maxY, zoom.y));
}

/** Animated zoom step: a named state (CSS owns the transition, so reduced motion disables it). */
function animateZoom() {
  const img = ui.img;
  img.setAttribute('data-zoom-anim', '');
  clearTimeout(timers.zoom);
  timers.zoom = setTimeout(() => {
    timers.zoom = 0;
    img.removeAttribute('data-zoom-anim');
    img.style.willChange = '';
  }, 350);
}

/** Toggle 2× at a viewport point (or reset). */
function toggleZoomAt(clientX, clientY) {
  animateZoom();
  if (zoom.scale > 1) {
    resetZoom();
    return;
  }
  const r = ui.img.getBoundingClientRect();
  zoom.scale = 2;
  zoom.x = 2 * (r.left + r.width / 2 - clientX);
  zoom.y = 2 * (r.top + r.height / 2 - clientY);
  clampPan();
  ui.img.style.willChange = 'transform';
  applyZoom();
}

/* ------------------------------------------------------------------ pointer gestures */

/** Set by bindPointer(): drops every in-flight pointer/gesture (called on navigate + close). */
let resetPointer = () => {};
/** Pointer type of the latest pointerdown in the column (v0.24.0: touch / pen never activate a side strip). */
let lastPointerType = '';
/** A mouse press on a side strip: activates on its click unless it moved > MOVE_SLOP or was cancelled. */
let navPress = null;
/** Target of the latest pointerdown in the column (a click closes only when it also STARTED on the background). */
let lastDownTarget = null;

const inSideNav = (t) => t instanceof Element && !!t.closest('.td-lightbox__nav') && !!t.closest('.td-lightbox__btn');
/** Filmstrip (native horizontal scroll) and the error block (plain buttons) never take part in gestures. */
const outsideGestures = (t) => t instanceof Element && !!t.closest('.td-lightbox__filmstrip, .td-lightbox__error, .td-lightbox__rail');
const isBackground = (t) => !!ui && (t === ui.col || t === ui.stage || t === ui.nav);

/**
 * One pointer surface for the whole column (stage + side strips), v0.24.0. Classified at pointerdown:
 *  (a) mouse on a side strip → a navigation candidate (no pan / zoom; the button's click activates it);
 *  (b) touch / pen anywhere (strips included) → the swipe / pinch / double-tap path; a strip never activates;
 *  (c) mouse elsewhere → zoom / pan as before. Filmstrip / error events are left alone.
 */
function bindPointer(col) {
  const pointers = new Map();
  let g = null;           // current gesture
  let lastTap = { t: 0, x: 0, y: 0 };
  let raf = 0;

  resetPointer = () => {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    for (const id of pointers.keys()) {
      try { col.releasePointerCapture(id); } catch { /* not captured */ }
    }
    pointers.clear();
    g = null;
    navPress = null;
    lastTap = { t: 0, x: 0, y: 0 };
    if (ui) {
      ui.overlay.removeAttribute('data-dragging');
      ui.overlay.style.removeProperty('--td-lb-drag');
    }
  };

  const dist = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const schedule = (fn) => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; fn(); });
  };
  const clearDrag = () => {
    ui.overlay.removeAttribute('data-dragging');
    ui.overlay.style.removeProperty('--td-lb-drag');
  };

  // A click on the background closes — only when the press also started there (pointer capture retargets the click
  // of a press on the image to the column, which must not close).
  col.addEventListener('click', (e) => {
    const down = lastDownTarget;
    lastDownTarget = null;
    if (!isBackground(e.target)) return;
    if (down && !isBackground(down)) return;
    onBackdropClick();
  });

  col.addEventListener('pointerdown', (e) => {
    if (!session) return;
    lastDownTarget = e.target;
    if (outsideGestures(e.target)) return;
    lastPointerType = e.pointerType || '';
    if (inSideNav(e.target) && e.pointerType === 'mouse') {
      navPress = e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false } : null;
      return; // (a) never starts a pan / zoom
    }
    if (isVideoSlide()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (swipeSettle) return; // v0.36.2: a new gesture waits for the slide out / spring back (buttons still work)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { col.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    if (pointers.size === 2) {
      g = { type: 'pinch', startDist: dist() || 1, startScale: zoom.scale };
      ui.img.style.willChange = 'transform';
      clearDrag();
      clearSwipe(); // a second finger ends a swipe follow
    } else if (pointers.size === 1) {
      g = { type: 'single', kind: e.pointerType, x0: e.clientX, y0: e.clientY, zx: zoom.x, zy: zoom.y,
        moved: false, onImg: e.target === ui.img, pinched: false,
        // v0.36.2: axis lock + velocity samples (x, timeStamp) for the swipe follow
        axis: null, samples: [{ x: e.clientX, t: e.timeStamp }], fx: 0,
        // v0.36.0: a touch / pen gesture starting at the very left / right edge belongs to the browser (back / forward)
        edge: e.pointerType !== 'mouse' && (e.clientX < EDGE_GUARD || e.clientX > document.documentElement.clientWidth - EDGE_GUARD) };
    }
  });

  col.addEventListener('pointermove', (e) => {
    if (!session) return;
    if (navPress && e.pointerId === navPress.id
      && Math.hypot(e.clientX - navPress.x, e.clientY - navPress.y) > MOVE_SLOP) navPress.moved = true;
    if (isVideoSlide()) return;
    if (!pointers.has(e.pointerId) && outsideGestures(e.target)) return;
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Mouse hover-pan while zoomed (no button held).
    if (e.pointerType === 'mouse' && !pointers.size && zoom.scale > 1) {
      const r = viewRect();
      const rx = (e.clientX - r.left) / r.width - 0.5;
      const ry = (e.clientY - r.top) / r.height - 0.5;
      const maxX = Math.max(0, (ui.img.offsetWidth * zoom.scale - r.width) / 2);
      const maxY = Math.max(0, (ui.img.offsetHeight * zoom.scale - r.height) / 2);
      zoom.x = -rx * maxX * 2;
      zoom.y = -ry * maxY * 2;
      clampPan();
      applyZoom();
      return;
    }
    if (!g) return;

    if (g.type === 'pinch' && pointers.size >= 2) {
      const d = dist();
      schedule(() => {
        zoom.scale = Math.max(1, Math.min(MAX_ZOOM, g ? g.startScale * (d / g.startDist) : zoom.scale));
        clampPan();
        applyZoom();
      });
      return;
    }
    if (g.type !== 'single') return;
    const dx = e.clientX - g.x0;
    const dy = e.clientY - g.y0;
    g.samples.push({ x: e.clientX, t: e.timeStamp });
    if (g.samples.length > 16) g.samples.shift();
    if (!g.moved && Math.abs(dx) < MOVE_SLOP && Math.abs(dy) < MOVE_SLOP) return;
    g.moved = true;

    if (zoom.scale > 1) {
      if (e.pointerType === 'mouse') return; // mouse pans by hover, not drag
      schedule(() => {
        if (!g) return;
        zoom.x = g.zx + dx;
        zoom.y = g.zy + dy;
        clampPan();
        applyZoom();
      });
      return;
    }
    if (e.pointerType === 'mouse') return; // swipes are touch/pen gestures
    // v0.36.2 (QĐ 19): the first move past the slop locks the axis; a horizontal one (not from the edge band) moves the
    // media FRAME with the finger (--td-lb-swipe-x, per frame) — one item: a rubber band; reduced motion: no follow.
    if (!g.axis) g.axis = axisLock(dx, dy, MOVE_SLOP) || 'y';
    if (g.axis === 'x') {
      if (g.edge || reducedMotion()) return;
      g.fx = session.items.length < 2 ? rubberBand(dx, viewRect().width) : dx;
      schedule(() => {
        if (!g || g.axis !== 'x' || !ui) return;
        ui.overlay.setAttribute('data-swiping', 'drag');
        ui.overlay.style.setProperty('--td-lb-swipe-x', `${Math.round(g.fx * 10) / 10}px`);
      });
      return;
    }
    // Swipe-down feedback: the stage follows the finger (CSS reads --td-lb-drag; zoom owns img transform).
    if (dy > MOVE_SLOP && dy > Math.abs(dx)) {
      ui.overlay.setAttribute('data-dragging', '');
      ui.overlay.style.setProperty('--td-lb-drag', `${dy}px`);
    } else if (dy <= 0) {
      clearDrag();
    }
  });

  const end = (e) => {
    if (navPress && e.pointerId === navPress.id && e.type === 'pointercancel') navPress.moved = true;
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (!g || !session) { g = null; return; }

    if (g.type === 'pinch') {
      if (pointers.size < 2) {
        if (zoom.scale <= 1.05) { animateZoom(); resetZoom(); } else { ui.img.style.willChange = ''; }
        // A pinch never turns into a swipe/tap: keep a dead single gesture until all fingers lift.
        g = pointers.size ? { type: 'dead' } : null;
      }
      return;
    }
    if (g.type === 'dead') { if (!pointers.size) g = null; return; }

    const gesture = g;
    g = null;
    clearDrag();
    if (raf && gesture.axis === 'x') { cancelAnimationFrame(raf); raf = 0; } // a pending follow frame must not land after the release
    if (e.type === 'pointercancel') { springBack(); return; }
    const dx = e.clientX - gesture.x0;
    const dy = e.clientY - gesture.y0;

    if (!gesture.moved) {
      if (gesture.kind === 'mouse') {
        if (gesture.onImg) toggleZoomAt(e.clientX, e.clientY);
        return;
      }
      const now = performance.now();
      const near = Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 24;
      if (now - lastTap.t < DOUBLE_TAP_MS && near) {
        lastTap = { t: 0, x: 0, y: 0 };
        toggleZoomAt(e.clientX, e.clientY);
      } else {
        lastTap = { t: now, x: e.clientX, y: e.clientY };
      }
      return;
    }
    if (zoom.scale > 1 || gesture.kind === 'mouse') return; // that was a pan
    if (gesture.axis === 'x') {
      if (gesture.edge) return;
      // v0.36.2 (QĐ 20): commit past 25 % of the visible column width, or a flick (> 0.3 px/ms, past the slop, same
      // direction); one item never changes. Physical direction → logical: RTL reverses (a rightward swipe is "next").
      const width = viewRect().width;
      const vx = releaseVelocity(gesture.samples, e.timeStamp);
      const out = session.items.length < 2 ? 'cancel' : swipeOutcome({ dx, vx, width, slop: dragSlop(gesture.kind) });
      if (out === 'cancel') { springBack(); return; }
      const rtl = getComputedStyle(ui.overlay).direction === 'rtl';
      commitSwipe((out === 'next') !== rtl ? 1 : -1, out === 'next' ? -1 : 1, width);
      return;
    }
    if (dy < -SWIPE_SHEET && Math.abs(dy) > Math.abs(dx) && !ui.panel.hidden
      && ui.panel.getAttribute('data-sheet') !== 'open') {
      setSheet(true);
      return;
    }
    if (dy > SWIPE_CLOSE && dy > Math.abs(dx)) {
      closeDown();
    }
  };
  col.addEventListener('pointerup', end);
  col.addEventListener('pointercancel', end);
}

/**
 * prev / next click. In the side strips (v0.24.0) a pointer click activates only for a mouse press that did not move
 * > MOVE_SLOP; a click produced by touch / pen is ignored (those use swipes). Keyboard clicks (detail 0) always work.
 */
function onNavClick(e, dir) {
  const press = navPress;
  navPress = null;
  // v0.36.0: only the full-height side STRIPS (data-nav="side", fine pointer) ignore a touch / pen click (a swipe may start
  // there); the compact 48 px discs (coarse pointer, short, zoomed) and the phone rail are plain buttons — a tap navigates
  const strips = ui && ui.overlay.getAttribute('data-nav') === 'side' && !ui.overlay.hasAttribute('data-zoomed');
  if (ui && strips && e.currentTarget instanceof Element && e.currentTarget.parentElement === ui.nav && e.detail > 0) {
    const type = typeof e.pointerType === 'string' && e.pointerType ? e.pointerType : lastPointerType;
    if (type && type !== 'mouse') return;
    if (press && press.moved) return;
  }
  navigate(dir);
}

function closeDown() {
  const token = session && session.token;
  ui.overlay.setAttribute('data-closing-down', '');
  clearTimeout(timers.closeDown);
  timers.closeDown = setTimeout(() => {
    timers.closeDown = 0;
    if (session && session.token === token) closeViewer(); // closeViewer clears the state
  }, CLOSE_DOWN_MS);
}

/* ------------------------------------------------------------------ v0.36.2: swipe follow (ADR 0019, QĐ 19–21) */

/** A duration token of the overlay in ms (`0.15s` / `150ms`), else `fallback`. */
function cssMs(name, fallback) {
  const raw = ui ? getComputedStyle(ui.overlay).getPropertyValue(name).trim() : '';
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return fallback;
  return raw.endsWith('ms') ? n : n * 1000;
}

/**
 * End any swipe follow / settle at once: cancel the timer, put the frame back at 0 WITHOUT replaying a transition
 * (data-swiping="reset" + a style flush), remove data-swiping and --td-lb-swipe-x. Commit done, spring done, a
 * pointercancel, close, a new session and a navigation by button / key / thumb / API all end here (via
 * resetTransient for the last three) — a navigation during a settle wins, the settle never navigates afterwards.
 */
function clearSwipe() {
  if (swipeSettle) { clearTimeout(swipeSettle.timer); swipeSettle = null; }
  if (!ui) return;
  const o = ui.overlay;
  if (o.hasAttribute('data-swiping')) {
    o.setAttribute('data-swiping', 'reset');
    o.style.removeProperty('--td-lb-swipe-x');
    void getComputedStyle(ui.stage).translate; // applied now, without the stage's translate transition
    o.removeAttribute('data-swiping');
  }
  o.style.removeProperty('--td-lb-swipe-x');
}

/** Hold the settle state for `ms` (+ 50 ms margin, a fixed timer — never transitionend), then finish it. */
function settleSwipe(kind, dir, ms) {
  if (swipeSettle) clearTimeout(swipeSettle.timer);
  const token = renderToken;
  const sess = session;
  const timer = setTimeout(() => {
    if (!swipeSettle || swipeSettle.timer !== timer) return;
    const live = session === sess && renderToken === token && lifecycle === 'open';
    if (kind === 'out' && live) {
      // the outgoing image vanishes where it is (off to the side) before the frame returns to 0 for the next one
      ui.overlay.setAttribute('data-swiping', 'reset');
      ui.img.setAttribute('data-loading', '');
      void getComputedStyle(ui.img).opacity;
      clearSwipe();
      navigate(dir);
      return;
    }
    clearSwipe();
  }, ms + 50);
  swipeSettle = { kind, dir, token, session: sess, timer };
}

/** Released without a commit (or cancelled): the frame springs back to 0. */
function springBack() {
  if (!ui || !ui.overlay.hasAttribute('data-swiping') || reducedMotion()) { clearSwipe(); return; }
  ui.overlay.setAttribute('data-swiping', 'back');
  ui.overlay.style.removeProperty('--td-lb-swipe-x');
  settleSwipe('back', 0, cssMs('--td-lb-dur', 240));
}

/** A committed swipe: the frame slides on out of the stage (physical `sign`), then `navigate(dir)`. */
function commitSwipe(dir, sign, width) {
  if (!ui || !ui.overlay.hasAttribute('data-swiping') || reducedMotion()) { clearSwipe(); navigate(dir); return; }
  ui.overlay.setAttribute('data-swiping', 'out');
  ui.overlay.style.setProperty('--td-lb-swipe-x', `${Math.round(sign * width)}px`);
  settleSwipe('out', dir, cssMs('--td-lb-dur-fast', 150));
}

/** Drop every transient interaction state (pointer, sheet swipe, zoom animation, swipe-close). */
function resetTransient() {
  clearSwipe();
  resetPointer();
  resetPanelSwipe();
  clearTimeout(timers.zoom);
  clearTimeout(timers.closeDown);
  timers.zoom = 0;
  timers.closeDown = 0;
  if (ui) {
    ui.img.removeAttribute('data-zoom-anim');
    ui.overlay.removeAttribute('data-closing-down');
  }
}

/* ------------------------------------------------------------------ keyboard / focus */

function isForeign() {
  try { return !!session.opts.isForeignLayerOpen(); } catch { return false; }
}

/** Escape (via the layer dispatcher: only while the lightbox is the top keyboard boundary). */
function onLayerEscape(e) {
  if (lifecycle !== 'open' || !session || isForeign()) return false; // the layer on top owns the keyboard
  if (e.defaultPrevented) return false;
  if (e.target instanceof Node && ui.videoMount.contains(e.target)) return false; // media keys belong to the player
  closeViewer();
  return true;
}

/** Tab ALWAYS stays in the dialog (plus toasts), unless a site-declared foreign layer is on top. */
function onLayerTab(e) {
  if (lifecycle !== 'open' || !session || isForeign()) return 'pass';
  return trapTab(e, ui.overlay, LIGHTBOX_LAYER);
}

function onKeydown(e) {
  if (lifecycle !== 'open' || !session) return;
  if (isForeign()) return; // the layer on top owns the keyboard
  if (e.key === 'Tab' || e.key === 'Escape') return; // routed by the layer dispatcher (onLayerTab/onLayerEscape)
  if (e.defaultPrevented) return;
  if (e.target instanceof Node && ui.videoMount.contains(e.target)) return; // media keys belong to the player
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // RTL (v0.24.0): <- is "next" (the arrows follow the reading direction, like the side strips).
  const rtl = getComputedStyle(ui.overlay).direction === 'rtl';
  if (e.key === 'ArrowLeft') { e.preventDefault(); navigate(rtl ? 1 : -1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); navigate(rtl ? -1 : 1); }
  else if (e.key === 'f' || e.key === 'F') {
    if (!ui.fsBtn.hidden) { e.preventDefault(); toggleFullscreen(); }
  }
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (ui.overlay.requestFullscreen) ui.overlay.requestFullscreen().catch(() => {});
  } else if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

function onBackdropClick() {
  if (session && session.opts.closeOnBackdrop !== false) closeViewer();
}

/* ------------------------------------------------------------------ slides */

function isVideoSlide() {
  return !!(session && session.isVideo);
}

function destroyPlayer() {
  if (!session) return;
  if (session.videoAbort) { session.videoAbort.abort(); session.videoAbort = null; }
  if (session.player) { safeDestroy(session.player); session.player = null; }
  if (ui) { ui.videoMount.replaceChildren(); ui.videoMount.hidden = true; }
}

function showImage(src, item, token) {
  const { img, spinner } = ui;
  hideError();
  img.hidden = false;
  img.setAttribute('data-loading', '');
  spinner.hidden = true;
  // v0.114.0 (QĐ1/QĐ2/QĐ4): the image path is the only one that turns the fill layout on; the frame is sized from
  // item.width/height (if any) until this slide's own preload reports its intrinsic size
  clearFit();
  if (session.fit === 'fill') {
    ui.overlay.setAttribute('data-fit-active', '');
    session.fitDims = item.width && item.height ? { w: item.width, h: item.height } : null;
    fitImage();
  }
  const spinTimer = setTimeout(() => { if (token === renderToken) spinner.hidden = false; }, 1000);
  const finish = (ok, pre) => {
    clearTimeout(spinTimer);
    if (token !== renderToken) return; // slide changed meanwhile
    if (ok && session.fit === 'fill' && pre && pre.naturalWidth > 0 && pre.naturalHeight > 0) {
      session.fitDims = { w: pre.naturalWidth, h: pre.naturalHeight }; // the intrinsic size always wins
      fitImage(); // before the image is revealed
    }
    spinner.hidden = true;
    img.removeAttribute('data-loading');
    if (ok) {
      applyResponsive(img, item, true);
      img.src = src;
      img.alt = item.alt || '';
      startSlide(token);       // N5: the new image is displayable now
      preloadAdjacent(token);  // N2
      return;
    }
    clearImgSource(img);
    img.hidden = true;
    clearFit();              // v0.114.0: the error block is laid out as with contain
    showError();             // N3 (was: an empty frame)
    startSlide(token);
  };
  // v0.95.0 (§6.2): a request for this src still in flight (a preload, or the main load of a slide passed by) is taken
  // over — no duplicate request. A speculative one (no Referer) that fails gets ONE retry with a normal main load
  // (an anti-hotlink CDN may refuse a request without Referer); a second failure is the error state.
  const rec = session.preloads.get(loadKey(src, item));
  if (rec && rec.state === 'loading') {
    rec.owner = 'main';
    rec.onSettle = (ok) => {
      if (ok || !rec.speculative) { finish(ok, rec.image); return; }
      if (token !== renderToken) { clearTimeout(spinTimer); return; }
      loadMain(src, item, finish);
    };
    return;
  }
  loadMain(src, item, finish);
}

/**
 * v0.95.0 (§6.2): one record per Image in flight (preloads AND main loads), keyed by src in `session.preloads`.
 * The handlers are set ONCE here and only mark the state, then call `rec.onSettle` (the display logic of the slide
 * that currently owns it) — so a record handed between owners is always marked done / error correctly.
 * @param {string} src
 * @param {'preload'|'main'} owner
 * @param {boolean} speculative true for a preload (no Referer)
 */
function track(src, owner, speculative, item) {
  const key = loadKey(src, item);
  const image = new Image();
  if (speculative) image.referrerPolicy = 'no-referrer';
  applyResponsive(image, item, false); // K5: before src, so the browser picks the same candidate as the displayed <img>
  const rec = { src, key, image, state: 'loading', owner, speculative, onSettle: null };
  const settle = (ok) => {
    rec.state = ok ? 'done' : 'error';
    const fn = rec.onSettle;
    rec.onSettle = null;
    if (fn) fn(ok);
  };
  image.onload = () => settle(true);
  image.onerror = () => settle(false);
  session.preloads.set(key, rec);
  return rec;
}

/** A main load (default Referer, like before v0.95.0): a new Image whose settle runs `onSettle`. */
function loadMain(src, item, onSettle) {
  const rec = track(src, 'main', false, item);
  rec.onSettle = (ok) => onSettle(ok, rec.image); // v0.114.0: + the Image itself (its intrinsic size)
  rec.image.src = src;
}

/* ------------------------------------------------------------------ v0.24.0 N3: error state */

function showError() {
  const { error, errorText, retryBtn, errorNextBtn } = ui;
  const labels = session.labels;
  error.hidden = false;
  errorText.textContent = labels.loadError; // set after un-hiding → announced by the alert region
  retryBtn.textContent = labels.retry;
  errorNextBtn.textContent = labels.next;
  errorNextBtn.hidden = session.items.length < 2;
  const a = document.activeElement;
  if (!a || a === document.body || a === ui.overlay || ui.stage.contains(a)) retryBtn.focus({ preventScroll: true });
}

function hideError() {
  if (!ui || ui.error.hidden) return;
  const hadFocus = ui.error.contains(document.activeElement);
  ui.error.hidden = true;
  if (hadFocus && lifecycle === 'open') ui.overlay.focus({ preventScroll: true });
}

/** Retry: the same src under a new render token (no slide). */
function retryImage() {
  if (!session || lifecycle !== 'open') return;
  const item = session.items[session.index];
  const src = item.type === 'video' ? item.poster : item.src;
  if (!src) return;
  session.slideDir = 0;
  showImage(src, item, ++renderToken);
}

/* ------------------------------------------------------------------ v0.24.0 N2: adjacent preload */

/** K5: cancel an in-flight Image (a leftover srcset would keep it loading). */
function cancelImage(image) {
  image.onload = null;
  image.onerror = null;
  if (image.srcset) image.srcset = '';
  image.src = '';
}

/** Drop every request of the session (close / session replacement): in-flight ones are cancelled. */
function cancelPreloads() {
  if (!session || !session.preloads) return;
  for (const rec of session.preloads.values()) {
    rec.onSettle = null;
    cancelImage(rec.image);
  }
  session.preloads.clear();
}

/** Save-Data on (v0.24.0): no speculative request at all. */
function saveDataOn() {
  try { return !!(navigator.connection && navigator.connection.saveData); } catch { return false; }
}

/**
 * v0.95.0 SEC (§6.4): may this (already `isAllowedUrl`-approved) image be fetched speculatively? Same origin always;
 * another origin only with `'all'` / `allowCrossOrigin: true`, or when the `allowCrossOrigin(url, item)` hook says so
 * (a throw → no, never logged: the URL may be signed). It only narrows `'all'`, never widens the display policy.
 */
function preloadAllowed(it) {
  // K5: every srcset candidate is a speculative request too → the same gate for each URL (canonical already)
  const urls = [it.src];
  if (it.srcset) for (const c of parseSrcset(it.srcset)) urls.push(c.url);
  const cross = session.preload && session.preload.cross;
  return urls.every((url) => {
    if (sameOrigin(url)) return true;
    if (cross === 'all') return true;
    if (typeof cross !== 'function') return false;
    try { return !!cross(url, { ...it }); } catch { return false; }
  });
}

/** The items to preload around the current position, nearest first (+1, −1, +2, …), gates applied; one per load key. */
function preloadItems() {
  const cfg = session.preload;
  const n = session.items.length;
  if (!cfg || n < 2 || saveDataOn()) return [];
  const out = [];
  for (const i of preloadWindow(session.index, n, cfg.ahead, cfg.behind)) {
    const it = session.items[i];
    if (!it || it.type !== 'image' || !it.src || out.some((o) => loadKey(o.src, o) === loadKey(it.src, it))) continue;
    if (preloadAllowed(it)) out.push(it);
  }
  return out;
}


/**
 * v0.95.0 (§6.2, D7 / D13): on every slide change, cancel the requests still in flight that left the window (the
 * current src + the preload targets) — fast swiping no longer leaves old neighbours / passed main loads downloading.
 * An in-flight main load of a slide passed by that is still in the window becomes a preload (kept, not re-requested).
 * Finished records are kept for the whole session (never requested again).
 */
function prunePreloads() {
  if (!session || !session.preloads.size) return;
  const item = session.items[session.index];
  const keep = new Set(preloadItems().map((it) => loadKey(it.src, it)));
  const cur = item.type === 'video' ? item.poster : item.src;
  if (cur) keep.add(loadKey(cur, item));
  for (const [key, rec] of session.preloads) {
    if (rec.state !== 'loading') continue;
    if (keep.has(key)) {
      if (rec.owner === 'main') { rec.owner = 'preload'; rec.onSettle = null; }
      continue;
    }
    rec.onSettle = null;
    cancelImage(rec.image);
    session.preloads.delete(key);
  }
}

/**
 * After the current image loaded: fetch the images of the preload window (default ±1, wrapping; v0.95.0 `{ ahead,
 * behind }`) so the next step is instant. Records are keyed by the stable (canonical) source string; a finished one is
 * never requested again in the session. Speculative requests carry no Referer; cross-origin ones only with
 * `preload: 'all'` or `allowCrossOrigin`.
 */
function preloadAdjacent(token) {
  if (!session || token !== renderToken) return;
  for (const it of preloadItems()) {
    if (session.preloads.has(loadKey(it.src, it))) continue;
    track(it.src, 'preload', true, it).image.src = it.src;
  }
}

/* ------------------------------------------------------------------ v0.24.0 N5: slide */

let slideRaf = 0;

function clearSlide() {
  if (slideRaf) { cancelAnimationFrame(slideRaf); slideRaf = 0; }
  if (ui) ui.stage.removeAttribute('data-slide');
}

function reducedMotion() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/** Start the slide for the CURRENT token only (old tokens never animate; a new start drops the pending one). */
function startSlide(token) {
  clearSlide();
  if (!session || token !== renderToken || !session.slideDir || reducedMotion()) return;
  ui.stage.setAttribute('data-slide', session.slideDir > 0 ? 'next' : 'prev');
  slideRaf = requestAnimationFrame(() => {
    slideRaf = requestAnimationFrame(() => { slideRaf = 0; ui.stage.removeAttribute('data-slide'); });
  });
}

/** Sign of the shortest step from `from` to `to` in a wrapping gallery of n (0 = same). */
function shortestDir(from, to, n) {
  let d = to - from;
  if (!d) return 0;
  if (Math.abs(d) > n / 2) d -= Math.sign(d) * n;
  return Math.sign(d);
}

/* ------------------------------------------------------------------ v0.24.0 N1: nav mode */

let navResize = null;
let navMq = null;
let navRaf = 0;

function scheduleNavSync() {
  if (navRaf) return;
  navRaf = requestAnimationFrame(() => { navRaf = 0; syncNavMode(); });
}

function fineMq() {
  if (!navMq && typeof matchMedia === 'function') navMq = matchMedia(FINE_POINTER);
  return navMq;
}

function navModeFor() {
  const mq = fineMq();
  if (!session || session.items.length < 2) return 'toolbar';
  // v0.36.0 (revised, owner + Codex think-about): phones (< 480) → the persistent bottom rail; a coarse pointer
  // from 480, and the short landscape band, → persistent 48 px side discs inset from the edges (never the top toolbar)
  if (matchesBelow('sm')) return 'rail';
  if (isCoarsePointer() || isShort()) return 'side-compact';
  if (!mq || !mq.matches) return 'toolbar';
  if (!isVideoSlide()) return 'side';
  const colW = ui.nav.getBoundingClientRect().width || ui.col.getBoundingClientRect().width;
  const playerW = ui.videoMount.getBoundingClientRect().width;
  return colW - playerW >= 2 * (NAV_DISC + NAV_DISC_GAP) ? 'side-compact' : 'toolbar';
}

/** side / side-compact → prev / next live in the nav mount; toolbar → back in the toolbar (before fullscreen). */
function syncNavMode() {
  if (!ui || !session || lifecycle !== 'open') return;
  const mode = navModeFor();
  if (ui.overlay.getAttribute('data-nav') !== mode) ui.overlay.setAttribute('data-nav', mode);
  ui.rail.hidden = mode !== 'rail';
  // the counter (ONE polite live region) lives in the rail between ‹ and › in rail mode, else in the lead after "back"
  const counterHome = mode === 'rail' ? ui.rail : ui.lead;
  const home = mode === 'toolbar' ? ui.toolbar : mode === 'rail' ? ui.rail : ui.nav;
  if (ui.prevBtn.parentElement === home && ui.counter.parentElement === counterHome) return;
  const active = document.activeElement;
  if (mode === 'toolbar') {
    ui.toolbar.insertBefore(ui.prevBtn, ui.fsBtn);
    ui.toolbar.insertBefore(ui.nextBtn, ui.fsBtn);
  } else if (mode === 'rail') {
    ui.rail.append(ui.prevBtn, ui.counter, ui.nextBtn);
  } else {
    ui.nav.append(ui.prevBtn, ui.nextBtn);
  }
  if (mode !== 'rail' && ui.counter.parentElement !== ui.lead) ui.lead.appendChild(ui.counter);
  if (active === ui.prevBtn || active === ui.nextBtn) active.focus({ preventScroll: true }); // a move drops focus
}

function startNavWatch() {
  window.addEventListener('resize', scheduleNavSync);
  const mq = fineMq();
  if (mq && mq.addEventListener) mq.addEventListener('change', scheduleNavSync);
  if (navResize) navResize.observe(ui.videoMount);
}

function stopNavWatch() {
  window.removeEventListener('resize', scheduleNavSync);
  if (navMq && navMq.removeEventListener) navMq.removeEventListener('change', scheduleNavSync);
  if (navResize) navResize.disconnect();
  if (navRaf) { cancelAnimationFrame(navRaf); navRaf = 0; }
}

/* ------------------------------------------------------------------ v0.24.0 N4: filmstrip */

function wantsFilmstrip(opt, n) {
  if (n < 2) return false;
  if (opt === true) return true;
  if (opt === 'auto') return n >= FILMSTRIP_AUTO;
  return false;
}

function thumbLabel(i) {
  let s = '';
  try { s = session.labels.thumb(i + 1); } catch { s = ''; }
  return typeof s === 'string' && s ? s : DEFAULT_LABELS.thumb(i + 1);
}

/** Build the strip for this session (or hide it). The caption becomes its own row of the column while it is shown. */
function mountFilmstrip() {
  const { filmstrip, overlay, caption, col, panel } = ui;
  const on = session.filmstrip;
  const thumbs = [];
  if (on) {
    session.items.forEach((item, i) => {
      const b = h('button', { type: 'button', class: 'td-lightbox__thumb', 'data-index': String(i), 'aria-label': thumbLabel(i) });
      const url = item.thumb || (item.type === 'video' ? item.poster : item.src);
      const play = () => h('span', { class: 'td-lightbox__thumb-play', 'aria-hidden': 'true' });
      if (url) {
        const im = h('img', { alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' });
        im.src = url;
        b.appendChild(im);
        if (item.type === 'video') b.appendChild(play());
      } else {
        b.appendChild(h('span', { class: 'td-lightbox__thumb-ph' }, [play()]));
      }
      if (item.type === 'video') b.setAttribute('data-video', '');
      thumbs.push(b);
    });
  }
  filmstrip.replaceChildren(...thumbs);
  filmstrip.hidden = !on;
  overlay.toggleAttribute('data-filmstrip', on);
  if (on) col.insertBefore(caption, filmstrip);
  else if (caption.parentElement !== overlay) overlay.insertBefore(caption, panel);
}

function syncFilmstrip() {
  if (!session.filmstrip) return;
  let cur = null;
  for (const b of ui.filmstrip.children) {
    const on = Number(b.getAttribute('data-index')) === session.index;
    if (on) { b.setAttribute('aria-current', 'true'); cur = b; } else b.removeAttribute('aria-current');
  }
  if (cur) {
    try {
      cur.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    } catch { /* old engines */ }
  }
}

function onThumbClick(e) {
  const b = e.target instanceof Element ? e.target.closest('.td-lightbox__thumb') : null;
  if (!b || !session || lifecycle !== 'open') return;
  goToIndex(Number(b.getAttribute('data-index')));
}

/** goTo / thumbnail: direction = the shortest wrapped path. */
function goToIndex(i) {
  if (!session || lifecycle !== 'open' || !Number.isFinite(i)) return;
  const n = session.items.length;
  const to = Math.max(0, Math.min(n - 1, Math.floor(i)));
  show(to, shortestDir(session.index, to, n));
}

function showVideo(item, token) {
  const { videoMount, img, spinner } = ui;
  clearFit(); // v0.114.0: fill applies to images only
  img.hidden = true;
  clearImgSource(img);
  spinner.hidden = true;
  videoMount.hidden = false;
  const abort = new AbortController();
  session.videoAbort = abort;
  const hook = typeof session.opts.video === 'function' ? session.opts.video : defaultVideo;

  const fallback = () => {
    if (token !== renderToken) return;
    videoMount.replaceChildren();
    videoMount.hidden = true;
    session.isVideo = false;
    syncNavMode();
    if (item.poster) showImage(item.poster, item, token);
  };
  const accept = (player) => {
    if (token !== renderToken || abort.signal.aborted) { safeDestroy(player); return; }
    if (!player || typeof player.destroy !== 'function') { safeDestroy(player); fallback(); return; }
    session.player = player;
    syncNavMode(); // N1: the player's real width decides side-compact vs toolbar
    startSlide(token); // N5: mounted
  };
  let res;
  try {
    res = hook({ ...item }, videoMount, { signal: abort.signal });
  } catch (err) {
    console.error('td-lightbox video hook', err);
    fallback();
    return;
  }
  if (res && typeof res.then === 'function') {
    res.then(accept, (err) => { console.error('td-lightbox video hook', err); fallback(); });
  } else {
    accept(res);
  }
}

function show(idx, dir = 0) {
  const n = session.items.length;
  session.index = ((idx % n) + n) % n;
  session.slideDir = dir;
  const item = session.items[session.index];
  closeDownloadMenu(); // its items/policy belong to the previous slide
  resetTransient();
  destroyPlayer();
  resetZoom();
  clearSlide();
  hideError();
  clearFit(); // v0.114.0: never a size of the previous slide
  const token = ++renderToken;
  prunePreloads(); // v0.95.0: cancel in-flight requests that left the window

  ui.counter.textContent = n > 1 ? session.labels.counter(session.index + 1, n) : '';
  ui.caption.textContent = item.caption || '';
  ui.caption.hidden = !item.caption;

  session.isVideo = item.type === 'video' && !!item.src;
  if (session.isVideo) {
    showVideo(item, token);
  } else {
    ui.videoMount.hidden = true;
    const src = item.type === 'video' ? item.poster : item.src;
    if (src) showImage(src, item, token);
    else { ui.img.hidden = true; clearImgSource(ui.img); }
  }

  const ctx = ctxOf();
  syncDownloads(item, ctx);
  syncPanel(ctx);
  syncExtras(ctx);
  syncFilmstrip();
  syncNavMode();
  emit('td-lightbox-change', detailOf());
}

/** Hide both download controls and forget the variants. */
function hideDownloads() {
  ui.dlBtn.removeAttribute('href');
  ui.dlBtn.removeAttribute('download');
  ui.dlBtn.hidden = true;
  ui.dlMenuBtn.hidden = true;
  session.downloads = [];
}

/** One plain download link. `name` ('' → from the URL) is sanitised. */
function showDownloadLink(url, name) {
  ui.dlBtn.href = url;
  ui.dlBtn.setAttribute('download', sanitizeDownloadName(name) || sanitizeDownloadName(fileNameOf(url)) || 'image');
  ui.dlBtn.hidden = false;
}

/**
 * Validate the `downloads(item, ctx)` result (E6): a throwing hook / non-array → []; entries need a string `url` that
 * passes the lightbox policy with the item being viewed. Returns [{ label, url, filename }] (filename '' = none).
 */
function downloadVariants(item, ctx) {
  let raw;
  try { raw = session.opts.downloads({ ...item }, ctx); } catch { raw = null; }
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const v of raw) {
    if (!v || typeof v !== 'object') continue;
    const url = allowed(v.url, item, session.isAllowedUrl);
    if (!url) continue;
    const filename = typeof v.filename === 'string' ? sanitizeDownloadName(v.filename) : '';
    const label = typeof v.label === 'string' && v.label.trim() ? v.label : filename || fileNameOf(url);
    out.push({ label, url, filename });
  }
  return out;
}

/**
 * Download controls for the current slide: `downloads` (wins) → 0 hidden / 1 link / ≥ 2 menu; else `download` (one
 * URL) or the same-origin image default.
 */
function syncDownloads(item, ctx) {
  hideDownloads();
  if (typeof session.opts.downloads === 'function') {
    const list = downloadVariants(item, ctx);
    if (list.length === 1) showDownloadLink(list[0].url, list[0].filename);
    else if (list.length > 1) {
      session.downloads = list;
      ui.dlMenuBtn.hidden = false;
    }
    return;
  }
  let dl = '';
  if (typeof session.opts.download === 'function') {
    try { dl = session.opts.download({ ...item }, ctx) || ''; } catch { dl = ''; }
  } else if (item.type === 'image' && sameOrigin(item.src)) {
    dl = item.src;
  }
  dl = allowed(dl, item, session.isAllowedUrl);
  if (dl) {
    ui.dlBtn.href = dl;
    ui.dlBtn.setAttribute('download', fileNameOf(dl));
    ui.dlBtn.hidden = false;
  }
}

/** TdMenu items for the download menu button (lazy: read at open). */
function downloadMenuItems() {
  if (!session || lifecycle !== 'open' || !session.downloads.length) return null;
  return session.downloads.map((d) => ({ label: d.label, href: d.url, download: d.filename || true }));
}

/** The menu's URL policy = the lightbox's `isAllowedUrl(url, item)` with the item being viewed. */
function downloadMenuPolicy(url) {
  if (!session || lifecycle !== 'open') return false;
  return !!allowed(url, session.items[session.index], session.isAllowedUrl);
}

/** Close the download / "Thêm" menu when it is open (slide change / lightbox close); drops an open still loading. */
function closeDownloadMenu() {
  menuPending = null;
  if (ui && menuMod && (menuMod.TdMenu.isOpen(ui.dlMenuBtn) || menuMod.TdMenu.isOpen(ui.moreBtn))) menuMod.TdMenu.close();
}

/* ------------------------------------------------------------------ v0.147.0 (K3): lazy menus */

/** The td-menu module once loaded (null before: no lightbox menu can be open then). */
let menuMod = null;
/** @type {Promise<void>|null} the import in flight / done (reset after a failure so a later use retries) */
let menuLoad = null;
let menuWarned = false;
/** @type {{ trigger: HTMLElement, focus: 'first'|'last', viewer: object }|null} the open asked for while loading */
let menuPending = null;
/** @type {(() => void)|null} removes the pre-load listeners */
let lazyMenuOff = null;
let menuTriggerSeq = 0;

/** The two lightbox menus: trigger, lazy items, TdMenu options (unchanged from the former static bind). */
function menuSpecs() {
  return [
    [ui.dlMenuBtn, downloadMenuItems, { align: 'end', isAllowedUrl: downloadMenuPolicy, dismiss: 'swallow' }],
    [ui.moreBtn, overflowMenuItems, { align: 'end', dismiss: 'swallow' }],
  ];
}

function bindMenus(mod) {
  for (const [trigger, items, opts] of menuSpecs()) mod.TdMenu.bind(trigger, items, opts);
}

/**
 * Before td-menu.js loads: the trigger ARIA TdMenu.bind() sets (id, aria-haspopup="menu", aria-expanded="false") and
 * the same activations — click (Enter / Space) → focus on the first item, ArrowDown / ArrowUp → first / last. The first
 * activation imports the module, binds both triggers for real and opens the asked-for menu.
 */
function bindLazyMenus() {
  if (menuMod) {
    bindMenus(menuMod);
    return;
  }
  const offs = [];
  for (const [trigger] of menuSpecs()) {
    if (!trigger.id) trigger.id = `td-lightbox-menu-trigger-${++menuTriggerSeq}`; // aria-labelledby of the menu
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    const onClick = (e) => {
      e.preventDefault();
      requestMenu(trigger, 'first', true);
    };
    const onKeydown = (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      requestMenu(trigger, e.key === 'ArrowUp' ? 'last' : 'first', false);
    };
    trigger.addEventListener('click', onClick);
    trigger.addEventListener('keydown', onKeydown);
    offs.push(() => {
      trigger.removeEventListener('click', onClick);
      trigger.removeEventListener('keydown', onKeydown);
    });
  }
  lazyMenuOff = () => { for (const off of offs) off(); };
}

/** An activation before the module is in: remember it (a second click on the same trigger toggles it off) and load. */
function requestMenu(trigger, focus, toggle) {
  if (menuMod || lifecycle !== 'open' || !viewer) return;
  if (menuPending && menuPending.trigger === trigger) {
    if (toggle) menuPending = null;
    return;
  }
  menuPending = { trigger, focus, viewer };
  loadMenu();
}

function loadMenu() {
  if (menuLoad) return menuLoad;
  menuLoad = import('./td-menu.js').then((mod) => {
    menuMod = mod;
    if (lazyMenuOff) { lazyMenuOff(); lazyMenuOff = null; }
    if (ui) bindMenus(mod);
    const p = menuPending;
    menuPending = null;
    // not for a lightbox closed (or closed + reopened) meanwhile; a slide change / hidden "Thêm" cleared it already
    if (!p || !ui || lifecycle !== 'open' || viewer !== p.viewer || p.viewer.closed) return;
    if (p.trigger.hidden || !p.trigger.isConnected) return;
    const spec = menuSpecs().find(([t]) => t === p.trigger);
    if (spec) mod.TdMenu.open(p.trigger, spec[1], { ...spec[2], focus: p.focus });
  }, (err) => {
    menuLoad = null; // a later activation retries
    menuPending = null;
    if (!menuWarned) {
      menuWarned = true;
      console.warn('TdLightbox: the menu module (td-menu.js) failed to load', err);
    }
  });
  return menuLoad;
}

function navigate(dir) {
  if (!session || lifecycle !== 'open' || session.items.length < 2) return;
  show(session.index + dir, Math.sign(dir));
}

/* ------------------------------------------------------------------ open / close */

function makeHandle(token) {
  const alive = () => !!session && session.token === token && lifecycle === 'open';
  return {
    token,
    get isOpen() { return alive(); },
    get index() { return alive() ? session.index : -1; },
    get count() { return alive() ? session.items.length : 0; },
    next() { if (alive()) navigate(1); },
    prev() { if (alive()) navigate(-1); },
    goTo(i) {
      if (alive() && Number.isFinite(i)) goToIndex(i);
    },
    close() { if (alive()) closeViewer(); },
    /** Switch the panel while open (dwp setViewerMode + setSidePanel): false | true | (ctx) => Element|null. */
    setPanel(panel) {
      if (!alive()) return;
      const wasOn = !ui.panel.hidden;
      session.opts = { ...session.opts, panel };
      syncPanel(ctxOf());
      if (!wasOn) setSheet(false); // re-enabled → starts closed
    },
    /** Re-run the current panel renderer (its data changed). */
    refreshPanel() { if (alive()) syncPanel(ctxOf()); },
    /** v0.114.0 (QĐ6): open / close the info sheet (< 1024 px; overlay and stack). No panel → no-op. */
    setSheet(open) {
      if (!alive() || ui.panel.hidden) return;
      setSheet(!!open);
    },
    /** v0.114.0: true while the sheet is open (false without a panel or on a dead handle). */
    get sheetOpen() {
      return alive() && !ui.panel.hidden && ui.panel.getAttribute('data-sheet') === 'open';
    },
    /** v0.96.0: re-run `visible` + `pressed` of the toolbar buttons now (their state changed outside onClick). */
    refreshToolbar() { if (alive()) syncExtras(ctxOf()); },
    /** Add a toolbar button while open (same id → replaces it). Returns remove(). */
    addToolbarButton(spec) {
      if (!alive() || !spec || typeof spec.id !== 'string' || !spec.id) return () => {};
      removeExtra(spec.id);
      const b = addExtra(spec);
      if (!b) return () => {};
      syncExtras(ctxOf());
      const id = spec.id;
      return () => { if (alive()) removeExtra(id, b); };
    },
    removeToolbarButton(id) { if (alive() && typeof id === 'string') removeExtra(id); },
  };
}

/**
 * Open the viewer.
 * @param {Array<TdLightboxItem|string>} items
 * @param {object} [options] see docs/components/lightbox.md
 * @returns {ReturnType<typeof makeHandle>|null}
 */
function openViewer(items, options = {}) {
  if (typeof document === 'undefined') return null;
  const opts = options && typeof options === 'object' ? options : {};
  const isAllowedUrl = typeof opts.isAllowedUrl === 'function' ? opts.isAllowedUrl : defaultIsAllowedUrl;
  const list = (Array.isArray(items) ? items : [items])
    .map((raw) => normalizeItem(raw, isAllowedUrl))
    .filter(Boolean);
  if (!list.length) return null;
  ensurePressStates(document); // v0.36.2 (ADR 0019)

  build();
  if (session) { destroyPlayer(); cancelPreloads(); }
  const token = ++tokenSeq;
  const idx = Number.isFinite(opts.index) ? Math.max(0, Math.min(list.length - 1, Math.floor(opts.index))) : 0;
  session = {
    token,
    items: list,
    index: idx,
    opts: {
      ...opts,
      isForeignLayerOpen: typeof opts.isForeignLayerOpen === 'function' ? opts.isForeignLayerOpen : isForeignLayerOpenDefault,
    },
    isAllowedUrl,
    downloads: [],
    labels: mergeLabels(opts.labels),
    player: null,
    videoAbort: null,
    isVideo: false,
    slideDir: 0,
    preload: normalizePreload(opts.preload), // v0.95.0: false | { ahead, behind, cross }
    // src → { src, image, state, owner, speculative, onSettle } — every Image in flight (preload + main, v0.95.0)
    preloads: new Map(),
    filmstrip: wantsFilmstrip(opts.filmstrip, list.length),
    fit: normalizeFit(opts.fit),       // v0.114.0 (QĐ1)
    fitDims: null,                     // v0.114.0: { w, h } of the current image slide, or null
    sheet: normalizeSheet(opts.sheet), // v0.114.0 (QĐ5)
    handle: null,
    warned: new Set(), // v0.96.0: toolbar warnOnce keys (`id\0kind`) — per open, survives replacing a button
    groupEl: typeof Element !== 'undefined' && opts.groupEl instanceof Element ? opts.groupEl : null,
  };
  session.handle = makeHandle(token);
  applyLabels(session.labels);
  mountToolbar(opts.toolbar);
  setSheet(false);
  if (session.fit === 'fill') ui.overlay.setAttribute('data-fit', 'fill'); // v0.114.0: the session's intent
  else ui.overlay.removeAttribute('data-fit');

  const many = list.length > 1;
  ui.prevBtn.hidden = !many;
  ui.nextBtn.hidden = !many;
  ui.counter.hidden = !many;
  ui.fsBtn.hidden = !document.fullscreenEnabled;
  syncOverflow();
  mountFilmstrip();

  if (lifecycle !== 'open') {
    // The singleton <img> still holds the previous session's image (kept on close so the fade-out shows it). A fresh
    // open must not paint it while the new one loads (the old frame used to fade out over the new open) → drop it now.
    clearImgSource(ui.img);
    ui.img.alt = '';
    clearFocusHandoff(ui.overlay);
    viewer = {
      savedFocus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      releaseScroll: lockScroll(),
      releaseColor: holdGutterColor(ui.backdrop), // v0.91.0: gutter strip follows the scrim (--td-lb-backdrop)
      layer: registerLayer({ // blocking inert lease + keyboard boundary (shared with other overlays)
        layer: LIGHTBOX_LAYER, element: ui.overlay, blocking: true, onEscape: onLayerEscape, onTab: onLayerTab,
      }),
      hist: { state: 'none', closed: false },
      closed: false,
    };
    lifecycle = 'open';
    document.addEventListener('keydown', onKeydown);
    startNavWatch();
    histPush(viewer.hist, resolveHistoryAdapter(opts.history), token);
  }
  syncFitWatch(); // v0.114.0: after lifecycle = 'open' (a re-entrant open may switch fill ↔ contain)

  show(session.index);
  const openToken = token;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (lifecycle !== 'open' || !session || session.token !== openToken) return;
    ui.overlay.setAttribute('data-state', 'open');
    // An image error before the viewer was visible could not focus Retry yet (v0.24.0 N3) → it takes focus now.
    if (!ui.overlay.contains(document.activeElement)) (ui.error.hidden ? ui.overlay : ui.retryBtn).focus({ preventScroll: true });
  }));
  emit('td-lightbox-open', detailOf());
  return session.handle;
}

function closeViewer() {
  if (!ui || lifecycle !== 'open' || !session || !viewer) return; // idempotent
  closeDownloadMenu(); // first: focus held by the menu returns to its button (inside the dialog) → restored below
  lifecycle = 'closed';
  const v = viewer;
  v.closed = true;
  v.hist.closed = true;
  const focused = document.activeElement;
  const focusWasHere = !focused || focused === document.body || ui.overlay.contains(focused)
    || floatingContains(ui.overlay, focused); // v0.21.1 F2b: focus in a popup opened from the viewer (panel dropdown)
  coverFloatingIn(ui.overlay); // …those popups close now, with the viewer
  // Where focus goes back to, recorded for a higher layer that holds focus now (loading / a modal) — D10 hand-off.
  setFocusHandoff(ui.overlay, followFocusHandoff(v.savedFocus));

  ui.overlay.removeAttribute('data-state');
  ui.overlay.removeAttribute('data-dragging');
  ui.overlay.removeAttribute('data-closing-down');
  ui.overlay.style.removeProperty('--td-lb-drag');
  setSheet(false);
  resetTransient();
  destroyPlayer();
  unmountToolbar();
  renderToken += 1; // invalidate pending preloads / video resolutions
  resetZoom();
  clearSlide();
  hideError();
  cancelPreloads();
  stopNavWatch();
  syncFitWatch(); // v0.114.0: lifecycle is 'closed' → disconnected
  lastPointerType = '';
  lastDownTarget = null;
  document.removeEventListener('keydown', onKeydown);

  v.releaseColor();
  v.releaseScroll();
  v.layer.release();
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});

  if (v.hist.state === 'pushed') {
    v.hist.state = 'none';
    histBack(hist.adapter);
  }
  histMaybeUnsub();

  const detail = detailOf();
  if (focusWasHere) restoreFocus(v.savedFocus); // never steal focus from a higher layer
  viewer = null;
  session = null;
  emit('td-lightbox-close', detail);
}

/* ------------------------------------------------------------------ delegation */

function readItem(el, p = 'td') {
  const a = (k) => el.getAttribute(`data-${p}-lightbox${k}`);
  const img = el.matches('img') ? el : el.querySelector('img');
  const type = a('-type') === 'video' ? 'video' : 'image';
  let src = a('-src') || '';
  const trig = a('');
  if (!src && trig && trig !== 'true' && trig !== '1') src = trig;
  if (!src) {
    const link = el.closest('a[href]') || (el.querySelector && el.querySelector('a[href]'));
    if (link) {
      try {
        if (IMAGE_EXT.test(new URL(link.href, location.href).pathname)) src = link.getAttribute('href');
      } catch { /* ignore */ }
    }
  }
  if (!src && img) src = img.currentSrc || img.getAttribute('src') || '';
  let caption = a('-caption') || '';
  if (!caption) {
    const fig = (img || el).closest('figure');
    const fc = fig && fig.querySelector('figcaption');
    caption = (fc && fc.textContent.trim()) || (img && img.getAttribute('alt')) || '';
  }
  return {
    type,
    src,
    poster: a('-poster') || '',
    provider: a('-provider') || 'html5',
    caption: caption.trim(),
    alt: (img && img.getAttribute('alt')) || '',
    width: a('-width'),   // v0.114.0 (QĐ4): validated by normalizeItem
    height: a('-height'),
    srcset: a('-srcset') || undefined, // K5 (validated by normalizeItem)
    sizes: a('-sizes') || undefined,
    data: el,
  };
}

/** Attribute prefixes are whitelisted: they end up inside CSS selectors (never an arbitrary string). */
const PREFIX_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/**
 * Opt-in click delegation.
 * @param {Document|Element} [root=document]
 * @param {object} [options] open() options applied to every opened gallery, plus
 *   `attrPrefix` ('td' default; e.g. 'dwp' reads data-dwp-lightbox-*) and
 *   `filter(el, event) → boolean` (false → the click is left alone; a throw counts as false)
 * @returns {() => void} unbind
 */
function bind(root = document, options = {}) {
  if (!root || typeof root.addEventListener !== 'function') return () => {};
  const opts = options && typeof options === 'object' ? options : {};
  const isAllowedUrl = typeof opts.isAllowedUrl === 'function' ? opts.isAllowedUrl : defaultIsAllowedUrl;
  let p = 'td';
  if (opts.attrPrefix != null) {
    if (typeof opts.attrPrefix === 'string' && PREFIX_RE.test(opts.attrPrefix)) p = opts.attrPrefix;
    else console.warn('td-lightbox: invalid attrPrefix, using "td"', opts.attrPrefix);
  }
  const ITEM = `[data-${p}-lightbox-item]`;
  const GROUP = `[data-${p}-lightbox-group]`;
  const SINGLE = `[data-${p}-lightbox]`;
  const filter = typeof opts.filter === 'function' ? opts.filter : null;
  const openOpts = { ...opts }; // bind-only options never reach open()
  delete openOpts.attrPrefix;
  delete openOpts.filter;
  const accepts = (el, e) => {
    if (!filter) return true;
    try { return filter(el, e) !== false; } catch (err) { console.warn('td-lightbox: filter threw — click ignored', err); return false; }
  };
  const handler = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const itemEl = target.closest(ITEM);
    const group = itemEl && itemEl.closest(GROUP);
    if (itemEl && group && (root === document || root.contains(group))) {
      if (!accepts(itemEl, e)) return;
      const nodes = (group.matches(ITEM) ? [group] : []).concat([...group.querySelectorAll(ITEM)]);
      const pairs = nodes
        .map((el) => ({ el, item: normalizeItem(readItem(el, p), isAllowedUrl) }))
        .filter((x) => x.item);
      const index = pairs.findIndex((x) => x.el === itemEl);
      if (index < 0) return; // the clicked item itself is not viewable
      e.preventDefault();
      openViewer(pairs.map((x) => x.item), { ...openOpts, index, groupEl: group });
      return;
    }

    const trigger = target.closest(SINGLE);
    if (trigger && (root === document || root.contains(trigger))) {
      if (!accepts(trigger, e)) return;
      const item = normalizeItem(readItem(trigger, p), isAllowedUrl);
      if (!item) return;
      e.preventDefault();
      openViewer([item], { ...openOpts, index: 0, groupEl: null });
    }
  };
  root.addEventListener('click', handler);
  return () => root.removeEventListener('click', handler);
}

export class TdLightbox {
  static open(items, options) { return openViewer(items, options); }
  static close() { closeViewer(); }
  static bind(root, options) { return bind(root, options); }
  static get isOpen() { return lifecycle === 'open'; }
}
