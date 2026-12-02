import { TdBaseElement } from '../base/td-base-element.js';

/**
 * `<td-toolbar>` (v0.133.0, plan docs/internal/plans/v0.133.0-toolbar.md) — a toolbar around the site's own buttons
 * (dcms2 rich-text editor). Upgrades the markup IN PLACE (no innerHTML, no Shadow DOM, CSP-strict; the site's nodes and
 * listeners stay):
 *
 *   <td-toolbar label="Định dạng">
 *     <div class="td-toolbar__group" role="group" aria-label="Kiểu chữ">
 *       <button class="td-btn td-btn--action td-btn--action-sm" type="button" aria-pressed="false" aria-label="Đậm">…</button>
 *       <button class="td-btn td-btn--action td-btn--action-sm" type="button" aria-pressed="true" aria-label="Nghiêng">…</button>
 *     </div>
 *     <span class="td-toolbar__sep"></span>
 *     <td-action-button icon="link" label="Liên kết" size="sm"></td-action-button>
 *   </td-toolbar>
 *
 * - Host: `role="toolbar"`; `label` → `aria-label` (a site `aria-label` is restored when `label` goes away; with no
 *   name at all, `TdToolbar.labels.toolbar`).
 * - Items = focusable controls inside (`button`, `a[href]`, `input` not hidden, `select`, `textarea`,
 *   `[role="button"]`; td-button / td-action-button through the `<button>` they render), minus native `:disabled`,
 *   anything under `[hidden]` / `[inert]` and anything in a nested td-toolbar. `aria-disabled="true"` items stay.
 * - ONE Tab stop (roving tabindex): ←/→ (wrap around), Home / End; ↑/↓ are not handled (menu buttons own them); text
 *   inputs keep their arrows. The last focused item is the Tab stop. The original `tabindex` of every item is restored
 *   when it leaves the set or the toolbar disconnects.
 * - Wrap only: the row wraps onto more lines when narrow (toolbar.css); no overflow menu.
 * - The kit never flips `aria-pressed`: the site owns toggle state; CSS gives a pressed `.td-btn--action` the "on" fill.
 * - Items added / removed / disabled / hidden later are followed (MutationObserver, one microtask later); an item hidden
 *   by a class (`display: none`) is NOT seen — hide with `hidden` / `disabled`. `refresh()` re-reads at once (also the
 *   default name after `TdToolbar.labels` changed).
 *
 * @attr {string} label - Accessible name of the toolbar.
 */

const ITEM = 'button, a[href], input:not([type="hidden" i]), select, textarea, [role="button"]';
/** attributes that change the item set (membership + skip rules) */
const TRACKED = ['disabled', 'hidden', 'inert', 'href', 'type', 'role'];
/** input types that do not take the caret (their arrows are free for the toolbar) */
const BUTTON_INPUTS = new Set(['button', 'submit', 'reset', 'checkbox', 'radio', 'image', 'color', 'file']);

/**
 * Index the key moves to, or -1 when the key is not a toolbar key.
 * @param {number} i current index
 * @param {number} len number of items
 * @param {string} key KeyboardEvent.key
 * @returns {number}
 */
export function nextIndex(i, len, key) {
  if (!(len > 0)) return -1;
  if (key === 'ArrowRight') return (i + 1) % len;
  if (key === 'ArrowLeft') return (i - 1 + len) % len;
  if (key === 'Home') return 0;
  if (key === 'End') return len - 1;
  return -1;
}

/**
 * A control whose arrow keys move a caret / a value (the toolbar leaves them alone).
 * @param {Element|null} el
 * @returns {boolean}
 */
export function isTextEntry(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return !BUTTON_INPUTS.has(String(el.getAttribute('type') || 'text').trim().toLowerCase());
  if (el.isContentEditable) return true;
  const ce = el.getAttribute?.('contenteditable');
  return ce != null && ce.toLowerCase() !== 'false';
}

export class TdToolbar extends TdBaseElement {
  /** Default texts (Vietnamese); override per site: `TdToolbar.labels.toolbar = 'Toolbar'`. */
  static labels = {
    toolbar: 'Thanh công cụ',
  };

  static get observedAttributes() {
    return ['label'];
  }

  constructor() {
    super();
    this._mo = null;
    this._queued = false;
    /** @type {HTMLElement[]} the current item set (DOM order) */
    this._items = [];
    /** @type {HTMLElement|null} the item that holds tabindex=0 */
    this._current = null;
    /** @type {Map<HTMLElement, string|null>} original tabindex attribute of every item the kit wrote one on */
    this._orig = new Map();
    /** the kit wrote the host's aria-label (and what was there before it) */
    this._ownLabel = false;
    /** @type {string|null} */
    this._siteLabel = null;
    /** @type {string|null} the aria-label value the kit wrote last */
    this._written = null;
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._initialized) return;
    if (name === 'label') this._syncLabel();
  }

  /** Re-read the name and the items now (after changing `TdToolbar.labels`, or instead of waiting for the observer's microtask). */
  refresh() {
    if (!this.isConnected || !this._mo) return;
    this._syncLabel();
    this._sync();
  }

  /** @private first connect and every re-connect (disconnect ran the cleanups) */
  _doRender() {
    if (this._suppressRender) return;
    if (this.getAttribute('role') !== 'toolbar') this.setAttribute('role', 'toolbar');
    this._syncLabel();
    if (typeof MutationObserver === 'function') {
      this._mo = new MutationObserver(() => this._queue());
      this._mo.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: TRACKED });
    } else {
      this._mo = /** @type {any} */ ({ disconnect() {} });
    }
    this.listen(this, 'focusin', (e) => this._onFocusIn(e));
    this.listen(this, 'keydown', (e) => this._onKey(e));
    this._cleanups.push(() => this._teardown());
    this._sync();
  }

  /** @private disconnect: observer off, every kit-written tabindex restored */
  _teardown() {
    this._mo?.disconnect();
    this._mo = null;
    for (const [el, v] of this._orig) restoreTabindex(el, v);
    this._orig.clear();
    this._items = [];
    this._current = null;
  }

  /**
   * @private host name: `label` wins; otherwise the site's own aria-label / aria-labelledby; otherwise the default.
   * Ownership: the kit only ever removes / replaces an aria-label it wrote itself (`_written`); a site value found
   * when `label` takes over is restored when `label` goes away.
   */
  _syncLabel() {
    if (this._ownLabel && this.getAttribute('aria-label') !== this._written) {
      // the site changed the name since the kit wrote it: the site's value is the one to keep
      this._ownLabel = false;
      this._siteLabel = null;
    }
    const label = (this.getAttribute('label') || '').trim();
    if (label) {
      if (!this._ownLabel) {
        this._siteLabel = this.getAttribute('aria-label');
        this._ownLabel = true;
      }
      this._writeLabel(label);
      return;
    }
    if (this._ownLabel) {
      const prev = this._siteLabel;
      this._ownLabel = false;
      this._siteLabel = null;
      if (prev != null) this.setAttribute('aria-label', prev);
      else this.removeAttribute('aria-label');
    }
    if (this.hasAttribute('aria-label') || this.hasAttribute('aria-labelledby')) return;
    const def = String(TdToolbar.labels.toolbar ?? '').trim();
    if (!def) return;
    this._ownLabel = true;
    this._siteLabel = null;
    this._writeLabel(def);
  }

  /** @private */
  _writeLabel(v) {
    this._written = v;
    if (this.getAttribute('aria-label') !== v) this.setAttribute('aria-label', v);
  }

  /** @private */
  _queue() {
    if (this._queued) return;
    this._queued = true;
    queueMicrotask(() => {
      this._queued = false;
      if (this.isConnected && this._mo) this._sync();
    });
  }

  /** @private @returns {HTMLElement[]} */
  _collect() {
    const out = [];
    for (const el of this.querySelectorAll(ITEM)) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.matches(':disabled')) continue;
      if (el.closest('td-toolbar') !== this) continue;
      if (hiddenUpTo(el, this)) continue;
      out.push(el);
    }
    return out;
  }

  /** @private items, current, tabindex writes, separators */
  _sync() {
    const prev = this._items;
    const items = this._collect();
    const set = new Set(items);
    // items that left the set get their own tabindex back
    for (const [el, v] of this._orig) {
      if (!set.has(el)) {
        restoreTabindex(el, v);
        this._orig.delete(el);
      }
    }
    let cur = this._current;
    if (!cur || !set.has(cur)) {
      // the item now at the old index (clamped), else the first
      const at = cur ? prev.indexOf(cur) : 0;
      cur = items.length ? items[Math.min(Math.max(at, 0), items.length - 1)] : null;
    }
    this._items = items;
    this._current = cur;
    for (const el of items) {
      if (!this._orig.has(el)) this._orig.set(el, el.getAttribute('tabindex'));
      const want = el === cur ? '0' : '-1';
      if (el.getAttribute('tabindex') !== want) el.setAttribute('tabindex', want);
    }
    for (const sep of this.querySelectorAll('.td-toolbar__sep')) {
      if (sep.closest('td-toolbar') !== this) continue;
      if (!sep.hasAttribute('role')) sep.setAttribute('role', 'separator');
      if (!sep.hasAttribute('aria-orientation')) sep.setAttribute('aria-orientation', 'vertical');
    }
  }

  /** @private the focused item becomes the Tab stop */
  _onFocusIn(e) {
    const t = /** @type {HTMLElement} */ (e.target);
    if (!this._items.includes(t)) {
      // an item the observer has not reported yet (same task): re-read once
      if (!(t instanceof HTMLElement) || !t.matches(ITEM) || t.closest('td-toolbar') !== this) return;
      this._sync();
      if (!this._items.includes(t)) return;
    }
    if (t === this._current) return;
    this._current = t;
    for (const el of this._items) {
      const want = el === t ? '0' : '-1';
      if (el.getAttribute('tabindex') !== want) el.setAttribute('tabindex', want);
    }
  }

  /** @private ←/→ (wrap) / Home / End between the items */
  _onKey(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = /** @type {HTMLElement} */ (e.target);
    const i = this._items.indexOf(t);
    if (i < 0 || isTextEntry(t)) return;
    const next = nextIndex(i, this._items.length, e.key);
    if (next < 0) return;
    e.preventDefault();
    const el = this._items[next];
    this._onFocusIn({ target: el });
    el.focus();
  }
}

/** @param {Element} el @param {Element} host @returns {boolean} under [hidden] / [inert] (up to the host, included) */
function hiddenUpTo(el, host) {
  for (let n = el; n; n = n.parentElement) {
    if (n.hasAttribute('hidden') || n.hasAttribute('inert')) return true;
    if (n === host) return false;
  }
  return false;
}

/** @param {Element} el @param {string|null} v */
function restoreTabindex(el, v) {
  if (v == null) el.removeAttribute('tabindex');
  else el.setAttribute('tabindex', v);
}

if (!customElements.get('td-toolbar')) customElements.define('td-toolbar', TdToolbar);
