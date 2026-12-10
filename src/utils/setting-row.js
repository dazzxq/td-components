/**
 * Setting-row binder — public API `@dazzxq/td-components/setting-row` (v0.145.0, ADR 0053).
 *
 * A dependent `.td-setting-row` declares its parent toggle with `data-td-depends="<id>"` (the id of a `<td-toggle>`,
 * `<td-checkbox>` or a native checkbox). While the parent is OFF the row stays visible but locked: `aria-disabled="true"`
 * on the row (CSS dims the label / hint) and `disabled` on the row's lock `<fieldset class="td-setting-row__lock"
 * data-td-row-lock>`, which wraps the content of `.td-setting-row__control`. A disabled fieldset disables every control inside
 * it (native controls natively, kit form elements through formDisabledCallback).
 *
 *   const unbind = bindSettingRows(root = document); // syncs NOW, then on every `change` inside root; returns unbind
 *   syncSettingRows(root = document);                // re-sync by hand (a `checked` set from JS emits no `change`)
 *
 * - The binder writes ONLY `fieldset.disabled`; it never reads or writes the `disabled` of a control. The host stays free to
 *   set `disabled` on a control: it combines with the fieldset (disabled if the fieldset OR the control is), so a host write
 *   can never open a locked row, and a host-disabled control stays disabled when the parent turns on.
 * - The fieldset is reused when the markup already has it (`td_setting_row` with `depends` always prints it). Otherwise the
 *   binder creates it once, on the first sync of a row with a known parent, and moves the children of `__control` into it
 *   (so the control nodes are moved ONCE; print the fieldset to avoid that).
 * - The parent is looked up INSIDE `root` (an id elsewhere on the page is ignored). Unknown / missing parent → the row is left alone.
 * - Cascade: a parent whose own row is locked counts as off (cycle-safe: a cycle leaves the rows enabled).
 * - bindSettingRows twice on the same root returns the first unbind (idempotent). unbind removes the listener only; the
 *   rows keep their current state (the DOM owns it — call syncSettingRows to change it).
 */

const ROW = '.td-setting-row';
const LOCK = 'data-td-row-lock';
const LOCK_CLASS = 'td-setting-row__lock';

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

/** The row's lock fieldset (printed by td_setting_row, or created here once); null when the row has no control cell. */
function lockOf(row) {
  const cell = row.querySelector(':scope > .td-setting-row__control');
  if (!cell) return null;
  let fs = cell.querySelector(`:scope > fieldset[${LOCK}]`);
  if (!fs) {
    fs = row.ownerDocument.createElement('fieldset');
    fs.className = LOCK_CLASS;
    fs.setAttribute(LOCK, '');
    fs.append(...cell.childNodes);
    cell.appendChild(fs);
  }
  return fs;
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
