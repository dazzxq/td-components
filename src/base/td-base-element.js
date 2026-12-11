import { escapeHtml } from '../utils/escape.js';
import { safeColor } from '../utils/css-safe.js';
import { ensurePressStates } from '../utils/press.js';
import { takePreUpgradeProps } from '../utils/upgrade-props.js';

/**
 * v0.25.0 (ADR 0012): parse the SSR marker `data-td-ssr="<name>@<schema>"` (name: lower-case kebab token; schema: a
 * positive integer — the version of the component's MARKUP contract, not of the package).
 * @param {Element|null|undefined} el
 * @returns {{ name: string, schema: number } | null} null when absent or malformed
 */
export function ssrMarker(el) {
  const raw = el?.getAttribute?.('data-td-ssr');
  if (typeof raw !== 'string') return null;
  const m = /^([a-z][a-z0-9-]*)@([1-9][0-9]{0,5})$/.exec(raw);
  return m ? { name: m[1], schema: Number(m[2]) } : null;
}

/**
 * Base class for all td-components. Extends HTMLElement with:
 * - Lifecycle management (render on connect, cleanup on disconnect)
 * - Automatic attribute/property sync with boolean support
 * - Event listener and timer cleanup tracking
 * - CustomEvent emission helper
 * - HTML escaping for XSS prevention
 *
 * @example
 * class TdToggle extends TdBaseElement {
 *   static get observedAttributes() { return ['checked', 'disabled', 'label']; }
 *   static get booleanAttributes() { return ['checked', 'disabled']; }
 *   render() {
 *     return `<label>${this.escapeHtml(this.label)}</label>`;
 *   }
 * }
 * if (!customElements.get('td-toggle')) customElements.define('td-toggle', TdToggle);
 */
export class TdBaseElement extends HTMLElement {
  /**
   * v0.25.0 (ADR 0012): a component that can adopt server-rendered markup in place sets this to true. It changes the
   * RE-CONNECT lifecycle: a moved / re-inserted element re-binds (`afterRender()` + `_applyStyles()`) without
   * re-rendering (node identity + focus kept). Every other component keeps re-rendering on re-connect.
   * @type {boolean}
   */
  static hydratable = false;

  /** @abstract @returns {string[]} Attributes to observe for changes */
  static get observedAttributes() { return []; }

  /** @returns {string[]} Subset of observedAttributes that are boolean */
  static get booleanAttributes() { return []; }

  constructor() {
    super();
    /** @type {boolean} Prevents duplicate render when element is moved in DOM */
    this._initialized = false;
    /** @type {Array<() => void>} Cleanup functions called on disconnect */
    this._cleanups = [];
  }

  connectedCallback() {
    ensurePressStates(this.ownerDocument); // v0.36.2 (ADR 0019): touch pressed states, one listener set per document
    if (!this._initialized) {
      // Accessors + replay of properties assigned before connect/define happen BEFORE `_initialized`, with renders
      // suppressed, so the element renders exactly once below with its final state.
      this._setupProperties();
      this._initialized = true;
      // v0.25.0 (ADR 0012): server-rendered markup that matches the contract is adopted IN PLACE (no innerHTML);
      // anything else renders as before. canHydrate() reads the host AFTER the early-property replay above.
      const hydrate = this.canHydrate();
      if (this.constructor.hydratable) this.removeAttribute('data-td-ssr'); // consumed: a later render never re-reads it
      if (hydrate && typeof hydrate.then === 'function') {
        this._deferHydrate(hydrate);
      } else if (hydrate) {
        this._hydrated = true;
        this.hydrateExisting();
        this._bindStep();
      } else {
        this._doRender();
      }
    } else if (this._needsRebind) {
      // Moved/re-inserted: disconnect ran every cleanup (listeners, timers). A hydratable component re-binds in place
      // (same nodes, focus kept) when its markup still passes canRebind(); the others render again to re-bind.
      this._needsRebind = false;
      // v0.148.0: the server markup was never adopted (decision still deferred, or settled while detached) → render
      if (this._ssrWait || this._ssrUnsettled) {
        this._ssrUnsettled = false;
        this._doRender();
        return;
      }
      // Review round 1 (IMPL-2): a render while DETACHED (e.g. a structural attribute changed) already bound listeners
      // — drop them first so the bind below is the only one.
      this._cleanups.forEach((fn) => fn());
      this._cleanups = [];
      if (this.constructor.hydratable && this.canRebind()) this._bindStep();
      else this._doRender();
    }
  }

  disconnectedCallback() {
    this._cleanups.forEach(fn => fn());
    this._cleanups = [];
    if (this._initialized) this._needsRebind = true;
  }

  // --- Rendering ---

  /** @returns {string} HTML string. Override in subclass. */
  render() { return ''; }

  /**
   * @private v0.148.0 (ADR 0054): canHydrate() returned a promise — the strict SSR comparison waits for the lazy core
   * icon registry, then runs again. Until it settles the server markup stays as it is (not adopted, not bound, not
   * replaced). true → adopted in place; false → rendered. A render in between (property / attribute change) wins.
   * @param {Promise<boolean>} decision
   */
  _deferHydrate(decision) {
    const token = {};
    this._ssrWait = token;
    Promise.resolve(decision).catch(() => false).then((ok) => {
      if (this._ssrWait !== token) return; // rendered meanwhile
      this._ssrWait = null;
      if (!this.isConnected) {
        this._ssrUnsettled = true; // the re-connect renders
        return;
      }
      if (ok) {
        this._hydrated = true;
        this.hydrateExisting();
        this._bindStep();
      } else {
        this._doRender();
      }
    });
  }

  /** @private */
  _doRender() {
    // Shared choke point: subclasses that re-render straight from their own attributeChangedCallback also land here,
    // so the property replay in _setupProperties() never renders a half-set state.
    if (this._suppressRender) return;
    this._ssrWait = null; // v0.148.0: a render settles a deferred SSR decision (_deferHydrate)
    this._ssrUnsettled = false;
    // v0.135.0 (leak audit): listen() cleanups on nodes INSIDE the host before this render…
    const inside = (t) => !!t && t !== this && typeof t.nodeType === 'number' && typeof this.contains === 'function'
      && this.contains(t);
    const inner = this._cleanups.filter((fn) => inside(fn._tdTarget));
    this.innerHTML = this.render();
    this._bindStep();
    // …whose node the render discarded (not back inside after the bind step, not moved into the page either): the entry
    // only kept that old subtree + its handlers reachable until disconnect — one more per re-render. Dropped (the
    // removal is a no-op on a discarded node).
    if (inner.length) this._dropCleanups(inner.filter((fn) => !inside(fn._tdTarget) && !fn._tdTarget.isConnected));
  }

  /** @private run and forget these cleanup entries (the rest of `_cleanups` is kept, in order) */
  _dropCleanups(list) {
    if (!list.length) return;
    const drop = new Set(list);
    for (const fn of list) fn();
    this._cleanups = this._cleanups.filter((fn) => !drop.has(fn));
  }

  /**
   * @private The bind step shared by render, hydrate and re-connect: `afterRender()` (listeners, in-place state), then
   * the CSP-strict hardening hook — per-element SCALAR styles via CSSOM. Optional-chaining so subclasses that don't
   * define `_applyStyles` are completely unaffected. See the `_applyStyles()` contract on the class JSDoc.
   */
  _bindStep() {
    this.afterRender();
    this._applyStyles?.();
  }

  /** Hook for subclass to bind events after render. Called after every render (and after hydrate / re-bind). */
  afterRender() {}

  // --- SSR hydrate (v0.25.0, ADR 0012) ---

  /**
   * Hook: can the CURRENT children (server-rendered, marked `data-td-ssr="<name>@<schema>"`) be adopted as they are?
   * Called once, on the first connect, after the early-property replay. Must not modify the DOM. Default: false
   * (render as before). A stateful component that refuses the markup captures its state here and restores it after the
   * render (v0.26.0, ADR 0012 §5 — refused markup is replaced at once). v0.148.0 (ADR 0054): may return a
   * Promise<boolean> instead — the decision waits (td-timeline: for the lazy core icon registry, then the SAME strict
   * comparison runs again); the markup stays untouched and unbound until it settles (`_deferHydrate`).
   * @returns {boolean|Promise<boolean>}
   */
  canHydrate() { return false; }

  /**
   * Hook (hydratable components, review round 1 SEC-1): on RE-connect, is the current markup still the component's own
   * (structure + attribute allowlist)? false → re-render instead of re-binding (markup tampered with while detached).
   * Default: true.
   * @returns {boolean}
   */
  canRebind() { return true; }

  /**
   * Hook: adopt the existing markup (only called when canHydrate() returned true). Must NOT replace the children
   * (node identity, focus, native state are kept). The shared bind step (`afterRender()` + `_applyStyles()`) runs
   * right after it. Default: nothing.
   */
  hydrateExisting() {}

  /**
   * @protected Does the host carry the SSR marker `data-td-ssr="<name>@<schema>"` for exactly this contract?
   * @param {string} name
   * @param {number} schema
   * @returns {boolean}
   */
  _ssrMatches(name, schema) {
    const m = ssrMarker(this);
    return !!m && m.name === name && m.schema === schema;
  }

  /**
   * CSP-hardening contract for subclasses (no-op by default — define it to opt in):
   *
   * Define `_applyStyles()` to set per-element SCALAR styles via CSSOM
   * (`el.style.setProperty(...)`) after each render. It is called automatically here
   * after `afterRender()` on the initial render AND on every observed-attribute
   * re-render (since `attributeChangedCallback` funnels through `_doRender()`), so
   * state-dependent scalars (color, size, width %, etc.) stay correct as state changes.
   *
   * Put SELECTOR / pseudo-class (`:hover`/`:focus`/`:checked`/`:disabled`),
   * `::before`/`::after`, state-combinator, `@keyframes`, and `@media` rules in the
   * component's token CSS file (`src/styles/components/<name>.css`, built into td.css —
   * ADR 0008), keyed off STABLE BEM classes / `aria-*` / `data-*` state — NOT inline
   * `style=`, NOT an injected `<style>` and NOT CSS-in-JS (`adopt-styles.js` was removed
   * in 0.10.0).
   */

  // --- Attribute/Property Sync ---

  /**
   * Install the attribute-backed property accessors (camelCase of each observed attribute) and replay any value
   * assigned BEFORE connect / before the upgrade (such a value lives in an own data property that would otherwise
   * shadow the accessor and never reach the attribute). Names that already have an accessor on the prototype chain
   * (e.g. a subclass `value` getter/setter) keep it; an early value is replayed through it.
   * v0.54.1: EVERY class setter is replayed, not only the attribute-backed names (`columns`, `data`, hooks… — found
   * automatically, see utils/upgrade-props.js), in the page's assignment order, renders suppressed.
   * v0.26.0 (F0): the replayed property names are recorded in `this._earlyProps` (a Set, read-only afterwards) — SSR
   * hydration lets such a value win over the live state of the server-rendered control.
   * @private
   */
  _setupProperties() {
    const booleans = new Set(this.constructor.booleanAttributes);
    /** @type {Map<string, string>} camelCase property → observed attribute */
    const attrOf = new Map();
    for (const attr of this.constructor.observedAttributes) {
      attrOf.set(attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase()), attr);
    }
    const early = takePreUpgradeProps(this, attrOf);
    /** @type {Set<string>} property names assigned before connect / define (camelCase) */
    this._earlyProps = new Set(early.map(([prop]) => prop));
    for (const [prop, attr] of attrOf) {
      if (prop in this) continue; // a subclass accessor (incl. camelCase of a dashed attribute) is kept
      const isBool = booleans.has(attr);
      Object.defineProperty(this, prop, {
        get: () => isBool ? this.hasAttribute(attr) : (this.getAttribute(attr) ?? ''),
        set: (val) => {
          if (isBool) {
            val ? this.setAttribute(attr, '') : this.removeAttribute(attr);
          } else {
            val == null ? this.removeAttribute(attr) : this.setAttribute(attr, val);
          }
        },
        configurable: true,
      });
    }
    if (!early.length) return;
    this._suppressRender = true;
    try {
      for (const [prop, val] of early) this[prop] = val;
    } finally {
      this._suppressRender = false;
    }
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal !== newVal && this._initialized) {
      this._doRender();
    }
  }

  // --- Owned inline custom properties ---

  /**
   * Set (or clear) a CSS custom property on the host that the COMPONENT owns. A non-empty `value` sets it and
   * remembers the name; an empty/null `value` removes it ONLY if this component set it earlier — a variable the
   * site put on the host itself (`el.style.setProperty('--td-…', x)`) is never wiped by a re-render.
   * @param {string} name - e.g. `'--td-btn-bg'`
   * @param {string|null|undefined} value
   * @protected
   */
  _setOwnedStyle(name, value) {
    if (!this.style) return; // non-DOM environments (node render tests)
    const owned = this._ownedStyles || (this._ownedStyles = new Set());
    if (value != null && value !== '') {
      this.style.setProperty(name, String(value));
      owned.add(name);
    } else if (owned.has(name)) {
      this.style.removeProperty(name);
      owned.delete(name);
    }
  }

  // --- Cleanup Tracking ---

  /** Add event listener with automatic cleanup on disconnect. */
  listen(target, event, handler, options) {
    target.addEventListener(event, handler, options);
    const off = () => target.removeEventListener(event, handler, options);
    off._tdTarget = target; // v0.135.0: lets a re-render drop the entries of the nodes it discarded (_doRender)
    this._cleanups.push(off);
  }

  /** setTimeout with automatic cleanup on disconnect. @returns {number} */
  setTimeout(fn, ms) {
    const clear = () => window.clearTimeout(id);
    // v0.135.0 (leak audit): a timer that ran drops its own cleanup entry (it used to stay until disconnect)
    const id = window.setTimeout((...args) => {
      const i = this._cleanups.indexOf(clear);
      if (i >= 0) this._cleanups.splice(i, 1);
      fn(...args);
    }, ms);
    this._cleanups.push(clear);
    return id;
  }

  /** setInterval with automatic cleanup on disconnect. @returns {number} */
  setInterval(fn, ms) {
    const id = window.setInterval(fn, ms);
    this._cleanups.push(() => window.clearInterval(id));
    return id;
  }

  // --- Event Emission ---

  /** Dispatch a CustomEvent with bubbles:true, composed:true. */
  emit(name, detail = {}) {
    this.dispatchEvent(new CustomEvent(name, {
      bubbles: true,
      composed: true,
      detail,
    }));
  }

  // --- Utilities ---

  /** Escape HTML entities to prevent XSS in HTML-text and quoted-attribute contexts. */
  escapeHtml(str) {
    return escapeHtml(str);
  }

  /**
   * Validate a CSS color before interpolating it into injected CSS or a `style="…"`
   * attribute. Returns `fallback` for anything that isn't a safe color shape — use this
   * (NOT escapeHtml) for any attribute-derived value that lands in a CSS context.
   */
  safeColor(value, fallback = '') {
    return safeColor(value, fallback);
  }
}
