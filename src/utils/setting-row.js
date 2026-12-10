/**
 * Setting-row binder — public API `@dazzxq/td-components/setting-row` (v0.145.0, ADR 0053).
 *
 * A dependent `.td-setting-row` declares its parent toggle with `data-td-depends="<id>"` (the id of a `<td-toggle>`,
 * `<td-checkbox>` or a native checkbox). While the parent is OFF the row stays visible but locked: `aria-disabled="true"`
 * on the row (CSS dims the label / hint) and `disabled` on the row's control cell, which IS a lock fieldset:
 * `<fieldset class="td-setting-row__control" data-td-row-lock>`. A disabled fieldset disables every control inside it
 * (native controls natively, kit form elements through formDisabledCallback), including anything the host appends to the
 * cell later (no re-sync needed).
 *
 * The first child of the lock fieldset is ALWAYS the kit's empty hidden `<legend class="td-setting-row__lock-legend" hidden>`.
 * A browser exempts the descendants of a disabled fieldset's first `<legend>` child from the lock; with the kit legend first,
 * a caller's own `<legend>` is never that one, so a control inside it is locked like any other.
 *
 *   const unbind = bindSettingRows(root = document); // syncs NOW, then on every `change` inside root; returns unbind
 *   syncSettingRows(root = document);                // re-sync by hand (a `checked` set from JS emits no `change`)
 *
 * - The binder writes ONLY `fieldset.disabled` (+ the row's aria-disabled); it never reads or writes the `disabled` of a
 *   control. The host stays free to set `disabled` on a control: it combines with the fieldset (disabled if the fieldset OR
 *   the control is), so a host write can never open a locked row, and a host-disabled control stays disabled when the parent
 *   turns on.
 * - The cell is reused when the markup already has it (`td_setting_row` with `depends` always prints it, legend included).
 *   Otherwise (a `div.td-setting-row__control`) the binder replaces the div ONCE, on the first sync of a row with a known
 *   parent, by a fieldset that keeps its class and attributes and receives its child nodes (moved, not cloned: node identity
 *   stays; the div element itself is replaced). Every sync makes sure the kit legend is the first child (it is prepended when
 *   missing or when another element sits before it) and unwraps an older nested `fieldset[data-td-row-lock]` inside the cell.
 * - The parent is looked up INSIDE `root` (an id elsewhere on the page is ignored). Unknown / missing parent → the row is left alone.
 * - Cascade: a parent whose own row is locked counts as off (cycle-safe: a cycle leaves the rows enabled).
 * - bindSettingRows twice on the same root returns the first unbind (idempotent). unbind removes the listener only; the
 *   rows keep their current state (the DOM owns it — call syncSettingRows to change it).
 */

const ROW = '.td-setting-row';
const LOCK = 'data-td-row-lock';
const CELL = '.td-setting-row__control';
const LEGEND_CLASS = 'td-setting-row__lock-legend';

/** @type {WeakMap<object, () => void>} root → unbind */
const bound = new WeakMap();

/** @param {Element|Document|DocumentFragment} root @param {string} id @returns {Element|null} */
function findById(root, id) {
  if (typeof root.getElementById === 'function') return root.getElementById(id);
  for (const el of root.querySelectorAll('[id]')) if (el.id === id) return el;
  return root instanceof Element && root.id === id ? root : null;
}

/** @param {Element} el @returns {boolean} */
function isOn(el) {
  if (typeof el.checked === 'boolean') {
    // an upgraded td-toggle / td-checkbox, or a native checkbox
    return el.checked;
  }
  const inner = el.querySelector?.('input[type="checkbox"]');
  return inner ? inner.checked : el.hasAttribute('checked');
}

/**
 * The row's control cell as the lock fieldset (printed by td_setting_row, or converted here once); null when the row has no
 * control cell. Always leaves the kit legend as the first child and no nested old-style lock fieldset.
 */
function lockOf(row) {
  let cell = row.querySelector(`:scope > ${CELL}`);
  if (!cell) return null;
  if (cell.localName !== 'fieldset') {
    const fs = row.ownerDocument.createElement('fieldset');
    for (const attr of cell.attributes) fs.setAttribute(attr.name, attr.value);
    fs.append(...cell.childNodes);
    cell.replaceWith(fs);
    cell = fs;
  }
  if (!cell.hasAttribute(LOCK)) cell.setAttribute(LOCK, '');
  // an older nested lock fieldset (v0.145.0 first cut): unwrap it, its children join the cell in place
  for (const old of cell.querySelectorAll(`:scope > fieldset[${LOCK}]`)) old.replaceWith(...old.childNodes);
  // only an EMPTY hidden legend counts as the kit's (a caller legend wearing the class, or holding content, would
  // otherwise be adopted as the exempt first legend): anything else gets a fresh sentinel in front of it
  let legend = [...cell.querySelectorAll(`:scope > legend.${LEGEND_CLASS}`)]
    .find((l) => l.hidden && !l.firstChild) || null;
  if (!legend) {
    legend = row.ownerDocument.createElement('legend');
    legend.className = LEGEND_CLASS;
    legend.hidden = true;
  }
  if (cell.firstElementChild !== legend) cell.prepend(legend);
  return cell;
}

/**
 * Walk the dependency chain row → parent's row → … : locked when ANY parent on the way is off. A cycle (a row met twice,
 * including a parent inside its own row) is detected BEFORE any state counts and leaves the rows enabled.
 * @param {Element} row @param {Element|Document|DocumentFragment} root @returns {boolean|null} true = locked, null = no known parent
 */
function lockedOf(row, root) {
  const chain = new Set();
  let cur = row;
  let known = false;
  let off = false;
  while (cur) {
    if (chain.has(cur)) return false;
    chain.add(cur);
    const id = cur.getAttribute('data-td-depends');
    const parent = id ? findById(root, id) : null;
    if (!parent) break;
    if (cur === row) known = true;
    if (!isOn(parent)) off = true;
    cur = parent.closest(ROW);
  }
  return known ? off : null;
}

/**
 * Re-apply the parent state to every dependent row inside `root`.
 * @param {Element|Document|DocumentFragment} [root=document]
 * @returns {void}
 */
export function syncSettingRows(root = document) {
  for (const row of root.querySelectorAll(`${ROW}[data-td-depends]`)) {
    const locked = lockedOf(row, root);
    if (locked === null) continue;
    if (locked) row.setAttribute('aria-disabled', 'true');
    else row.removeAttribute('aria-disabled');
    const fs = lockOf(row);
    if (fs) fs.disabled = locked;
  }
}

/**
 * Sync now and on every `change` inside `root`.
 * @param {Element|Document|DocumentFragment} [root=document]
 * @returns {() => void} unbind (removes the listener; rows keep their state)
 */
export function bindSettingRows(root = document) {
  const prev = bound.get(root);
  if (prev) return prev;
  const onChange = () => syncSettingRows(root);
  root.addEventListener('change', onChange);
  syncSettingRows(root);
  const unbind = () => {
    root.removeEventListener('change', onChange);
    bound.delete(root);
  };
  bound.set(root, unbind);
  return unbind;
}
