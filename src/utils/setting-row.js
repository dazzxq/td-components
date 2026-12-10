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
 *   `disabled` before is never touched. A control the host disables WHILE locked (a `disabled` write seen by the binder's
 *   MutationObserver, flushed at the start of every sync; the FINAL state counts) is handed over to the host: the lock mark
 *   is dropped, so it stays disabled when the parent turns on. If the host instead REMOVES `disabled` while the row is
 *   still locked, the binder puts it back and keeps the mark (fail-closed, never a live control in a locked row); only the
 *   parent turning on opens it. The binder's own writes are never read as the host's, also across nested bound roots.
 *   (Only for roots passed to bindSettingRows.) The `<fieldset disabled data-td-row-lock>` that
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
/** @type {WeakMap<object, MutationObserver>} root → observer of host `disabled` writes on locked controls */
const observers = new WeakMap();
/** every live observer (nested bound roots): the binder's own writes must not read as host writes in ANY of them */
const allObservers = new Set();

/** @param {Element} el @returns {boolean} */
function isDisabledNow(el) {
  return el.localName.startsWith('td-') ? el.hasAttribute('disabled') : el.disabled === true;
}

/** Drop the records the binder's own writes produced, in every bound root (nested roots included). */
function discardOwn() {
  for (const o of allObservers) o.takeRecords();
}

/**
 * Reconcile the pending `disabled` writes on locked controls by their FINAL state (all roots, one pass): still disabled →
 * the host owns it (lock mark dropped); the host REMOVED `disabled` while the row is still locked → the binder puts it back
 * (fail-closed), keeps the mark, and swallows the records of that write.
 * @param {MutationRecord[]} [records] records already taken from the calling observer
 */
function release(records = []) {
  const targets = new Set(records.map((r) => r.target));
  for (const o of allObservers) for (const r of o.takeRecords()) targets.add(r.target);
  for (const el of targets) {
    if (!el.hasAttribute?.(LOCK)) continue;
    if (isDisabledNow(el)) el.removeAttribute(LOCK);
    else if (el.localName.startsWith('td-')) el.setAttribute('disabled', '');
    else el.disabled = true;
  }
  discardOwn();
}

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
  const obs = observers.get(root);
  if (obs) release(); // host writes not delivered yet
  for (const row of root.querySelectorAll(`${ROW}[data-td-depends]`)) {
    const locked = lockedOf(row, root);
    if (locked === null) continue;
    if (locked) row.setAttribute('aria-disabled', 'true');
    else row.removeAttribute('aria-disabled');
    for (const el of controlsOf(row)) setLocked(el, locked);
  }
  if (obs) discardOwn(); // our own writes (no root may take them for the host's)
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
  const obs = new MutationObserver(release);
  obs.observe(root, { attributes: true, attributeFilter: ['disabled'], subtree: true });
  observers.set(root, obs);
  allObservers.add(obs);
  syncSettingRows(root);
  const unbind = () => {
    root.removeEventListener('change', onChange);
    obs.disconnect();
    allObservers.delete(obs);
    observers.delete(root);
    bound.delete(root);
  };
  bound.set(root, unbind);
  return unbind;
}
