import { LAYERS, register as registerLayer, bridgeTheme } from '../utils/layers.js';
import { placeFloating, isReferenceHidden, watchReference } from '../utils/floating.js';
import { safeColor } from '../utils/css-safe.js';
import { pickPole } from '../theme/color.js';

/**
 * TdTooltip — global tooltip singleton with auto-init. Token-native (needs td.css; styles:
 * src/styles/components/tooltip.css). Any element with `data-tooltip="text"` gets a tooltip. v0.14.0:
 * dwp look + behaviour in glass, td a11y kept.
 *
 * Declarative API: `data-tooltip`, `data-tooltip-position="top|bottom|left|right"` (default top; flips to the
 * opposite side when it does not fit, then clamps into the viewport), `data-tooltip-color` (solid custom chip;
 * validated with safeColor), `data-tooltip-text-color` (only with `data-tooltip-color`; default = black/white by WCAG
 * contrast), `data-tooltip-align="start|center|end"` (v0.21.0: alignment of wrapped text; default
 * `--td-tooltip-text-align: center`; unknown values ignored). dwp aliases (dwp markup works unchanged): `data-dwp-tooltip` (text), `data-tooltip-pos` /
 * `data-dwp-tooltip-pos` (side). When both spellings are present the td one (`data-tooltip`,
 * `data-tooltip-position`) wins — a present but empty `data-tooltip` therefore disables a `data-dwp-tooltip`.
 * v0.107.0: a line break in the text (`&#10;` in the attribute) breaks the line (`--td-tooltip-white-space: pre-line`);
 * the shown text is trimmed; multi-line text aligns to the start (`--td-tooltip-multiline-align`) unless
 * `data-tooltip-align` is set. Still text only (textContent), the accessible name collapses whitespace as before.
 *
 * DOM contract (one element, portaled to <body>):
 *   <div id="td-tooltip" class="td-tooltip td-glass-surface td-glass-surface--strong" role="tooltip" hidden
 *        [data-state="open"] data-placement="top|bottom|left|right" [data-custom] [data-align="start|center|end"]
 *        [data-multiline]>
 *     <span class="td-tooltip__content">{text}</span>
 *   </div>
 *   The arrow is `.td-tooltip::after` (same element → same fill/edge, no own backdrop-filter). Geometry via CSSOM:
 *   top/left, `--td-tooltip-arrow-x` (top/bottom) or `--td-tooltip-arrow-y` (left/right) = the trigger centre in the
 *   chip's padding box, so the arrow keeps pointing at the trigger when the chip is clamped to the viewport.
 *   trigger while shown: aria-describedby="{existing ids} td-tooltip" (own id only; removed on hide)
 *
 * Behaviour (dwp; v0.36.2 touch rule, ADR 0019): shows on pointerenter of a MOUSE or PEN (a touch pointerenter is
 * ignored) and on any focus EXCEPT the one a tap gives the trigger (a touch pointerdown on a trigger is remembered per
 * trigger; a focusin on that same trigger within TOUCH_FOCUS_MS is the tap's — Chromium / Android focus a tapped
 * <button>); keyboard and programmatic focus still show it. v0.164.0: a focus that is not :focus-visible within
 * POINTER_FOCUS_MS of a mouse / pen press is skipped (`TdTooltip.pointerFocus = 'show'` restores the old behaviour). A tooltip is never required information. Hides on
 * pointerleave of the trigger after a short grace so the pointer can move ONTO the chip (hoverable, WCAG 1.4.13),
 * on focusout, any scroll (capture), resize, window blur, Escape (layer registry: tooltip layer 10510, keyboard boundary
 * without Tab handling, so Escape over a modal hides only the tooltip) or when the trigger leaves the DOM. No
 * auto-hide timer. td a11y refinements: while the trigger holds KEYBOARD focus (:focus-visible) pointerleave does
 * not hide it and a scroll (e.g. the browser scrolling the focused trigger into view) repositions instead of hiding;
 * a lifted finger is not a hover-out; a tap elsewhere hides a shown chip.
 *
 * Accessible-name policy (D15, deterministic and conservative) — names are touched ONLY for supported triggers:
 * native <button>, <a href>, input[type=button|submit|reset|image], and elements whose explicit role is
 * button|link|tab|menuitem. Any other element/role keeps its name and `title` untouched (the tooltip is still shown
 * and linked as a description).
 *  - named (see `_accessibleName`) → `title` removed; tooltip = description while shown (skipped when equal to the name)
 *  - unnamed + non-empty `title` → `title` moved to `aria-label` (`data-td-tooltip-named="title"`)
 *  - unnamed, no `title` → tooltip text becomes `aria-label` (`data-td-tooltip-named="tooltip"`) + console.warn
 */

const TIP_ID = 'td-tooltip';
const HIDE_GRACE_MS = 100;
/** v0.36.2: a focusin this soon (ms) after a touch press on the same trigger is the tap's focus — no tooltip */
const TOUCH_FOCUS_MS = 1000;
/** trigger → time of the last touch pointerdown on it */
const lastTouch = new WeakMap();
/** v0.164.0 (garagesale): a focusin this soon (ms) after a mouse / pen press anywhere, on a trigger that is not
 *  :focus-visible, is a pointer interaction's side effect (e.g. TdMenu giving focus back to its trigger) — no tooltip */
const POINTER_FOCUS_MS = 1000;
/** time of the last mouse / pen pointerdown on the document (Date.now(); -Infinity before any) */
let lastPointerPress = -Infinity;
/** v0.21.0: `data-tooltip-align` values mirrored onto the chip as `data-align` (anything else → token default). */
const ALIGNS = ['start', 'center', 'end'];
const EDGE = 8;
/** Trigger selector: td attribute + dwp alias. */
const TRIGGER = '[data-tooltip], [data-dwp-tooltip]';
const SIDES = new Set(['top', 'bottom', 'left', 'right']);
const SUPPORTED_ROLES = new Set(['button', 'link', 'tab', 'menuitem']);
const INPUT_BUTTON_TYPES = new Set(['button', 'submit', 'reset']);
/** UA wording for value-less submit/reset inputs (their accessible name). */
const INPUT_DEFAULT_NAME = { submit: 'Submit', reset: 'Reset' };

const clean = (s) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '');

/**
 * Which supported trigger kind `el` is, or null (unsupported → names/title untouched).
 * @param {Element} el
 * @returns {'button'|'link'|'input-button'|'input-image'|'role'|null}
 */
function triggerKind(el) {
  const role = clean(el.getAttribute('role') || '').split(' ')[0].toLowerCase();
  if (role && !SUPPORTED_ROLES.has(role)) return null; // role override (e.g. presentation, switch) → hands off
  const tag = el.localName;
  if (tag === 'button') return 'button';
  if (tag === 'a' && el.hasAttribute('href')) return 'link';
  if (tag === 'input') {
    const type = (el.getAttribute('type') || 'text').trim().toLowerCase();
    if (INPUT_BUTTON_TYPES.has(type)) return 'input-button';
    if (type === 'image') return 'input-image';
  }
  return role ? 'role' : null;
}

/** Text of `root` for name-from-content: skips hidden subtrees and the tooltip itself; counts img alt / svg labels. */
function contentText(root) {
  let out = '';
  const walk = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) { out += child.nodeValue; continue; }
      if (child.nodeType !== 1) continue;
      const el = /** @type {Element} */ (child);
      if (el.id === TIP_ID || el.hidden || el.getAttribute('aria-hidden') === 'true') continue;
      const tag = el.localName;
      if (tag === 'script' || tag === 'style' || tag === 'template') continue;
      if (tag === 'img') { out += ` ${el.getAttribute('alt') || ''} `; continue; }
      if (tag === 'svg' || el.getAttribute('role') === 'img') {
        out += ` ${el.getAttribute('aria-label') || ''} `;
        continue;
      }
      out += ' ';
      walk(el);
      out += ' ';
    }
  };
  walk(root);
  return clean(out);
}

/** Whether `el` has keyboard-style focus (:focus-visible; engines without it count as keyboard). */
function isKeyboardFocus(el) {
  try { return el.matches(':focus-visible'); } catch { return true; }
}

/** Whether `el` is a tooltip trigger (td or dwp attribute). */
const isTrigger = (el) => el.hasAttribute('data-tooltip') || el.hasAttribute('data-dwp-tooltip');

/** Clamp `v` into [min, max]; the midpoint when the range is empty. */
const clamp = (v, min, max) => (min > max ? (min + max) / 2 : Math.max(min, Math.min(v, max)));

export class TdTooltip {
    /**
     * v0.164.0 (garagesale): what a focus that is NOT :focus-visible does within 1000 ms of a mouse / pen press anywhere
     * on the page. 'skip' (default) = no tooltip (e.g. TdMenu returns focus to its trigger after a mouse pick);
     * 'show' = the old behaviour (any focus shows). Keyboard focus (:focus-visible), hover and touch are unchanged.
     * @type {'skip'|'show'}
     */
    static pointerFocus = 'skip';

    constructor() {
        /** @type {HTMLElement|null} the tooltip root (public field, read by tests) */
        this.tooltip = null;
        /** @type {HTMLElement|null} */
        this.tooltipContent = null;
        /** @type {null} kept for shape compatibility — the arrow is the CSS pseudo-element `.td-tooltip::after` */
        this.tooltipArrow = null;
        /** @type {HTMLElement|null} */
        this.currentElement = null;
        /** @type {boolean} */
        this.isVisible = false;
        /** @type {ReturnType<typeof setTimeout>|null} */
        this.hideTimeout = null;
        /** @type {PointerEvent|null} */
        this.lastMouseEvent = null;
        this._inited = false;
        /** @type {MutationObserver|null} */
        this._observer = null;
        /** @type {AbortController|null} */
        this._abort = null;
        /** @type {{ release(): void }|null} layer registration while shown */
        this._layer = null;
        /** @type {HTMLElement|null} trigger whose aria-describedby carries our id */
        this._describedEl = null;
        this._pointerIn = false;
        this._focusIn = false;
        this._rafReposition = 0;
        /** @type {ReturnType<typeof setTimeout>|null} fade-out → [hidden] */
        this._fadeTimeout = null;
        /** @type {WeakSet<Element>} triggers already warned about (unnamed) */
        this._warned = new WeakSet();
    }

    /** Initialize the tooltip system (idempotent): element, listeners, title/name observer. */
    init() {
        if (this._inited || typeof document === 'undefined') return;
        this._inited = true;
        this.createTooltipElement();
        this.bindEvents();
        this.preventNativeTooltipConflicts();
    }

    /** Create (or adopt) the singleton tooltip element on <body>. */
    createTooltipElement() {
        let el = /** @type {HTMLElement|null} */ (document.getElementById(TIP_ID));
        if (!el || !el.classList.contains('td-tooltip')) {
            el = document.createElement('div');
            el.id = TIP_ID;
            el.className = 'td-tooltip td-glass-surface td-glass-surface--strong';
            el.setAttribute('role', 'tooltip');
            el.hidden = true;
            const content = document.createElement('span');
            content.className = 'td-tooltip__content';
            el.appendChild(content);
        }
        if (!el.isConnected) document.body.appendChild(el);
        this.tooltip = el;
        this.tooltipContent = el.querySelector('.td-tooltip__content');
    }

    /** Bind document/window listeners (all removed by disconnect()). */
    bindEvents() {
        this._abort = new AbortController();
        const opts = { capture: true, signal: this._abort.signal };

        document.addEventListener('pointerenter', (e) => {
            this.lastMouseEvent = e;
            const t = e.target;
            if (!(t instanceof Element)) return;
            if (this.tooltip && (t === this.tooltip || this.tooltip.contains(t))) {
                if (this.isVisible) { this._pointerIn = true; this._cancelHide(); }
                return;
            }
            if (e.pointerType === 'touch') return; // v0.36.2: a finger never hovers
            const trigger = /** @type {HTMLElement|null} */ (t.closest(TRIGGER));
            if (!trigger || !this.getTooltipContent(trigger)) return;
            if (trigger === this.currentElement && this.isVisible) {
                this._pointerIn = true;
                this._cancelHide();
                return;
            }
            this.show(trigger);
            this._pointerIn = true;
        }, opts);

        document.addEventListener('pointerleave', (e) => {
            if (!this.isVisible) return;
            this.lastMouseEvent = e;
            // `matches`-style (dwp fix): only leaving the trigger itself or the tooltip counts (icon ↔ text moves
            // inside a button fire pointerleave on the child, which is ignored).
            if (e.target !== this.currentElement && e.target !== this.tooltip) return;
            this._pointerIn = false;
            // A lifted finger always "leaves": a touch-shown chip stays until focusout / tap elsewhere / scroll.
            if (e.pointerType === 'touch') return;
            this._scheduleHide();
        }, opts);

        document.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' || e.pointerType === 'pen') lastPointerPress = Date.now();
            if (e.pointerType === 'touch' && e.target instanceof Element) {
                const tr = e.target.closest(TRIGGER);
                if (tr) lastTouch.set(tr, Date.now()); // v0.36.2: its focus is the tap's (focusin below)
            }
            if (!this.isVisible || !(e.target instanceof Node)) return;
            const cur = this.currentElement;
            if ((cur && cur.contains(e.target)) || (this.tooltip && this.tooltip.contains(e.target))) return;
            this.hide(); // a tap / click elsewhere
        }, opts);

        document.addEventListener('focusin', (e) => {
            const t = e.target;
            if (!(t instanceof Element)) return;
            const trigger = /** @type {HTMLElement|null} */ (t.closest(TRIGGER));
            if (!trigger || !this.getTooltipContent(trigger)) return;
            if (Date.now() - (lastTouch.get(trigger) ?? -Infinity) < TOUCH_FOCUS_MS) return; // v0.36.2: a tap's focus
            // v0.164.0 (garagesale): focus that is not keyboard-style, right after a mouse / pen press = no tooltip
            if (TdTooltip.pointerFocus !== 'show' && Date.now() - lastPointerPress < POINTER_FOCUS_MS && !isKeyboardFocus(t)) return;
            if (trigger !== this.currentElement || !this.isVisible) this.show(trigger); // any other focus (dwp)
            this._focusIn = true;
            this._cancelHide();
        }, opts);

        document.addEventListener('focusout', (e) => {
            const cur = this.currentElement;
            if (!cur || !this.isVisible || !(e.target instanceof Node) || !cur.contains(e.target)) return;
            const next = e.relatedTarget;
            if (next instanceof Node && cur.contains(next)) return;
            this._focusIn = false;
            this._scheduleHide();
        }, opts);

        document.addEventListener('scroll', () => {
            if (!this.isVisible) return;
            if (!this._keyboardFocused()) { this.hide(); return; }
            if (this._rafReposition) return; // keyboard focus: follow the trigger (focus scrolls it into view)
            this._rafReposition = requestAnimationFrame(() => {
                this._rafReposition = 0;
                if (this.isVisible && this.currentElement) this.position(this.currentElement);
            });
        }, opts);
        window.addEventListener('resize', () => { if (this.isVisible) this.hide(); }, { signal: this._abort.signal });
        window.addEventListener('blur', () => { if (this.isVisible) this.hide(); }, { signal: this._abort.signal });
    }

    /**
     * Apply the naming policy to every current [data-tooltip] trigger and observe additions / title and
     * data-tooltip changes (replaces the old blind `title` stripping).
     */
    preventNativeTooltipConflicts() {
        document.querySelectorAll(TRIGGER).forEach((el) => this._prepare(/** @type {HTMLElement} */ (el)));
        if (typeof MutationObserver === 'undefined' || !document.body) return;
        this._observer = new MutationObserver((records) => {
            for (const m of records) {
                if (m.type === 'attributes') {
                    const el = /** @type {HTMLElement} */ (m.target);
                    if (!el.isConnected || !isTrigger(el)) continue;
                    this._prepare(el);
                    if (el === this.currentElement && this.isVisible) this._refreshContent(el);
                    continue;
                }
                m.addedNodes.forEach((node) => {
                    if (node.nodeType !== 1 || !node.isConnected) return; // removed again in the same batch
                    const el = /** @type {Element} */ (node);
                    if (isTrigger(el)) this._prepare(/** @type {HTMLElement} */ (el));
                    el.querySelectorAll(TRIGGER).forEach((c) => this._prepare(/** @type {HTMLElement} */ (c)));
                });
            }
            if (this.currentElement && !this.currentElement.isConnected) this.hide();
        });
        this._observer.observe(document.body, {
            childList: true, subtree: true, attributes: true, attributeFilter: ['title', 'data-tooltip', 'data-dwp-tooltip'],
        });
    }

    /** Full teardown: listeners, observer, layer registration, element. `init()` may be called again. */
    disconnect() {
        this.hide();
        if (this._abort) { this._abort.abort(); this._abort = null; }
        if (this._observer) { this._observer.disconnect(); this._observer = null; }
        if (this._rafReposition) { cancelAnimationFrame(this._rafReposition); this._rafReposition = 0; }
        this._cancelFade();
        this._dropBridge();
        if (this.tooltip) this.tooltip.remove();
        this.tooltip = null;
        this.tooltipContent = null;
        this._inited = false;
    }

    /**
     * Show the tooltip for `element` (text from data-tooltip, set as text — never HTML).
     * @param {HTMLElement} element
     */
    show(element) {
        const content = this.getTooltipContent(element);
        if (!content) return;
        if (!this.tooltip || !this.tooltip.isConnected) this.createTooltipElement();
        this._cancelHide();
        this._cancelFade();
        this._dropBridge();

        if (this.currentElement && this.currentElement !== element) this._unlink();
        this.currentElement = element;
        this._pointerIn = false;
        const active = document.activeElement;
        this._focusIn = !!active && element.contains(active);
        this._prepare(element);

        const tip = /** @type {HTMLElement} */ (this.tooltip);
        this._refreshContent(element);
        // v0.42.0 (ADR 0020): the chip follows the trigger's theme scope (after the custom chip colours: those win)
        this._unbridge = bridgeTheme(tip, element);
        tip.hidden = false;
        tip.removeAttribute('data-state');
        this.position(element);
        if (this.currentElement !== element) return; // reference hidden → position() hid it

        this._link(element, content);
        if (this._layer && this._layerAnchor !== element) { // switched trigger: re-register with the new anchor
            this._layer.release();
            this._layer = null;
        }
        if (!this._layer) {
            const layer = registerLayer({
                layer: LAYERS.tooltip,
                element: tip,
                onEscape: () => { this.hide(); return true; },
                // v0.21.1 Escape hand-off: a tooltip that merely shows on hover above an open dropdown / menu lets the
                // popup take Escape; it takes it when it is the newest boundary or its trigger has focus (WCAG 1.4.13).
                wantsEscape: () => layer.isNewest()
                    || (!!this.currentElement && this.currentElement.contains(document.activeElement)),
                // v0.21.1: hidden at once under ANY newer blocking layer (a hover tooltip has no blur / inert path)
                anchor: element,
                onCovered: () => this.hide(),
                coverAlways: true,
            });
            this._layer = layer;
            this._layerAnchor = element;
        }
        if (this._unwatchRef) this._unwatchRef();
        // trigger hidden without a scroll (display:none, tab switch), removed, or moved by an entry transition
        this._unwatchRef = watchReference(element, () => {
            if (this.isVisible && this.currentElement === element) this.position(element);
        });
        this.isVisible = true;
        requestAnimationFrame(() => {
            if (this.currentElement === element && this.isVisible) tip.setAttribute('data-state', 'open');
        });
    }

    /**
     * Hide the tooltip and reset state (releases the layer registration and the description link). The chip fades out
     * (opacity, `--td-tooltip-dur`; pointer-inert meanwhile) and gets [hidden] when the fade ends.
     */
    hide() {
        this._cancelHide();
        const tip = this.tooltip;
        if (tip && !tip.hidden) {
            const dur = tip.getAttribute('data-state') === 'open' ? this._fadeMs(tip) : 0;
            tip.removeAttribute('data-state');
            this._cancelFade();
            if (dur > 0) {
                this._fadeTimeout = setTimeout(() => {
                    this._fadeTimeout = null;
                    if (!this.isVisible && this.tooltip) { this.tooltip.hidden = true; this._dropBridge(); }
                }, dur);
            } else {
                tip.hidden = true;
                this._dropBridge();
            }
        } else {
            this._dropBridge();
        }
        this._unlink();
        if (this._layer) { this._layer.release(); this._layer = null; this._layerAnchor = null; }
        if (this._unwatchRef) { this._unwatchRef(); this._unwatchRef = null; }
        this.isVisible = false;
        this.currentElement = null;
        this._pointerIn = false;
        this._focusIn = false;
    }

    /**
     * Place the tooltip against `element` (position: fixed, CSSOM geometry): the preferred side (td/dwp position
     * attribute, default top), flipped to the opposite side when it does not fit, clamped into the viewport (8 px).
     * top/bottom → placeFloating; left/right → beside the trigger when that side (or the opposite one) fits, else
     * placeFloating on top. Then points the arrow at the trigger centre. Hides when the trigger is not rendered /
     * scrolled out of view.
     * @param {HTMLElement} element
     */
    position(element) {
        const tip = this.tooltip;
        if (!tip) return;
        const rect = element.getBoundingClientRect();
        if (!element.isConnected || isReferenceHidden(rect, element)) { this.hide(); return; }
        const s = tip.style;
        s.setProperty('left', '0px'); // measure at natural width (fixed + left:0 → full shrink-to-fit room)
        s.setProperty('top', '0px');
        const gap = parseFloat(getComputedStyle(tip).getPropertyValue('--td-tooltip-gap')) || 8;
        const pos = this.getTooltipPosition(element);
        let side = null;

        if (pos === 'left' || pos === 'right') {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const w = tip.offsetWidth;
            const h = tip.offsetHeight;
            const room = { left: rect.left - gap - EDGE, right: vw - rect.right - gap - EDGE };
            const other = pos === 'left' ? 'right' : 'left';
            side = w <= room[pos] ? pos : (w <= room[other] ? other : null);
            if (side) {
                const left = side === 'left' ? rect.left - gap - w : rect.right + gap;
                const top = Math.max(EDGE, Math.min(rect.top + rect.height / 2 - h / 2, vh - h - EDGE));
                s.setProperty('left', `${Math.round(left)}px`);
                s.setProperty('top', `${Math.round(top)}px`);
            }
        }
        if (!side) {
            side = placeFloating(element, tip, { side: pos === 'bottom' ? 'bottom' : 'top', width: 'auto', gap }).side;
        }
        tip.setAttribute('data-placement', side);
        this._placeArrow(rect, side);
    }

    /**
     * Point the arrow at the trigger centre (CSSOM `--td-tooltip-arrow-x|y`, padding-box px), kept clear of the
     * rounded corners — also when the chip was clamped to the viewport.
     * @private
     * @param {DOMRect} rect trigger rect
     * @param {string} side placement
     */
    _placeArrow(rect, side) {
        const tip = /** @type {HTMLElement} */ (this.tooltip);
        const t = tip.getBoundingClientRect();
        const cs = getComputedStyle(tip);
        const size = parseFloat(cs.getPropertyValue('--td-tooltip-arrow-size')) || 8;
        const inset = (parseFloat(cs.borderTopLeftRadius) || 0) + size * 0.75;
        const px = (v) => `${Math.round(v * 10) / 10}px`;
        if (side === 'left' || side === 'right') {
            const y = clamp(rect.top + rect.height / 2 - t.top, inset, t.height - inset) - tip.clientTop;
            tip.style.setProperty('--td-tooltip-arrow-y', px(y));
            tip.style.removeProperty('--td-tooltip-arrow-x');
        } else {
            const x = clamp(rect.left + rect.width / 2 - t.left, inset, t.width - inset) - tip.clientLeft;
            tip.style.setProperty('--td-tooltip-arrow-x', px(x));
            tip.style.removeProperty('--td-tooltip-arrow-y');
        }
    }

    /** @returns {boolean} whether the pointer is over the current trigger or the tooltip */
    isCurrentlyHovering() {
        return this.isVisible && this._pointerIn;
    }

    /**
     * Whether mouse event coordinates are within an element's bounds.
     * @param {MouseEvent} event
     * @param {Element} element
     * @returns {boolean}
     */
    isMouseOverElement(event, element) {
        if (!event || !element) return false;
        const rect = element.getBoundingClientRect();
        const x = event.clientX, y = event.clientY;
        return (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
    }

    /**
     * Tooltip text: `data-tooltip`, else the dwp alias `data-dwp-tooltip` (a present `data-tooltip` always wins).
     * @param {HTMLElement} element
     * @returns {string|null}
     */
    getTooltipContent(element) {
        if (!element || typeof element.getAttribute !== 'function') return null;
        const text = element.hasAttribute('data-tooltip')
            ? element.getAttribute('data-tooltip')
            : element.getAttribute('data-dwp-tooltip');
        return text || null;
    }

    /**
     * Preferred side: `data-tooltip-position`, else the aliases `data-tooltip-pos` / `data-dwp-tooltip-pos`; default
     * top. The first attribute holding a valid side wins.
     * @param {HTMLElement} element
     * @returns {'top'|'bottom'|'left'|'right'}
     */
    getTooltipPosition(element) {
        for (const a of ['data-tooltip-position', 'data-tooltip-pos', 'data-dwp-tooltip-pos']) {
            const v = (element.getAttribute(a) || '').trim().toLowerCase();
            if (SIDES.has(v)) return /** @type {'top'|'bottom'|'left'|'right'} */ (v);
        }
        return 'top';
    }

    /**
     * Accessible name of a SUPPORTED trigger from its type-specific sources (each counts only when non-empty).
     * Unsupported elements → '' (never inspected).
     * @param {HTMLElement} el
     * @returns {string}
     */
    _accessibleName(el) {
        const kind = triggerKind(el);
        if (!kind) return '';
        const ids = clean(el.getAttribute('aria-labelledby') || '');
        if (ids) {
            const text = clean(ids.split(' ').map((id) => {
                const ref = document.getElementById(id);
                return ref ? ref.textContent : '';
            }).join(' '));
            if (text) return text;
        }
        const aria = clean(el.getAttribute('aria-label') || '');
        if (aria) return aria;
        if (kind === 'button' || kind === 'input-button' || kind === 'input-image') {
            const labels = /** @type {HTMLButtonElement|HTMLInputElement} */ (el).labels;
            if (labels && labels.length) {
                const text = clean([...labels].map((l) => contentText(l)).join(' '));
                if (text) return text;
            }
        }
        if (kind === 'button' || kind === 'link' || kind === 'role') return contentText(el);
        if (kind === 'input-button') {
            const value = clean(el.getAttribute('value') || '');
            if (value) return value;
            const type = (el.getAttribute('type') || '').trim().toLowerCase();
            return INPUT_DEFAULT_NAME[type] || '';
        }
        return clean(el.getAttribute('alt') || ''); // input[type=image]: alt only, never value
    }

    /** @private apply the D15 naming policy to one trigger (idempotent). */
    /** @private v0.42.0: undo the theme bridge of the last shown chip (once it is hidden or re-shown). */
    _dropBridge() {
        if (this._unbridge) { this._unbridge(); this._unbridge = null; }
    }

    _prepare(el) {
        if (!triggerKind(el)) return; // unsupported: names and title untouched
        const text = clean(this.getTooltipContent(el) || '');
        if (el.getAttribute('data-td-tooltip-named') === 'tooltip') {
            // we named it from data-tooltip: keep it in sync (a site-set title now wins as the better name)
            const title = clean(el.getAttribute('title') || '');
            if (title) {
                el.setAttribute('aria-label', title);
                el.setAttribute('data-td-tooltip-named', 'title');
                el.removeAttribute('title');
            } else if (text && el.getAttribute('aria-label') !== text) {
                el.setAttribute('aria-label', text);
            }
            return;
        }
        if (this._accessibleName(el)) {
            if (el.hasAttribute('title')) el.removeAttribute('title');
            return;
        }
        const title = clean(el.getAttribute('title') || '');
        if (title) {
            el.setAttribute('aria-label', title);
            el.setAttribute('data-td-tooltip-named', 'title');
            el.removeAttribute('title');
            return;
        }
        if (!text) return;
        el.setAttribute('aria-label', text);
        el.setAttribute('data-td-tooltip-named', 'tooltip');
        if (!this._warned.has(el)) {
            this._warned.add(el);
            console.warn('[td-tooltip] trigger has no accessible name; data-tooltip used as aria-label. '
                + 'Give it visible text, aria-label or a <label>.', el);
        }
    }

    /** @private text + custom colour chip (validated; invalid values fall back to the glass chip). */
    _refreshContent(el) {
        const tip = /** @type {HTMLElement} */ (this.tooltip);
        const text = this.getTooltipContent(el) || '';
        // v0.107.0: the chip honours `\n` (white-space: pre-line); trim so a source-formatted attribute gets no blank
        // first/last line; `data-multiline` lets CSS align multi-line text to the start.
        const shown = text.trim();
        if (this.tooltipContent) this.tooltipContent.textContent = shown;
        else tip.textContent = shown;
        tip.toggleAttribute('data-multiline', shown.includes('\n'));
        const bg = this._opaqueColor(el.dataset.tooltipColor);
        if (bg) {
            const fg = this._opaqueColor(el.dataset.tooltipTextColor) || this._getAccessibleTextColor(bg);
            tip.style.setProperty('--td-tooltip-bg', bg);
            tip.style.setProperty('--td-tooltip-fg', fg);
            tip.setAttribute('data-custom', '');
        } else {
            tip.style.removeProperty('--td-tooltip-bg');
            tip.style.removeProperty('--td-tooltip-fg');
            tip.removeAttribute('data-custom');
        }
        const align = el.getAttribute('data-tooltip-align');
        if (ALIGNS.includes(align)) tip.setAttribute('data-align', align);
        else tip.removeAttribute('data-align');
        if (el === this.currentElement && this._describedEl === el) {
            this._unlink();
            this._link(el, text);
        }
    }

    /** @private add our id to the trigger's aria-describedby unless the text equals its name. */
    _link(el, text) {
        if (clean(text) === this._accessibleName(el)) return;
        const ids = clean(el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
        if (ids.includes(TIP_ID)) return; // already there (site's own reference): never ours to remove
        ids.push(TIP_ID);
        el.setAttribute('aria-describedby', ids.join(' '));
        this._describedEl = el;
    }

    /** @private remove ONLY our id from the linked trigger. */
    _unlink() {
        const el = this._describedEl;
        this._describedEl = null;
        if (!el) return;
        const ids = clean(el.getAttribute('aria-describedby') || '').split(' ').filter((id) => id && id !== TIP_ID);
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
    }

    /** @private hide after the grace unless the pointer is back or the trigger keeps KEYBOARD focus. */
    _scheduleHide() {
        this._cancelHide();
        this.hideTimeout = setTimeout(() => {
            this.hideTimeout = null;
            if (!this._pointerIn && !(this._focusIn && this._keyboardFocused())) this.hide();
        }, HIDE_GRACE_MS);
    }

    /** @private whether the current trigger holds :focus-visible (keyboard) focus */
    _keyboardFocused() {
        const cur = this.currentElement;
        const active = document.activeElement;
        return !!cur && !!active && cur.contains(active) && isKeyboardFocus(active);
    }

    /** @private */
    _cancelFade() {
        if (this._fadeTimeout) { clearTimeout(this._fadeTimeout); this._fadeTimeout = null; }
    }

    /**
     * @private computed opacity transition length (ms) of the chip; 0 under reduced motion.
     * @param {HTMLElement} tip
     * @returns {number}
     */
    _fadeMs(tip) {
        const cs = getComputedStyle(tip);
        const props = cs.transitionProperty.split(',').map((p) => p.trim());
        const durs = cs.transitionDuration.split(',').map((d) => parseFloat(d) * (d.trim().endsWith('ms') ? 1 : 1000));
        const i = props.findIndex((p) => p === 'opacity' || p === 'all');
        return i < 0 ? 0 : (durs[i % durs.length] || 0);
    }

    /** @private */
    _cancelHide() {
        if (this.hideTimeout) { clearTimeout(this.hideTimeout); this.hideTimeout = null; }
    }

    /**
     * Any CSS colour → {r,g,b} (canvas normalisation: no DOM probe, no body mutation).
     * @param {string} color
     * @returns {{r: number, g: number, b: number}|null}
     */
    /**
     * A safe colour that the engine recognises AND that is fully opaque (a translucent / unknown / `transparent` custom
     * background would make an unreadable chip) — else ''. Canvas serialises opaque colours as #rrggbb.
     * @private
     * @param {string|undefined} value
     * @returns {string}
     */
    _opaqueColor(value) {
        const c = safeColor(value);
        if (!c) return '';
        try {
            const ctx = document.createElement('canvas').getContext('2d');
            if (!ctx) return '';
            ctx.fillStyle = '#010203';
            ctx.fillStyle = c;
            const v = String(ctx.fillStyle);
            if (!/^#[0-9a-f]{6}$/i.test(v)) return ''; // rgba(...) → has alpha
            if (v === '#010203' && !/^#010203$/i.test(c.trim())) return ''; // not recognised
            return c;
        } catch {
            return '';
        }
    }

    _toComputedRGB(color) {
        try {
            const ctx = document.createElement('canvas').getContext('2d');
            if (!ctx) return null;
            ctx.fillStyle = '#010203';
            ctx.fillStyle = color;
            const v = String(ctx.fillStyle);
            const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v);
            if (hex) {
                if (v === '#010203' && !/^#010203$/i.test(color.trim())) return null; // rejected value
                return { r: parseInt(hex[1], 16), g: parseInt(hex[2], 16), b: parseInt(hex[3], 16) };
            }
            const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(v);
            return m ? { r: Math.round(+m[1]), g: Math.round(+m[2]), b: Math.round(+m[3]) } : null;
        } catch {
            return null;
        }
    }

    /**
     * Black or white text, whichever has the higher WCAG contrast on `bgColor` (v0.42.0: src/theme/color.js
     * pickPole, a tie → white as before; the canvas-normalised colour's alpha is ignored as before).
     * @param {string} bgColor
     * @returns {string}
     */
    _getAccessibleTextColor(bgColor) {
        const rgb = this._toComputedRGB(bgColor);
        if (!rgb) return '#ffffff';
        return pickPole({ r: rgb.r / 255, g: rgb.g / 255, b: rgb.b / 255 }, { tie: 'white' });
    }
}

// Auto-init singleton (D-10)
const tdTooltip = new TdTooltip();
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => tdTooltip.init());
    } else {
        tdTooltip.init();
    }
}

export { tdTooltip };
