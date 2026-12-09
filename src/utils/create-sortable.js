/**
 * createSortable — public facade over the internal SortableController (v0.141.0, ADR 0052). Drag (from a handle),
 * keyboard (Space / Enter lift + drop, arrows / Home / End move, Escape cancels), tap-to-move and live announcements
 * for markup the app renders and owns — e.g. the rows of its own `<table>` with error rows in between. Exported from
 * the `./sortable` subpath next to TdSortable; the controller itself stays internal (its adapter contract may change).
 *
 * - Items = direct children of `container` matching `opts.item`, read live (an app re-rendering the ROWS needs nothing).
 *   `opts.attached`: zero or more CONSECUTIVE siblings right after an item that move with it (not counted anywhere).
 * - The app renders the handle (`opts.handle`, a `<button>` inside the item); the facade only upgrades it: class
 *   `.td-sortable__handle` (controller lookup, touch-action none), `type="button"` when missing, the generated help
 *   appended to `aria-describedby`, an `aria-label` only when the app gave neither `aria-label` nor `aria-labelledby`.
 * - The facade moves the DOM itself during a gesture (item + attached; the item never leaves the DOM, so focus stays on
 *   its handle) and calls `onOrderChange` ONCE on a drop that changed the order — never per keyboard step, never on
 *   cancel. After that the app may re-render.
 * - A MutationObserver (childList, subtree) keeps the expected child order: the facade's own moves update it at once;
 *   any other structural change of the container's children cancels a running gesture (no callback, no rollback) and
 *   new handles are upgraded. Pending records are drained before every drop and every keyboard move.
 * - Table (container `tbody` / `thead` / `tfoot`, or `tr` items): the drag placeholder is a valid
 *   `tr > td[colspan = column count]`; the live region + help text go after the `<table>` (lists: after the list).
 * - destroy() removes exactly what the facade added (classes, attributes, generated help / live nodes, listeners).
 */
import { SortableController, SORTABLE_LABELS, defaultItemName, formatLabel } from './sortable-controller.js';

const HANDLE = 'td-sortable__handle';
const HOST = 'data-td-sortable';
const NAV_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);
const SECTIONS = new Set(['tbody', 'thead', 'tfoot']);

let uid = 0;

/**
 * @typedef {object} SortableOrderChange
 * @property {HTMLElement} item - the moved item (its attached rows moved with it)
 * @property {number} from - item index before the gesture (attached rows not counted)
 * @property {number} to - item index after the drop
 * @property {'pointer'|'keyboard'} source
 * @property {HTMLElement[]} items - every item in the new DOM order
 */

/**
 * @typedef {object} SortableLabels - any subset of TdSortable.labels ({name} / {n} / {count} placeholders)
 * @property {string} [handle] @property {string} [item] @property {string} [help] @property {string} [lifted]
 * @property {string} [moved] @property {string} [dropped] @property {string} [cancelled] @property {string} [first]
 * @property {string} [last]
 */

/**
 * @typedef {object} CreateSortableOptions
 * @property {string} item - selector of the items (direct children of the container only)
 * @property {string} handle - selector of the app's handle `<button>` inside an item
 * @property {string} [attached] - selector of the rows that follow an item and move with it
 * @property {(change: SortableOrderChange) => void} [onOrderChange] - once per drop that changed the order
 * @property {() => boolean} [enabled] - read at every lift / drag / drop; false → handles do nothing (default: always)
 * @property {(item: HTMLElement, index: number) => string} [nameOf] - spoken name of an item (default: data-td-sort-label
 *   > aria-label > aria-labelledby text > labels.item)
 * @property {SortableLabels} [labels] - partial override of TdSortable.labels
 * @property {HTMLElement} [live] - an existing live region (else one is created outside the nearest table / list)
 */

/**
 * @typedef {object} SortableInstance
 * @property {() => void} destroy - cancel, remove every listener and everything the facade added (idempotent)
 * @property {() => void} cancel - cancel a running drag / lift (a lift goes back where it started; no callback)
 * @property {() => void} refresh - apply pending DOM changes now and upgrade new handles (optional: an observer does it)
 */

/** @private `sel` is a valid selector (else a TypeError names the option) */
function checkSelector(el, sel, name) {
  if (typeof sel !== 'string' || !sel.trim()) throw new TypeError(`createSortable: opts.${name} must be a selector.`);
  try { el.matches(sel); } catch { throw new TypeError(`createSortable: opts.${name} is not a valid selector.`); }
}

/** @private column count of the container's table: max over rows of the sum of cell colSpan (at least 1) */
function columnCount(container) {
  const table = container.closest('table');
  const rows = table ? table.rows : container.rows || [];
  let max = 1;
  for (const row of rows) {
    let n = 0;
    for (const c of row.cells) n += c.colSpan || 1;
    if (n > max) max = n;
  }
  return max;
}

/**
 * Make the app's items sortable (drag from the handle, keyboard, tap-to-move, live announcements).
 * @param {HTMLElement} container - the direct parent of the items (e.g. the `tbody`); must stay in the DOM while used —
 *   replacing it → destroy() + createSortable() again
 * @param {CreateSortableOptions} opts
 * @returns {SortableInstance}
 */
export function createSortable(container, opts) {
  if (!(container instanceof Element)) throw new TypeError('createSortable: container must be an element.');
  const o = opts || /** @type {CreateSortableOptions} */ ({});
  checkSelector(container, o.item, 'item');
  checkSelector(container, o.handle, 'handle');
  if (o.attached != null) checkSelector(container, o.attached, 'attached');
  const doc = container.ownerDocument;
  const labels = { ...SORTABLE_LABELS, ...(o.labels || {}) };
  const id = ++uid;
  const table = SECTIONS.has(container.localName) || container.localName === 'table';

  // --- generated nodes: help (aria-describedby target) + live region, outside the nearest table / list ---
  const help = doc.createElement('span');
  help.hidden = true;
  help.id = `td-sortable-f${id}-help`;
  help.textContent = String(labels.help ?? '');
  const live = o.live instanceof Element ? o.live : doc.createElement('span');
  const ownLive = live !== o.live;
  if (ownLive) {
    live.className = 'td-sr-only';
    live.setAttribute('role', 'status');
  }
  const anchor = container.closest('table') || container;
  if (anchor.parentNode) anchor.after(...(ownLive ? [help, live] : [help]));
  else container.append(...(ownLive ? [help, live] : [help])); // detached container: keep them reachable

  const hadHost = container.hasAttribute(HOST);
  if (!hadHost) container.setAttribute(HOST, table ? 'table' : '');

  /**
   * handles the facade changed: class / type it added, describedby token it appended; `name`: handle → the aria-label
   * the facade last wrote (impl review ISSUE-2: an app label set later — a different value or aria-labelledby — wins
   * and is never overwritten or removed)
   */
  const owned = { cls: new Set(), type: new Set(), name: new Map(), desc: new Set() };
  let destroyed = false;
  /** @type {SortableController|null} */
  let ctl = null;

  const own = (n) => !!ctl && ctl.isOwnNode(n);
  const items = () => /** @type {HTMLElement[]} */ ([...container.children].filter((c) => !own(c) && c.matches(o.item)));
  const unitOf = (item) => {
    const u = [item];
    if (!o.attached) return u;
    for (let n = item.nextElementSibling; n && !own(n) && !n.matches(o.item) && n.matches(o.attached); n = n.nextElementSibling) u.push(n);
    return u;
  };
  const handleOf = (item) => {
    for (const el of item.querySelectorAll(o.handle)) {
      if (el.closest(o.item) === item) return /** @type {HTMLElement} */ (el);
    }
    return null;
  };
  const nameOf = (item, i) => {
    if (o.nameOf) {
      try { return String(o.nameOf(item, i) ?? ''); } catch (err) { console.error(err); }
    }
    return defaultItemName(item, i, labels);
  };

  /** @private upgrade every current handle (idempotent: writes only what differs) */
  const sync = () => {
    if (destroyed) return;
    for (const set of Object.values(owned)) for (const el of [...set.keys()]) if (!container.contains(el)) set.delete(el);
    items().forEach((item, i) => {
      const h = handleOf(item);
      if (!h) return;
      if (!h.classList.contains(HANDLE)) { h.classList.add(HANDLE); owned.cls.add(h); }
      if (h.localName === 'button' && !h.hasAttribute('type')) { h.setAttribute('type', 'button'); owned.type.add(h); }
      const desc = (h.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      if (!desc.includes(help.id)) { h.setAttribute('aria-describedby', [...desc, help.id].join(' ')); owned.desc.add(h); }
      const mine = owned.name.get(h);
      const appNamed = h.hasAttribute('aria-labelledby')
        || (h.hasAttribute('aria-label') && (mine === undefined || h.getAttribute('aria-label') !== mine));
      if (appNamed) {
        // the app took over: a facade label still in place (late aria-labelledby) goes, so nothing of ours is left behind
        if (mine !== undefined && h.getAttribute('aria-label') === mine) h.removeAttribute('aria-label');
        owned.name.delete(h);
      } else {
        const name = formatLabel(labels.handle, { name: nameOf(item, i) });
        if (h.getAttribute('aria-label') !== name) h.setAttribute('aria-label', name);
        owned.name.set(h, name);
      }
    });
  };

  // --- reconciliation: the expected child order, updated by the facade's own moves before any observer delivery ---
  const kids = () => [...container.children].filter((c) => !own(c));
  let expected = kids();
  const same = (a, b) => a.length === b.length && a.every((n, i) => n === b[i]);
  /** @returns {boolean} the children are what the facade expects (else: a running gesture cancelled, state re-read) */
  const check = () => {
    const now = kids();
    if (same(now, expected)) return true;
    ctl?.cancel('external'); // the DOM is the app's: nothing is moved back, no callback
    expected = now;
    return false;
  };
  /** @private drain pending observer records synchronously */
  const drain = () => {
    if (mo) mo.takeRecords();
    const ok = check();
    sync();
    return ok;
  };
  const mo = typeof MutationObserver === 'function'
    ? new MutationObserver(() => { if (!destroyed) { check(); sync(); } })
    : null;
  mo?.observe(container, { childList: true, subtree: true });

  /** @private the controller's adapter: move unit `from` to `to` by moving the units in between around it */
  const move = (from, to) => {
    if (!drain()) return; // an outside change came first: cancelled, never move on top of it
    const list = items();
    if (!(from >= 0 && to >= 0 && from < list.length && to < list.length) || from === to) return;
    const unit = unitOf(list[from]);
    const units = list.map((it) => unitOf(it));
    if (from < to) for (let k = from + 1; k <= to; k += 1) unit[0].before(...units[k]);
    else for (let k = from - 1; k >= to; k -= 1) unit[unit.length - 1].after(...units[k]);
    expected = kids();
    sync();
  };

  ctl = new SortableController(/** @type {HTMLElement} */ (container), {
    items,
    handleOf,
    move,
    unitOf,
    commit: ({ item, from, to, source }) => {
      if (typeof o.onOrderChange === 'function') o.onOrderChange({ item, from, to, source, items: items() });
    },
    nameOf,
    live,
    enabled: () => {
      if (destroyed) return false;
      if (typeof o.enabled !== 'function') return true;
      try { return !!o.enabled(); } catch (err) { console.error(err); return false; }
    },
    labels,
    reconcile: () => { drain(); },
    measurePlaceholder: true, // a positioned tbody is no containing block in WebKit; any app container may not be one
    makePlaceholder: table
      ? (d) => {
        const tr = d.createElement('tr');
        const td = d.createElement('td');
        td.colSpan = columnCount(container);
        tr.appendChild(td);
        return tr;
      }
      : undefined,
  });

  // a keyboard move while lifted: outside changes queued before it cancel first (the controller then sees no gesture)
  const onKeyCapture = (e) => {
    if (ctl && ctl.state === 'lifted' && NAV_KEYS.has(e.key)) drain();
  };
  container.addEventListener('keydown', onKeyCapture, true);
  sync();

  return {
    destroy() {
      if (destroyed) return;
      ctl?.destroy();
      destroyed = true;
      ctl = null;
      mo?.disconnect();
      container.removeEventListener('keydown', onKeyCapture, true);
      for (const h of owned.cls) h.classList.remove(HANDLE);
      for (const h of owned.type) h.removeAttribute('type');
      for (const [h, name] of owned.name) if (h.getAttribute('aria-label') === name) h.removeAttribute('aria-label');
      for (const h of owned.desc) {
        const rest = (h.getAttribute('aria-describedby') || '').split(/\s+/).filter((t) => t && t !== help.id);
        if (rest.length) h.setAttribute('aria-describedby', rest.join(' '));
        else h.removeAttribute('aria-describedby');
      }
      for (const set of Object.values(owned)) set.clear();
      help.remove();
      if (ownLive) live.remove();
      if (!hadHost) container.removeAttribute(HOST);
    },
    cancel() {
      ctl?.cancel('api');
    },
    refresh() {
      if (!destroyed) drain();
    },
  };
}
