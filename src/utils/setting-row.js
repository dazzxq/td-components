/**
 * Setting-row binder — public API `@dazzxq/td-components/setting-row` (v0.145.0, ADR 0053).
 *
 * A dependent `.td-setting-row` declares its parent toggle with `data-td-depends="<id>"` (the id of a `<td-toggle>`,
 * `<td-checkbox>` or a native checkbox). While the parent is OFF the row stays visible but locked: `aria-disabled="true"`
 * on the row (CSS dims the label / hint) and `disabled` on every control inside `.td-setting-row__control`.
 *
 *   const unbind = bindSettingRows(root = document); // syncs NOW, then on every `change` inside root; returns unbind
 *   syncSettingRows(root = document);                // re-sync by hand (a `checked` set from JS emits no `change`)
 *
 * - The parent is looked up INSIDE `root` (an id elsewhere on the page is ignored). Unknown / missing parent → the row is left alone.
 * - Cascade: a parent whose own row is locked counts as off (cycle-safe: a cycle leaves the rows enabled).
 * - Ownership: only elements THIS binder disabled carry `data-td-row-lock` and are re-enabled; a control that was
 *   `disabled` before (or is disabled by the host later) is never touched. The `<fieldset disabled data-td-row-lock>` that
 *   `td_setting_row` prints (parent off, no JS) counts as ours.
 * - Controls: a kit element (`td-*`) gets the `disabled` attribute on the host; a native form control the `disabled`
 *   property. The inside of a kit element is never walked (the host propagates its own state).
 * - bindSettingRows twice on the same root returns the first unbind (idempotent). unbind removes the listener only; the
 *   rows keep their current state (the DOM owns it — call syncSettingRows to change it).
 */

const ROW = '.td-setting-row';
const LOCK = 'data-td-row-lock';
/** kit elements that are not controls (never disabled) */
const NOT_CONTROL = new Set(['td-hint', 'td-icon', 'td-badge', 'td-avatar', 'td-tooltip', 'td-hovercard']);
const NATIVE = new Set(['input', 'select', 'textarea', 'button', 'fieldset']);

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

/** The controls of a row: kit hosts and native form controls (not the inside of a kit host), plus the helper's fieldset. */
function controlsOf(row) {
  const out = [];
  const cell = row.querySelector(':scope > .td-setting-row__control');
  if (!cell) return out;
  const walk = (node) => {
    for (const child of node.children) {
      const tag = child.localName;
      if (tag.startsWith('td-')) {
        if (!NOT_CONTROL.has(tag)) out.push(child);
      } else if (NATIVE.has(tag)) {
        out.push(child);
        if (tag === 'fieldset') walk(child);
      } else walk(child);
    }
  };
  walk(cell);
  return out;
}

function setLocked(el, locked) {
  const native = !el.localName.startsWith('td-');
  const isDisabled = native ? el.disabled === true : el.hasAttribute('disabled');
  if (locked) {
    if (isDisabled) return; // disabled before: not ours
    if (native) el.disabled = true;
    else el.setAttribute('disabled', '');
    el.setAttribute(LOCK, '');
  } else if (el.hasAttribute(LOCK)) {
    if (native) el.disabled = false;
    else el.removeAttribute('disabled');
    el.removeAttribute(LOCK);
  }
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
    for (const el of controlsOf(row)) setLocked(el, locked);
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
