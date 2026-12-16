import { TdFormElement, ssrClassKey, ssrContentNodes, ssrSameAttrs, ssrIsErrorNote } from '../base/td-form-element.js';
import { ssrMarker } from '../base/td-base-element.js';
import { defineCallbackProps, fireCallback } from '../utils/safe-call.js';
import { safeColor } from '../utils/css-safe.js';
import { safeMediaUrl } from '../utils/media-url.js';
import { normalizeOptions, sameValueList, CHOICE_LIMITS } from '../utils/choice-options.js';
import { fillIconSlots, hasIcon } from '../icons/icon-runtime.js';
import { decideLayout, minWidth } from '../utils/segmented-layout.js';
import { tdTooltip } from '../feedback/td-tooltip.js'; // self-initialising: `tooltips` shows the option label as a tooltip

const VARIANTS = ['button', 'swatch', 'segmented', 'tiles']; // v0.87.0: tiles
/** v0.52.0: segment sizes (segmented only) */
const SIZES = ['sm', 'md', 'lg'];
const GATES = { safeColor, safeMediaUrl: (u) => safeMediaUrl(u), hasIcon };
/** v0.52.0: the icon slots of the segmented faces (v0.87.0: and the tiles) */
const ICON_SLOTS = '.td-choice__face > .td-choice__icon[data-td-icon]';
/** Every form-associated element (the adopted markup may hold the radios and nothing else). */
const FORM_ASSOCIATED = 'input, textarea, select, button, fieldset, output, object';
/** Attributes a server-rendered radio may carry (php td_choice_group + what the component sets). */
const RADIO_ATTRS = new Set(['type', 'class', 'id', 'value', 'name', 'form', 'autocomplete', 'aria-labelledby', 'aria-describedby',
  'checked', 'required', 'disabled']);
/** review r3: the "over the limits" result of the SSR preflight / parse — identity only, can never equal real data */
const SSR_OVER = Symbol('td-choice-group: SSR over the limits');
/**
 * review r3: budget of the SSR preflight (one bounded walk of the whole subtree BEFORE anything enumerates it): nodes of
 * every kind, depth below the host, attributes per element, siblings per container, attribute value / text node length.
 */
const SSR_BUDGET = (() => {
  const L = CHOICE_LIMITS;
  // caps in UTF-16 units = 2 × the code-point caps of the shared table; id references carry two derived ids
  const ref = 2 * (2 * L.id + 32);
  // review r4: a NULL-prototype table — an attribute named constructor / __proto__ / toString never reads Object.prototype
  const attrCap = Object.freeze(Object.assign(Object.create(null), {
    value: 2 * L.value, 'data-td-value': 2 * L.value, fill: 2 * L.swatch, src: 2 * L.image, name: 2 * L.name, class: 2 * L.class,
    label: 2 * L.groupLabel, 'aria-label': 2 * L.groupLabel, 'data-label': 2 * L.label, 'data-tooltip': 2 * L.label, 'data-td-icon': 2 * L.icon, 'helper-text': 2 * L.helper, 'error-text': 2 * L.error,
    id: ref, for: ref, 'data-for': ref, 'aria-labelledby': ref, 'aria-describedby': ref, 'aria-errormessage': ref,
  }));
  return Object.freeze({ nodes: 24 * L.options + 64, depth: 8, attrs: 16, siblings: 2 * L.options + 2, text: 2 * Math.max(L.helper, L.error) + 64,
    attr: 256, attrCap });
})();
const GROUP_ATTRS = new Set(['class', 'role', 'aria-labelledby', 'aria-label', 'aria-required', 'aria-invalid', 'aria-errormessage',
  'aria-describedby']);
let _groupCounter = 0;

/**
 * <td-choice-group> — choose ONE of N options shown as buttons (text, optional colour dot / small image + a hint line such
 * as a price) or as swatches (colour or image) — v0.49.0. Token-native:
 * needs td.css (src/styles/components/choice-group.css + the field classes). Form-associated (ADR 0003).
 *
 * - The controls are NATIVE radios in a private group without a form owner (ADR 0023): `name="td-choice-{n}"`,
 *   `form=""`, `autocomplete="off"`. Tab / arrows / Space / `disabled` skipping / "n of N" are the browser's; the
 *   component only wraps the arrows at both ends (WebKit does not). The radios never reach FormData: the HOST submits
 *   `name=value` (nothing while nothing is selected).
 * - Two states per option: `disabled` (not selectable — a combination that does not exist) and `unavailable`
 *   (selectable, struck through + a note, default `messages.unavailable` "Hết hàng" — out of stock).
 * - `required` → valueMissing while nothing is selected AND at least one option is enabled (every option disabled →
 *   valid, like a native radio group; `aria-required` removed and a shown valueMissing error cleared).
 * - Events (user only): `input` then `change`, `detail = { value, option }` (`option` = frozen copy). Setting `value`,
 *   `setValue()`, `options` or a form reset never fires.
 * - `options` with the same value list (same order) → patched IN PLACE (radio nodes + focus kept); otherwise re-rendered
 *   (focus follows the value). A selected option that disappears → value '' (+ one warning).
 * - SSR (ADR 0012, contract `choice-group@1`, php td_choice_group — always the element): the server prints NATIVE radios
 *   with the real `name` (the no-JS form works); the markup is adopted IN PLACE when it is exactly render()'s for the
 *   options read back from it (re-checked through the same gate as the property) — same radio nodes (checked + focus
 *   kept), ElementInternals first, then the radios move to the private group. Anything else → safe render now, the live
 *   choice + focus restored. Texts from `messages` (the default "unavailable" note) are state, re-applied on bind.
 * - The app owns the variant logic (combination → variant / price / stock / URL): the kit never reads / writes
 *   `location`, `history`, prices or stock.
 *
 * DOM contract:
 *   <td-choice-group id="{h}">
 *     <div class="td-field td-choice td-choice--{button|swatch}">
 *       [<div class="td-field__label td-choice__label" id="{h}-label">…[<span class="td-field__required" aria-hidden="true"> *</span>]
 *         [<span class="td-choice__current" aria-hidden="true">: {current}</span>  (swatch)]</div>]
 *       <div class="td-choice__options" role="radiogroup" [aria-labelledby] [aria-required] [aria-invalid] [aria-describedby]>
 *         <label class="td-choice__option" data-td-value="{v}" [data-unavailable]>
 *           <input type="radio" class="td-choice__input" id="{h}-o{i}" value="{v}" name="td-choice-{n}" form="" autocomplete="off"
 *                  aria-labelledby="{h}-o{i}-l" [aria-describedby="{h}-o{i}-h {h}-o{i}-n"] [disabled]>
 *           <span class="td-choice__face">
 *             [<svg class="td-choice__swatch" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="{colour}"/></svg>
 *              | <img class="td-choice__image" src alt="" width="32" height="32" loading="lazy" decoding="async">]
 *             <span class="td-choice__body">                       (button; swatch: the spans below sit in the face, td-sr-only)
 *               <span class="td-choice__text" id="{h}-o{i}-l">…</span>
 *               [<span class="td-choice__hint" id="{h}-o{i}-h">…</span>] [<span class="td-choice__note" id="{h}-o{i}-n">…</span>]
 *             </span>
 *           </span>
 *         </label>
 *       </div>
 *       <div class="td-field__footer" [hidden]>[error note]<div class="td-field__note" id="{h}-note" [hidden]>…</div></div>
 *     </div>
 *   </td-choice-group>
 *
 * @element td-choice-group
 * @attr {string} name
 * @attr {string} value - default value (reset target); later changes set the live value too (no event)
 * @attr {string} label - visible group label
 * @attr {string} variant - button (default) | swatch | segmented (v0.52.0: compact pill segments, icon + label) | tiles
 *   (v0.87.0: a grid of square tiles, icon above the label; hint / note read as descriptions only)
 * @attr {string} size - sm | md (default) | lg — segmented only (v0.52.0)
 * @attr {boolean} icon-only - segmented only (v0.52.0): labels become visually hidden names
 * @attr {boolean} stretch - segmented only (v0.53.1): the rail fills its container
 * @attr {boolean} tooltips - segmented + icon-only only: each option with a valid icon shows its `label` as a kit tooltip
 *   (`data-tooltip` on the option's `<label>`: mouse hover + keyboard focus, Escape, never on touch). Opt-in; absent = no tooltip
 * @attr {string} columns - segmented only: integer 2–12 → the segments lay out as an N-column wrapping grid (no one-row rail,
 *   no horizontal scroll at normal widths); anything else = the default rail. Pure CSS (attribute selectors), works pre-upgrade
 * @attr {boolean} required / disabled
 * @attr {string} helper-text / error-text / aria-label
 * @property {Function|null} onChange - v0.122.0: called with the picked value right BEFORE the user `input` /
 *   `change` pair (a document capture listener cannot stop it); a throw is logged, the events still fire. Default null.
 * @fires input - detail: { value, option } (user)
 * @fires change - detail: { value, option } (user, right after `input`)
 */
export class TdChoiceGroup extends TdFormElement {
  /** v0.49.0: adopts php td_choice_group markup in place (`choice-group@1`); a re-connect renders again. */
  static hydratable = true;

  /** Texts (Vietnamese); override per site. */
  static messages = {
    valueMissing: 'Vui lòng chọn một mục',
    unavailable: 'Hết hàng',
  };

  static get observedAttributes() {
    return [...super.observedAttributes, 'value', 'label', 'variant', 'size', 'icon-only', 'stretch', 'columns', 'error-text',
      'aria-label', 'tooltips'];
  }

  static get errorContract() { return true; }

  static get booleanAttributes() { return [...super.booleanAttributes, 'icon-only', 'stretch', 'tooltips']; }

  /** @private attributes that change the DOM structure → re-render (value / focus kept) */
  static _structural = new Set(['label', 'variant', 'size', 'icon-only', 'tooltips']);

  constructor() {
    super();
    /** @type {ReadonlyArray<Readonly<import('../utils/choice-options.js').ChoiceOption>>} */
    this._options = Object.freeze([]);
    this._optionsSet = false;
    /** @type {string} live value ('' = none) */
    this._value = '';
    this._valueSet = false;
    this._warned = new Set();
    this._groupName = `td-choice-${++_groupCounter}`;
    // An external <label for="{host id}"> focuses the group's Tab stop; it never SELECTS (the base forwarder would click
    // the radio). Registered before the base forwarder (connectedCallback) → it runs first and stops it.
    this.addEventListener('click', (e) => {
      if (e.target !== this) return;
      e.stopImmediatePropagation();
      if (!this._effectiveDisabled) this._tabStop()?.focus();
    });
  }

  connectedCallback() {
    // `options` assigned before the upgrade lives in an own data property that shadows the accessor: replay it
    if (Object.prototype.hasOwnProperty.call(this, 'options')) {
      const v = this.options;
      delete this.options;
      this.options = v;
    }
    if (!this._initialized && !this._valueSet) this._value = this.getAttribute('value') ?? '';
    super.connectedCallback();
  }

  // --- resolved state ---

  /** @private @returns {'button'|'swatch'|'segmented'|'tiles'} */
  _variant() {
    const v = this.getAttribute('variant');
    return VARIANTS.includes(v) ? /** @type {'button'|'swatch'|'segmented'|'tiles'} */ (v) : 'button';
  }

  /** @private v0.52.0 segment size (segmented only) */
  _size() {
    const v = this.getAttribute('size');
    return SIZES.includes(v) ? v : 'md';
  }

  /** @private the `columns` grid width: an integer 2–12 on a segmented group, else 0 (= the default rail) */
  _columns() {
    if (this._variant() !== 'segmented') return 0;
    const v = this.getAttribute('columns');
    return v !== null && /^(?:[2-9]|1[0-2])$/.test(v) ? Number(v) : 0;
  }

  /** mirrors `columns` ('' = the default one-row rail). CSS only (attribute selectors) + a new layout decision. */
  get columns() { return this.getAttribute('columns') ?? ''; }
  set columns(v) {
    if (v == null || v === false || String(v) === '') this.removeAttribute('columns');
    else this.setAttribute('columns', String(v));
  }

  /** @private v0.52.0: the label of option `o` is visually hidden (icon-only segment with an icon) */
  _iconOnly(o) { return this._variant() === 'segmented' && this.hasAttribute('icon-only') && !!o.icon; }

  /** @private `tooltips`: the label of option `o` is its tooltip (segmented + icon-only + a valid icon — the visible label is hidden) */
  _tooltipOf(o) { return this.hasAttribute('tooltips') && this._iconOnly(o) ? o.label : ''; }

  /** @private options that can be selected (not `disabled`; `unavailable` counts) */
  _hasEnabled() { return this._options.some((o) => !o.disabled); }

  /** @private */
  _optionOf(value) { return value === '' ? null : this._options.find((o) => o.value === value) || null; }

  /** @private frozen public copy of an option (never the internal object) */
  static _publicOption(o) {
    return o ? Object.freeze({ value: o.value, label: o.label, hint: o.hint, disabled: o.disabled, unavailable: o.unavailable, index: o.index }) : null;
  }

  /** @private the note shown for an unavailable option */
  _noteText(o) { return o.unavailableLabel || this._msg('unavailable'); }

  // --- render ---

  render() {
    const esc = (v) => this.escapeHtml(v);
    const id = esc(this.id);
    const label = this.getAttribute('label') || '';
    const variant = this._variant();
    const seg = variant === 'segmented'
      ? ` td-choice--${this._size()}${this.hasAttribute('icon-only') ? ' td-choice--icon-only' : ''}` : '';
    return `<div class="td-field td-choice td-choice--${variant}${seg}">`
      + (label ? `<div class="td-field__label td-choice__label" id="${id}-label">${esc(label)}`
        + (variant === 'swatch' ? '<span class="td-choice__current" aria-hidden="true"></span>' : '') + '</div>' : '')
      + `<div class="td-choice__options" role="radiogroup"${label ? ` aria-labelledby="${id}-label"` : ''}>`
      + this._options.map((o) => this._optionHTML(o)).join('')
      + '</div>'
      + `<div class="td-field__footer"><div class="td-field__note" id="${id}-note" hidden></div></div>`
      + '</div>';
  }

  /** @private one option (`label` > radio + face) */
  _optionHTML(o) {
    const esc = (v) => this.escapeHtml(v);
    const oid = `${esc(this.id)}-o${o.index}`;
    return `<label class="td-choice__option" data-td-value="${esc(o.value)}"${this._tooltipOf(o) ? ` data-tooltip="${esc(o.label)}"` : ''}${o.unavailable ? ' data-unavailable' : ''}${o.disabled ? ' data-disabled' : ''}>`
      + `<input type="radio" class="td-choice__input" id="${oid}" value="${esc(o.value)}" name="${this._groupName}" form="" autocomplete="off"`
      + ` aria-labelledby="${oid}-l"${this._describedBy(o) ? ` aria-describedby="${esc(this._describedBy(o))}"` : ''}${o.disabled ? ' disabled' : ''}>`
      + `<span class="td-choice__face">${this._faceHTML(o)}</span>`
      + '</label>';
  }

  /** @private ids of the hint + note of an option */
  _describedBy(o) {
    const oid = `${this.id}-o${o.index}`;
    return [o.hint ? `${oid}-h` : '', o.unavailable ? `${oid}-n` : ''].filter(Boolean).join(' ');
  }

  /** @private inside `.td-choice__face` */
  _faceHTML(o) {
    const esc = (v) => this.escapeHtml(v);
    const oid = `${esc(this.id)}-o${o.index}`;
    const swatchMode = this._variant() === 'swatch';
    if (this._variant() === 'tiles') {
      // v0.87.0: [icon slot] + label + hint / note as descriptions only (no bold-width placeholder, no icon-only)
      return (o.icon ? `<span class="td-choice__icon" data-td-icon="${esc(o.icon)}" aria-hidden="true"></span>` : '')
        + `<span class="td-choice__text" id="${oid}-l">${esc(o.label)}</span>`
        + (o.hint ? `<span class="td-choice__hint td-sr-only" id="${oid}-h">${esc(o.hint)}</span>` : '')
        + (o.unavailable ? `<span class="td-choice__note td-sr-only" id="${oid}-n"${o.unavailableLabel ? ' data-td-custom' : ''}>${esc(this._noteText(o))}</span>` : '');
    }
    if (this._variant() === 'segmented') {
      // v0.52.0: [icon slot] + label (bold-width placeholder via data-label) + hint / note as descriptions only
      const label = esc(o.label);
      return (o.icon ? `<span class="td-choice__icon" data-td-icon="${esc(o.icon)}" aria-hidden="true"></span>` : '')
        + (this._iconOnly(o) ? `<span class="td-choice__text td-sr-only" id="${oid}-l">${label}</span>`
          : `<span class="td-choice__text" id="${oid}-l" data-label="${label}">${label}</span>`)
        + (o.hint ? `<span class="td-choice__hint td-sr-only" id="${oid}-h">${esc(o.hint)}</span>` : '')
        + (o.unavailable ? `<span class="td-choice__note td-sr-only" id="${oid}-n"${o.unavailableLabel ? ' data-td-custom' : ''}>${esc(this._noteText(o))}</span>` : '');
    }
    const sr = swatchMode ? ' td-sr-only' : '';
    let visual = '';
    if (o.image) {
      visual = `<img class="td-choice__image" src="${esc(o.image)}" alt="" width="32" height="32" loading="lazy" decoding="async">`;
    } else if (o.swatch || swatchMode) {
      // the colour is a PRESENTATION attribute (not an inline style: CSP style-src does not apply), set after render
      visual = `<svg class="td-choice__swatch${o.swatch ? '' : ' td-choice__swatch--none'}" viewBox="0 0 32 32" aria-hidden="true">`
        + '<circle cx="16" cy="16" r="16"></circle></svg>';
    }
    const texts = `<span class="td-choice__text${sr}" id="${oid}-l">${esc(o.label)}</span>`
      + (o.hint ? `<span class="td-choice__hint${sr}" id="${oid}-h">${esc(o.hint)}</span>` : '')
      // a site note is marked (`data-td-custom`): the default one is STATE (messages), re-applied on every bind
      + (o.unavailable ? `<span class="td-choice__note${sr}" id="${oid}-n"${o.unavailableLabel ? ' data-td-custom' : ''}>${esc(this._noteText(o))}</span>` : '');
    return visual + (swatchMode ? texts : `<span class="td-choice__body">${texts}</span>`);
  }

  afterRender() {
    const g = this._groupEl();
    if (!g) return;
    this.listen(g, 'input', (e) => e.stopPropagation()); // one event pair: the host's CustomEvents
    this.listen(g, 'change', (e) => {
      e.stopPropagation();
      const r = /** @type {HTMLInputElement} */ (e.target);
      if (r && r.checked && r.classList.contains('td-choice__input')) this._onUserPick(r);
    });
    this.listen(g, 'keydown', (e) => this._onKeydown(/** @type {KeyboardEvent} */ (e)));
    // v0.53.1 (fallback — measured: the native focus scroll of the covering radio leaves the segment's outline
    // (and in Chromium / Firefox / WebKit part of the face) outside an overflowing rail): bring the focused segment +
    // outline into the rail, scrolling ONLY the rail
    this.listen(g, 'pointerdown', (e) => {
      const o = /** @type {HTMLElement} */ (e.target).closest?.('.td-choice__option');
      this._pointerRadio = o ? o.querySelector(':scope > .td-choice__input') : null;
    });
    this.listen(g, 'focusin', (e) => {
      const r = /** @type {HTMLElement} */ (e.target);
      if (r === g) { // the overflowing rail (tabindex -1) took a click focus (WebKit does not focus a clicked radio)
        const t = this._pointerRadio && !this._pointerRadio.disabled ? this._pointerRadio : this._tabStop();
        this._pointerRadio = null;
        t?.focus({ preventScroll: true });
        return;
      }
      if (!(g.hasAttribute('data-overflow') || this._columns()) || !r.classList?.contains('td-choice__input')) return;
      const face = r.parentElement?.querySelector(':scope > .td-choice__face');
      if (face) this._revealFace(face);
    });
    fillIconSlots(this, ICON_SLOTS);
    this._variantWarnings();
    this._applyFills();
    this._applyNotes();
    this._applyChecked();
    this._applyDisabled();
    this._applyRequired();
    this._applyName();
    this._applyCurrent();
    this._syncForm();
    this._applyErrorState();
    // v0.53.1: the segmented layout level (new DOM → measure again)
    this._segMeasure = null;
    // v0.135.0 (leaks): a render while DETACHED binds nothing global — the reconnect re-renders and binds
    if (this._variant() === 'segmented' && this.isConnected) this._bindLayout();
    this._layoutSegments();
  }

  // --- v0.53.1 segmented layout (CHANGELOG v0.53.1) ---

  /**
   * Re-measure the segmented rail now and decide its layout level again — for what the component does not observe (a
   * geometry token / font edited by the site's CSS while the host width stays the same). Observed on its own: the host
   * width (ResizeObserver), `document.fonts` loadingdone, the pointer type, `size` / `stretch` / `icon-only` / `variant` /
   * `label` / `options`, the computed font-size of the rail.
   */
  relayout() {
    this._segMeasure = null;
    this._layoutSegments();
  }

  /** @private the observers of the layout decision — once per connection (released on disconnect) */
  _bindLayout() {
    if (this._layoutBound) return;
    this._layoutBound = true;
    const again = () => { this._segMeasure = null; this._layoutSegments(); };
    if (typeof ResizeObserver !== 'undefined') {
      // the decision runs in the next frame, outside the observer's delivery: a level change may change the host height
      // (a wrapped stacked label) — doing it inside the callback would loop ("ResizeObserver loop completed…")
      let pending = 0;
      const ro = new ResizeObserver(() => {
        if (pending) return;
        pending = requestAnimationFrame(() => { pending = 0; if (this.isConnected) this._layoutSegments(); });
      });
      this._cleanups.push(() => { if (pending) cancelAnimationFrame(pending); pending = 0; });
      ro.observe(this);
      this._cleanups.push(() => ro.disconnect());
    }
    if (typeof document !== 'undefined' && document.fonts) this.listen(document.fonts, 'loadingdone', again);
    if (typeof matchMedia === 'function') {
      this._coarseMql = matchMedia('(pointer: coarse)');
      if (typeof this._coarseMql.addEventListener === 'function') this.listen(this._coarseMql, 'change', again);
    }
    this._cleanups.push(() => { this._layoutBound = false; this._coarseMql = null; });
  }

  /**
   * @private ONE layout for the whole rail: `data-layout` (equal | fit | stacked) + `data-overflow` on the radiogroup, from
   * the cached measurements (src/utils/segmented-layout.js). Measures again when there is no cache or the rail's
   * computed font-size changed. Not laid out yet (0 wide: hidden ancestor) → nothing; the ResizeObserver calls again.
   */
  _layoutSegments() {
    const g = this._groupEl();
    if (!g) return;
    if (this._variant() !== 'segmented') {
      g.removeAttribute('data-layout');
      g.removeAttribute('data-overflow');
      return;
    }
    // `columns` grid: no measured levels, no data-layout / data-overflow. The grid may scroll INSIDE itself when N touch-size
    // tracks do not fit (coarse pointer), and a scrollable element can enter the Tab order (Firefox): tabindex -1 keeps the
    // radios the single Tab stop (a click on the rail is sent on to a radio, see focusin); focus scrolls natively
    if (this._columns()) {
      g.removeAttribute('data-layout');
      g.removeAttribute('data-overflow');
      g.setAttribute('tabindex', '-1');
      return;
    }
    if (g.getAttribute('tabindex') === '-1' && !g.hasAttribute('data-overflow')) g.removeAttribute('tabindex');
    // the room = the host CONTENT box (fractional: the border-box rect minus borders and padding)
    const hcs = getComputedStyle(this);
    const avail = this.getBoundingClientRect().width - (parseFloat(hcs.borderLeftWidth) || 0) - (parseFloat(hcs.borderRightWidth) || 0)
      - (parseFloat(hcs.paddingLeft) || 0) - (parseFloat(hcs.paddingRight) || 0);
    if (!(avail > 0) || !this._options.length) return;
    const fontSize = getComputedStyle(g).fontSize;
    if (!this._segMeasure || this._segMeasure.fontSize !== fontSize) this._segMeasure = this._measureSegments(fontSize);
    const m = this._segMeasure;
    m.avail = avail;
    const prev = g.hasAttribute('data-layout') ? { layout: g.getAttribute('data-layout'), overflow: g.hasAttribute('data-overflow') } : null;
    const d = decideLayout({ avail, inline: m.inline, min: m.min, gap: m.gap, pad: m.pad, prev });
    if (g.getAttribute('data-layout') !== d.layout) g.setAttribute('data-layout', d.layout);
    if (g.hasAttribute('data-overflow') !== d.overflow) {
      g.toggleAttribute('data-overflow', d.overflow);
      // an overflowing rail scrolls: Firefox puts a scrollable element in the Tab order — the radios stay the group's ONE
      // Tab stop (ADR 0023): tabindex -1 while it overflows (a click on it is sent on to a radio, see focusin)
      if (d.overflow) g.setAttribute('tabindex', '-1');
      else g.removeAttribute('tabindex');
    }
    if (d.overflow) this._revealChecked();
  }

  /**
   * @private The two measuring states, each read as one batch (2 forced layouts per decision, whatever the number of
   * segments): `inline` → the one-line width of every segment; `min` → label min-content, icon, padding and the touch
   * minimum of every segment (stacked geometry).
   */
  _measureSegments(fontSize) {
    const g = this._groupEl();
    const faces = [...g.querySelectorAll(':scope > .td-choice__option > .td-choice__face')];
    g.setAttribute('data-measuring', 'inline');
    const inline = faces.map((f) => f.getBoundingClientRect().width);
    g.setAttribute('data-measuring', 'min');
    const min = faces.map((f) => {
      const cs = getComputedStyle(f);
      const icon = f.querySelector(':scope > .td-choice__icon');
      const text = f.querySelector(':scope > .td-choice__text:not(.td-sr-only)');
      return minWidth({
        touchMin: parseFloat(cs.minWidth) || 0,
        px: ((parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)) / 2,
        icon: icon ? icon.getBoundingClientRect().width : 0,
        label: text ? text.getBoundingClientRect().width : 0,
      });
    });
    const gcs = getComputedStyle(g);
    const gap = parseFloat(gcs.columnGap) || 0;
    const pad = ((parseFloat(gcs.paddingLeft) || 0) + (parseFloat(gcs.paddingRight) || 0)) / 2;
    g.removeAttribute('data-measuring');
    return { inline, min, gap, pad, fontSize };
  }

  /** @private overflowing rail: the checked segment (and its focus outline) fully inside the rail's visible area */
  _revealChecked() {
    const g = this._groupEl();
    if (!g || !g.hasAttribute('data-overflow')) return;
    const r = this._radios().find((x) => x.checked);
    const face = r && r.parentElement.querySelector(':scope > .td-choice__face');
    if (face) this._revealFace(face);
  }

  /**
   * @private Scroll ONLY the rail (never the page, RTL-safe: physical boxes + scrollBy) so `face` and its focus outline
   * are inside the rail's visible box; a face wider than that box shows its leading edge (reading direction).
   */
  _revealFace(face) {
    const g = this._groupEl();
    const r = g.getBoundingClientRect();
    const f = face.getBoundingClientRect();
    // the visible area of a scroll container = its padding box (the outline sits in the rail padding, QĐ 5)
    const m = (parseFloat(getComputedStyle(face).outlineOffset) || 0) + 2;
    const visL = r.left + g.clientLeft;
    const visR = visL + g.clientWidth;
    const rtl = getComputedStyle(g).direction === 'rtl';
    const left = f.left - m;
    const right = f.right + m;
    let delta = 0;
    if (right - left > visR - visL) delta = rtl ? right - visR : left - visL;
    else if (left < visL) delta = left - visL;
    else if (right > visR) delta = right - visR;
    if (delta) g.scrollBy(delta, 0);
  }

  // --- in-place attribute handling ---

  attributeChangedCallback(name, oldVal, newVal) {
    if (this._helperAttr(name, oldVal, newVal)) return; // v0.54.0: helper-text in place (TdFormElement)
    if (oldVal === newVal || !this._initialized || !this._groupEl()) {
      super.attributeChangedCallback(name, oldVal, newVal);
      return;
    }
    if (TdChoiceGroup._structural.has(name)) {
      this._rerender();
      return;
    }
    switch (name) {
      case 'stretch': // v0.53.1: CSS + a new decision (not structural)
      case 'columns': // grid mode on / off: CSS + a new decision
        this._layoutSegments();
        return;
      case 'error-text':
        super.attributeChangedCallback(name, oldVal, newVal);
        return;
      case 'value':
        this.setValue(newVal ?? '');
        return;
      case 'disabled':
        this._effectiveDisabled = newVal !== null || this._ancestorDisabled;
        this._applyDisabled();
        this._syncForm();
        return;
      case 'required':
        this._applyRequired();
        this._syncForm();
        return;
      case 'aria-label':
        this._applyName();
        return;
      default: // name: read by ElementInternals on submit
    }
  }

  /** Ancestor `<fieldset disabled>` toggled: in place (radio nodes kept). */
  formDisabledCallback(disabled) {
    this._ancestorDisabled = !!disabled;
    this._effectiveDisabled = this.hasAttribute('disabled') || this._ancestorDisabled;
    if (this._initialized && this._groupEl()) {
      this._applyDisabled();
      this._syncForm();
    }
  }

  /** @private full render keeping the value and moving the focus to the same value (or the Tab stop) */
  _rerender() {
    const active = this.ownerDocument.activeElement;
    const had = !!active && this.contains(active);
    const focusValue = had && active.classList?.contains('td-choice__input') ? active.value : null;
    this._doRender();
    if (!had) return;
    const target = (focusValue != null && this._radios().find((r) => r.value === focusValue && !r.disabled)) || this._tabStop();
    target?.focus({ preventScroll: true });
  }

  // --- parts ---

  /** @private */
  _groupEl() { return this.querySelector('.td-choice > .td-choice__options'); }

  /** @private @returns {HTMLInputElement[]} */
  _radios() {
    const g = this._groupEl();
    return g ? /** @type {HTMLInputElement[]} */ ([...g.querySelectorAll(':scope > .td-choice__option > input.td-choice__input')]) : [];
  }

  /** @private radio of an option (by position: the list and the radios are built from the same array) */
  _radioAt(i) { return this._radios()[i] || null; }

  /** @private the group's Tab stop: the checked enabled radio, else the first enabled one */
  _tabStop() {
    const rs = this._radios().filter((r) => !r.disabled);
    return rs.find((r) => r.checked) || rs[0] || null;
  }

  /** @protected the Tab stop (label forwarding, validity bubble, focus()) */
  _focusTarget() { return this._tabStop(); }

  /** @protected aria-invalid / -errormessage / -describedby live on the radiogroup */
  _ariaTarget() { return this._groupEl(); }

  // --- state → DOM (idempotent) ---

  /** @private swatch colours: SVG `fill` presentation attribute through setAttribute (gated by safeColor) */
  _applyFills() {
    const rs = this._radios();
    this._options.forEach((o, i) => {
      const c = rs[i]?.parentElement?.querySelector('.td-choice__face > svg.td-choice__swatch > circle');
      if (!c) return;
      if (o.swatch) c.setAttribute('fill', o.swatch);
      else c.removeAttribute('fill');
    });
  }

  /** @private default "unavailable" notes = the current messages (server markup carries the server's text) */
  _applyNotes() {
    const rs = this._radios();
    this._options.forEach((o, i) => {
      const n = o.unavailable && !o.unavailableLabel ? rs[i]?.parentElement?.querySelector('.td-choice__face .td-choice__note') : null;
      if (n && n.textContent !== this._msg('unavailable')) n.textContent = this._msg('unavailable');
    });
  }

  /** @private */
  _applyChecked() {
    for (const r of this._radios()) r.checked = this._value !== '' && r.value === this._value;
  }

  /** @private host / fieldset disabled locks every radio; otherwise each option's own flag */
  _applyDisabled() {
    const rs = this._radios();
    this._options.forEach((o, i) => { if (rs[i]) rs[i].disabled = this._effectiveDisabled || o.disabled; });
  }

  /** @private `aria-required` on the radiogroup + the decorative star (only while an option can be selected) */
  _applyRequired() {
    const g = this._groupEl();
    const on = this.hasAttribute('required') && this._hasEnabled();
    if (g) {
      if (on) g.setAttribute('aria-required', 'true');
      else g.removeAttribute('aria-required');
    }
    const label = this.querySelector('.td-choice__label');
    if (!label) return;
    let star = label.querySelector(':scope > .td-field__required');
    if (this.hasAttribute('required') && !star) {
      star = document.createElement('span');
      star.className = 'td-field__required';
      star.setAttribute('aria-hidden', 'true');
      star.textContent = ' *';
      const cur = label.querySelector(':scope > .td-choice__current');
      label.insertBefore(star, cur);
    } else if (!this.hasAttribute('required') && star) star.remove();
  }

  /** @private */
  _applyName() {
    this._applyAccessibleName(this._groupEl(), !!this.getAttribute('label'));
  }

  /** @private swatch variant: "Màu sắc: Titan đen" (+ " — Hết hàng") */
  _applyCurrent() {
    const cur = this.querySelector('.td-choice__label > .td-choice__current');
    if (!cur) return;
    const o = this._optionOf(this._value);
    cur.textContent = o ? `: ${o.label}${o.unavailable ? ` — ${this._noteText(o)}` : ''}` : '';
  }

  /** @protected v0.54.0: the helper note (text or a rich <td-hint>) lives in the footer */
  _helperSlot() {
    const footer = this.querySelector(':scope > .td-choice > .td-field__footer');
    return footer ? { parent: footer, before: null } : super._helperSlot();
  }

  /** @protected */
  _helperChanged() { this._syncFooter(); }

  /** @private */
  _syncFooter() {
    const footer = this.querySelector('.td-choice > .td-field__footer');
    if (footer) footer.hidden = ![...footer.children].some((c) => !c.hidden && !c.hasAttribute('data-td-suppressed'));
  }

  /** @protected the error note goes first in the footer */
  _mountErrorNote(note) {
    const footer = this.querySelector('.td-choice > .td-field__footer');
    if (footer) footer.prepend(note);
    else super._mountErrorNote(note);
  }

  /** @protected helper note id on the radiogroup (the base adds the error id) */
  _describedByIds() {
    return this._helperDescribedByIds();
  }

  /** @protected */
  _applyErrorState() {
    super._applyErrorState();
    this._syncFooter();
  }

  // --- user ---

  /** @private a radio became checked by the user (pointer, Space, arrows) */
  _onUserPick(r) {
    const i = this._radios().indexOf(r);
    const o = this._options[i];
    if (!o || o.value === this._value) return;
    this._value = o.value;
    this._valueSet = true;
    this._applyCurrent();
    this._syncForm();
    if (this.errorMessage && this.errorMessage === this._msg('valueMissing')) this.clearError();
    const detail = () => ({ value: o.value, option: TdChoiceGroup._publicOption(o) });
    fireCallback(this, 'onChange', o.value);
    this.emit('input', detail());
    this.emit('change', detail());
  }

  /**
   * @private The native group moves + checks with the arrows; WebKit does not wrap at the ends (ADR 0023) — the
   * component wraps there itself in every engine (one code path), between ENABLED radios.
   */
  _onKeydown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const r = /** @type {HTMLElement} */ (e.target);
    if (!dir || !r.classList?.contains('td-choice__input')) return;
    const enabled = this._radios().filter((x) => !x.disabled);
    const i = enabled.indexOf(/** @type {HTMLInputElement} */ (r));
    if (i < 0 || enabled.length < 2) return;
    const atEnd = dir > 0 ? i === enabled.length - 1 : i === 0;
    if (!atEnd) return;
    e.preventDefault();
    const next = enabled[dir > 0 ? 0 : enabled.length - 1];
    next.focus();
    next.checked = true;
    this._onUserPick(next);
  }

  // --- form participation ---

  /** @private */
  _syncForm() {
    this._setFormValue(this._value || null, this._value);
    const missing = this.hasAttribute('required') && this._value === '' && this._hasEnabled();
    if (missing) {
      this._setValidity({ valueMissing: true }, this._msg('valueMissing'), this._tabStop() || undefined);
    } else {
      this._setValidity({});
    }
  }

  _captureDefaults() {
    this._defaultValue = this._ssrDefaults ? this._ssrDefaults.value : (this.getAttribute('value') ?? '');
  }

  /** Form reset: the captured default (kept only while it is one of the options), silently. */
  _restoreDefaults() {
    this._value = this._defaultValue;
    this._valueSet = true;
    this._reconcileValue();
    if (!this._initialized) return;
    this._applyChecked();
    this._applyCurrent();
    this._syncForm();
    this._revealChecked();
  }

  _restoreState(state) {
    if (typeof state === 'string') this.setValue(state);
  }

  /** @private once options are known, a value that is not one of them becomes '' (+ one warning) */
  _reconcileValue() {
    if (!this._optionsSet || this._value === '' || this._optionOf(this._value)) return;
    this._warnOnce(`gone:${this._value}`, `td-choice-group: the value (${this._value.length} chars) is not one of the options — cleared.`);
    this._value = '';
  }

  // --- public API ---

  /** @type {string} the selected value ('' = none); setting it = setValue() */
  get value() { return this._value; }
  set value(v) { this.setValue(v); }

  /** @returns {string} */
  getValue() { return this._value; }

  /**
   * Select by value, silently (no event). '' / null clears; a value that is not one of the options → '' + one warning
   * (before the options are known it is kept and checked when they arrive).
   * @param {string|number|null|undefined} v
   */
  setValue(v) {
    this._value = v == null ? '' : String(v);
    this._valueSet = true;
    this._reconcileValue();
    if (!this._initialized) return;
    this._applyChecked();
    this._applyCurrent();
    this._syncForm();
    this._revealChecked();
  }

  /** @type {Array<object>} normalised frozen copies; setting it validates (warnings) and patches / re-renders */
  get options() { return this._options.map((o) => Object.freeze({ ...o })); }

  set options(raw) {
    const { options, warnings } = normalizeOptions(raw, GATES);
    for (const w of warnings) this._warnOnce(`opt:${w}`, `td-choice-group: ${w}`);
    const prev = this._options;
    const samePositions = this._optionsSet && sameValueList(prev, options);
    this._options = options;
    this._optionsSet = true;
    this._reconcileValue();
    if (!this._initialized || !this._groupEl()) return;
    if (samePositions && this._radios().length === options.length) this._patch();
    else this._rerender();
    // required with no enabled option left: valid, and a shown valueMissing error goes (QĐ 6)
    if (!this._hasEnabled() && this.errorMessage && this.errorMessage === this._msg('valueMissing')) this.clearError();
  }

  /** @type {object|null} frozen copy of the selected option */
  get selectedOption() { return TdChoiceGroup._publicOption(this._optionOf(this._value)); }

  /** Focus the group's Tab stop (the selected option, else the first enabled one). */
  focus(options) {
    const t = this._tabStop();
    if (t) t.focus(options);
  }

  /**
   * @private Same value list: update every option in place — the radio node (focus, checked) is kept; its states /
   * describedby change and the FACE is rebuilt (text / hint / note / colour / image).
   */
  _patch() {
    const rs = this._radios();
    // review I1: the focused radio may become disabled (the browser then drops the focus to <body>)
    const active = this.ownerDocument.activeElement;
    const focused = rs.includes(/** @type {HTMLInputElement} */ (active)) ? /** @type {HTMLInputElement} */ (active) : null;
    this._options.forEach((o, i) => {
      const r = rs[i];
      const opt = r.parentElement;
      const tip = this._tooltipOf(o);
      if (tip) opt.setAttribute('data-tooltip', tip);
      else opt.removeAttribute('data-tooltip');
      opt.toggleAttribute('data-unavailable', o.unavailable);
      opt.toggleAttribute('data-disabled', o.disabled);
      const desc = this._describedBy(o);
      if (desc) r.setAttribute('aria-describedby', desc);
      else r.removeAttribute('aria-describedby');
      const face = opt.querySelector(':scope > .td-choice__face');
      if (face) face.innerHTML = this._faceHTML(o);
    });
    fillIconSlots(this, ICON_SLOTS);
    this._variantWarnings();
    this._applyFills();
    this._applyChecked();
    this._applyDisabled();
    this._applyRequired();
    this._applyCurrent();
    this._syncForm();
    if (focused && focused.disabled) this._tabStop()?.focus({ preventScroll: true });
    this.relayout(); // v0.53.1: labels / icons may have changed
  }

  // --- SSR hydrate (contract choice-group@1, ADR 0012 + 0022) ---

  /**
   * Marker `choice-group@<n>` → read the options back from the strict skeleton (root > radiogroup > option labels > radio
   * + face) through normalizeOptions(); adopt only when the schema is 1, no option was refused, no `options` property was
   * assigned before define, and the markup is exactly render()'s for those options (+ the no-JS radio attributes).
   * Otherwise: safe render now, the live choice + focus restored (no event).
   * @returns {boolean}
   */
  canHydrate() {
    const m = ssrMarker(this);
    if (!m || m.name !== 'choice-group') return false;
    let parsed = this._ssrPreflight() ? this._ssrParse() : SSR_OVER;
    if (parsed === SSR_OVER) {
      this._warnOnce('ssr-over', 'td-choice-group: server markup over the limits — not adopted, rendered from scratch.');
      parsed = null;
    }
    const active = this.ownerDocument.activeElement;
    let options = null;
    let warnings = [];
    if (parsed) ({ options, warnings } = normalizeOptions(parsed.raw, GATES));
    const liveValue = parsed ? (parsed.radios.find((r) => r.checked)?.value ?? '') : null;
    if (parsed) this._ssrDefaults = { value: parsed.radios.find((r) => r.defaultChecked)?.value ?? '' };
    const ok = m.schema === 1 && !!parsed && !this._optionsSet && !warnings.length && options.length === parsed.radios.length
      && this._ssrGate(parsed, options);
    if (ok) {
      this._ssrAdopt = { radios: parsed.radios, options, liveValue };
      return true;
    }
    // refused: the component renders from the host (+ the options read back, when the skeleton was readable)
    if (!this._optionsSet && options) {
      for (const w of warnings) this._warnOnce(`opt:${w}`, `td-choice-group: ${w}`);
      this._options = options;
      this._optionsSet = true;
    }
    if (liveValue != null && !this._earlyProps?.has('value')) {
      this._value = liveValue;
      this._valueSet = true;
    }
    this._reconcileValue();
    const inside = !!active && active !== this && this.contains(active);
    this._ssrRestore = { refocus: inside, focusValue: inside && parsed?.radios.includes(active) ? active.value : null };
    return false;
  }

  /** A re-connect renders again (the model — options + value — is the component's after adoption). */
  canRebind() { return false; }

  hydrateExisting() {
    const a = this._ssrAdopt;
    this._ssrAdopt = null;
    if (!a) return;
    this._options = a.options;
    this._optionsSet = true;
    if (!this._earlyProps?.has('value')) {
      this._value = a.liveValue;
      this._valueSet = true;
    }
    this._reconcileValue();
    const note = this.querySelector('.td-choice > .td-field__footer > .td-field-error');
    if (note) this._errorNote = note;
    this._syncForm(); // ElementInternals FIRST…
    for (const r of a.radios) { // …then the radios leave the form: private group, no form owner (same nodes)
      r.name = this._groupName;
      r.setAttribute('form', '');
      r.setAttribute('autocomplete', 'off');
      r.removeAttribute('required');
    }
  }

  /** @protected refused markup was replaced: the focus goes to the radio of the same value (or the Tab stop) */
  _restoreSsrState(state) {
    if (!state.refocus) return;
    const t = (state.focusValue != null && this._radios().find((r) => r.value === state.focusValue && !r.disabled)) || this._tabStop();
    t?.focus({ preventScroll: true });
  }

  /**
   * @private The strict skeleton → the radios + raw option data, or null. Only exact positions are read (an injected
   * control elsewhere is never a state source).
   */
  _ssrPreflight() {
    // firstChild / nextSibling only (no childNodes / children / spreads): the walk stops at the first breach
    const B = SSR_BUDGET;
    let nodes = 0;
    const attrsOk = (el) => {
      const attrs = el.attributes;
      if (attrs.length > B.attrs) return false;
      for (let i = 0; i < attrs.length; i++) {
        const name = attrs[i].name;
        const cap = Object.hasOwn(B.attrCap, name) ? B.attrCap[name] : B.attr;
        if (attrs[i].value.length > cap) return false;
      }
      return true;
    };
    const visit = (parent, depth) => {
      if (depth > B.depth) return false;
      let siblings = 0;
      for (let n = parent.firstChild; n; n = n.nextSibling) {
        if (++nodes > B.nodes || ++siblings > B.siblings) return false;
        if (n.nodeType === 3 || n.nodeType === 8) {
          if (n.length > B.text) return false;
          continue;
        }
        if (n.nodeType !== 1 || !attrsOk(n)) return false;
        if (!visit(n, depth + 1)) return false;
      }
      return true;
    };
    // review r4: the host's own attributes too (read later by the gate / render)
    if (!attrsOk(this) || !visit(this, 1)) return false;
    // review r5: then the EXACT code-point caps of the group attributes (their UTF-16 length is already ≤ 2 × the cap)
    const L = CHOICE_LIMITS;
    const exact = { label: L.groupLabel, 'aria-label': L.groupLabel, 'helper-text': L.helper, 'error-text': L.error, name: L.name,
      id: L.id, class: L.class };
    for (const [name, cap] of Object.entries(exact)) {
      const v = this.getAttribute(name);
      if (v != null && v.length > cap) {
        let n = 0;
        for (const _ of v) if (++n > cap) return false; // eslint-disable-line no-unused-vars
      }
    }
    return true;
  }

  /** @private Bounded parse of the strict skeleton (only after `_ssrPreflight()`); SSR_OVER past a field cap. */
  _ssrParse() {
    // review round 2: bounded BEFORE extraction — only the expected direct-child shape is walked (no deep query), element
    // counts are checked before iterating, every text / attribute is length-checked before it is copied. Over a limit →
    // OVER (not adopted: fresh render + one fixed warning); a wrong shape → null.
    const L = CHOICE_LIMITS;
    const OVER = SSR_OVER;
    if (this.childElementCount !== 1) return null;
    const root = this.firstElementChild;
    if (root.localName !== 'div' || !root.classList.contains('td-choice') || root.childElementCount > 8) return null; // label, options, footer (+ slack: a foreign sibling is refused by the gate, the options stay readable)
    const groups = [...root.children].filter((e) => e.localName === 'div' && e.classList.contains('td-choice__options'));
    if (groups.length !== 1) return null;
    const group = groups[0];
    if (group.childElementCount > L.options) return OVER; // the server never prints more: nothing below is read
    /** text of a leaf span, refused (OVER) past `cap` code points (UTF-16 bound) before it is copied */
    const leafText = (el, cap) => {
      if (el.childElementCount !== 0 || el.childNodes.length > 4) return OVER;
      let n = 0;
      for (const t of el.childNodes) n += t.nodeType === 3 ? t.length : 0;
      return n > 2 * cap ? OVER : el.textContent;
    };
    /** attribute value, refused (OVER) past `cap` code points; null when absent */
    const attr = (el, name, cap) => {
      if (el.attributes.length > 16) return OVER;
      const a = el.getAttributeNode(name);
      if (!a) return null;
      return a.value.length > 2 * cap ? OVER : a.value;
    };
    const radios = [];
    const raw = [];
    for (const l of group.children) {
      if (l.localName !== 'label' || !l.classList.contains('td-choice__option') || l.childElementCount !== 2) return null;
      const r = l.firstElementChild;
      const face = r.nextElementSibling;
      if (r.localName !== 'input' || r.getAttribute('type') !== 'radio' || face.localName !== 'span'
        || !face.classList.contains('td-choice__face') || face.childElementCount > 4) return null;
      const o = { value: attr(r, 'value', L.value) ?? '', label: '', hint: '', swatch: '', image: '', icon: '', unavailableLabel: '',
        disabled: l.hasAttribute('data-disabled'), unavailable: l.hasAttribute('data-unavailable') };
      if (o.value === OVER) return OVER;
      // face: [svg.td-choice__swatch > circle | img.td-choice__image] + texts (button: inside span.td-choice__body)
      let texts = [...face.children];
      const v = texts[0];
      if (v && v.localName === 'svg') {
        if (!v.classList.contains('td-choice__swatch') || v.childElementCount !== 1 || v.firstElementChild.localName !== 'circle') return null;
        o.swatch = attr(v.firstElementChild, 'fill', L.swatch) ?? '';
        texts = texts.slice(1);
      } else if (v && v.localName === 'img') {
        if (!v.classList.contains('td-choice__image')) return null;
        o.image = attr(v, 'src', L.image) ?? '';
        texts = texts.slice(1);
      } else if (v && v.localName === 'span' && v.classList.contains('td-choice__icon')) {
        // v0.52.0 segmented: the icon slot — its content is re-created from the registry on bind (only an <svg> or
        // nothing is accepted inside)
        if (!v.hasAttribute('data-td-icon') || ![...v.childNodes].every((c) => (c.nodeType === 3 && !c.data.trim())
          || (c.nodeType === 1 && c.localName === 'svg' && c.namespaceURI === 'http://www.w3.org/2000/svg'))) return null;
        o.icon = attr(v, 'data-td-icon', L.icon) ?? '';
        texts = texts.slice(1);
      }
      if (o.icon === OVER) return OVER;
      if (o.swatch === OVER || o.image === OVER) return OVER;
      if (texts.length === 1 && texts[0].classList.contains('td-choice__body')) {
        if (texts[0].childElementCount > 3) return null;
        texts = [...texts[0].children];
      }
      if (texts.length < 1 || texts.length > 3) return null;
      for (const t of texts) {
        if (t.localName !== 'span') return null;
        const key = t.classList.contains('td-choice__text') ? 'label' : t.classList.contains('td-choice__hint') ? 'hint'
          : t.classList.contains('td-choice__note') ? 'note' : null;
        if (!key) return null;
        const txt = leafText(t, key === 'note' ? L.note : L[key]);
        if (txt === OVER) return OVER;
        if (key === 'note') o.unavailableLabel = t.hasAttribute('data-td-custom') ? txt : '';
        else o[key] = txt;
      }
      raw.push(o);
      radios.push(/** @type {HTMLInputElement} */ (r));
    }
    return { root, group, radios, raw };
  }


  /** @private exactly render()'s tree for `options` (+ the no-JS radio attributes / server state texts) */
  _ssrGate(parsed, options) {
    const tpl = document.createElement('template');
    const prev = this._options;
    this._options = options;
    try {
      tpl.innerHTML = this.render();
    } finally {
      this._options = prev;
    }
    const want = tpl.content.firstElementChild;
    if (!ssrSameAttrs(parsed.root, want)) return false;
    const have = ssrContentNodes(parsed.root);
    const need = [...want.children];
    if (have.length !== need.length || have.some((n) => n.nodeType !== 1)) return false;
    const partsOk = need.every((w, i) => {
      const l = /** @type {Element} */ (have[i]);
      if (w.classList.contains('td-choice__label')) return this._ssrLabelOk(l, w);
      if (w.classList.contains('td-choice__options')) return this._ssrGroupOk(l, w, options);
      return this._ssrFooterOk(l);
    });
    if (!partsOk) return false;
    const controls = [...this.querySelectorAll(FORM_ASSOCIATED)];
    return controls.length === parsed.radios.length && controls.every((c, i) => c === parsed.radios[i]);
  }

  /** @private label div: text, [star ⇔ required], [current span ⇔ swatch] */
  _ssrLabelOk(l, w) {
    if (l.localName !== 'div' || !ssrSameAttrs(l, w)) return false;
    const nodes = ssrContentNodes(l);
    const cur = this._variant() === 'swatch' ? nodes.pop() : null; // (segmented: no current line)
    if (cur && !(cur.nodeType === 1 && cur.localName === 'span' && ssrClassKey(cur) === 'td-choice__current'
      && cur.attributes.length === 2 && cur.getAttribute('aria-hidden') === 'true' && cur.children.length === 0)) return false;
    const star = nodes.length && nodes[nodes.length - 1].nodeType === 1 ? nodes.pop() : null;
    if (!!star !== this.hasAttribute('required')) return false;
    if (star && !(star.localName === 'span' && ssrClassKey(star) === 'td-field__required' && star.attributes.length === 2
      && star.getAttribute('aria-hidden') === 'true' && star.children.length === 0 && star.textContent === ' *')) return false;
    return nodes.every((n) => n.nodeType === 3) && nodes.map((n) => n.data).join('') === (this.getAttribute('label') || '');
  }

  /** @private the radiogroup + one option label per option (radio attribute allowlist, face exactly render()'s) */
  _ssrGroupOk(g, w, options) {
    if (g.localName !== 'div' || ssrClassKey(g) !== ssrClassKey(w) || g.getAttribute('role') !== 'radiogroup') return false;
    if (![...g.attributes].every((a) => GROUP_ATTRS.has(a.name))) return false;
    if (w.hasAttribute('aria-labelledby') && g.getAttribute('aria-labelledby') !== w.getAttribute('aria-labelledby')) return false;
    const have = ssrContentNodes(g);
    if (have.length !== options.length || have.length !== w.children.length) return false;
    const name = this.getAttribute('name') || '';
    return options.every((o, i) => {
      const l = /** @type {Element} */ (have[i]);
      const wl = w.children[i];
      if (l.nodeType !== 1 || !ssrSameAttrs(l, wl)) return false;
      const parts = ssrContentNodes(l);
      if (parts.length !== 2 || parts.some((n) => n.nodeType !== 1)) return false;
      const [r, face] = /** @type {Element[]} */ (parts);
      const wr = wl.children[0];
      if (![...r.attributes].every((a) => RADIO_ATTRS.has(a.name))) return false;
      if (ssrClassKey(r) !== 'td-choice__input' || r.id !== wr.id || r.getAttribute('value') !== o.value
        || r.getAttribute('aria-labelledby') !== wr.getAttribute('aria-labelledby')
        || r.getAttribute('aria-describedby') !== wr.getAttribute('aria-describedby')) return false;
      // the no-JS form attributes still agree with the host (a nameless group: the private server name + no form owner)
      const nameOk = name ? r.getAttribute('name') === name && !r.hasAttribute('form')
        : r.getAttribute('name') === `${this.id}-group` && r.getAttribute('form') === '';
      if (!nameOk || r.hasAttribute('autocomplete')) return false;
      if (r.hasAttribute('required') !== this.hasAttribute('required')) return false;
      if (r.hasAttribute('disabled') !== (this.hasAttribute('disabled') || o.disabled)) return false;
      return this._ssrSame(face, wl.children[1], o);
    });
  }

  /**
   * @private A face part equals render()'s: same tag / attributes / children; the swatch circle may carry the option's
   * own `fill`; an image `src` may be the server's (unnormalised) form of the option's URL; the default note text is
   * state (not compared).
   */
  _ssrSame(live, want, o) {
    if (live.nodeType !== want.nodeType) return false;
    if (live.nodeType === 3) return live.data === want.data;
    if (live.localName !== want.localName || live.namespaceURI !== want.namespaceURI) return false;
    // v0.52.0: an icon slot is compared by its attributes (its <svg> was checked by the parse and is re-created on bind)
    if (want.nodeType === 1 && want.hasAttribute('data-td-icon')) return ssrSameAttrs(live, want);
    if (want.localName === 'circle') {
      const fill = live.getAttribute('fill');
      if ((o.swatch ? fill !== o.swatch : fill !== null) || live.attributes.length !== want.attributes.length + (o.swatch ? 1 : 0)) return false;
      if (![...want.attributes].every((a) => live.getAttribute(a.name) === a.value)) return false;
      return live.childNodes.length === 0;
    }
    if (want.localName === 'img') {
      if (live.attributes.length !== want.attributes.length || safeMediaUrl(live.getAttribute('src')) !== want.getAttribute('src')) return false;
      return [...want.attributes].every((a) => a.name === 'src' || live.getAttribute(a.name) === a.value) && live.childNodes.length === 0;
    }
    if (!ssrSameAttrs(live, want)) return false;
    const a = ssrContentNodes(live);
    const b = ssrContentNodes(want);
    if (want.classList?.contains('td-choice__note') && !o.unavailableLabel) return a.length <= 1 && a.every((n) => n.nodeType === 3);
    return a.length === b.length && a.every((n, i) => this._ssrSame(n, b[i], o));
  }

  /** @private footer: [error note ⇔ an error shows] + the note div (text only) */
  _ssrFooterOk(f) {
    if (f.localName !== 'div' || ssrClassKey(f) !== 'td-field__footer'
      || ![...f.attributes].every((a) => a.name === 'class' || a.name === 'hidden')) return false;
    const have = ssrContentNodes(f);
    const note = have.length > 0 && ssrIsErrorNote(have[0]);
    if (note !== !!this.errorMessage) return false;
    if (note) have.shift();
    return have.length === 1 && have[0].nodeType === 1 && have[0].localName === 'div' && ssrClassKey(have[0]) === 'td-field__note'
      && have[0].id === `${this.id}-note` && have[0].children.length === 0
      && [...have[0].attributes].every((a) => ['class', 'id', 'hidden'].includes(a.name));
  }

  /**
   * @private v0.52.0: option fields the current variant does not show — one warning per kind, counts only (never a value):
   * segmented / tiles ignore swatch / image; segmented needs an icon per option when icon-only; icon shows only in
   * segmented and tiles (v0.87.0).
   */
  _variantWarnings() {
    const variant = this._variant();
    const seg = variant === 'segmented';
    const iconic = seg || variant === 'tiles';
    const n = (f) => this._options.filter(f).length;
    const visual = iconic ? n((o) => o.swatch || o.image) : 0;
    if (visual) this._warnOnce(`${variant}-visual`, `td-choice-group: ${visual} option(s) with swatch / image — not shown by the ${variant} variant.`);
    const icons = iconic ? 0 : n((o) => o.icon);
    if (icons) this._warnOnce(`icon-${variant}`, `td-choice-group: ${icons} option icon(s) ignored — icons show only in variant="segmented" / "tiles".`);
    const bare = seg && this.hasAttribute('icon-only') ? n((o) => !o.icon) : 0;
    if (bare) this._warnOnce('seg-bare', `td-choice-group: icon-only — ${bare} option(s) without a valid icon keep their visible label.`);
  }

  /** @private */
  _warnOnce(key, msg) {
    if (this._warned.has(key)) return;
    this._warned.add(key);
    console.warn(msg);
  }
}

defineCallbackProps(TdChoiceGroup, ['onChange']);

if (!customElements.get('td-choice-group')) {
  customElements.define('td-choice-group', TdChoiceGroup);
}
