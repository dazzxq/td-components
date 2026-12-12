/**
 * field-error — a client-side inline error and helper note on a kit field, without reaching into its DOM (ADR 0058).
 * Pure module (no side effects on import). TEXT only: every message is written with `textContent`, never as HTML; no
 * `style` attribute, no `<style>` (CSP strict); no `instanceof` (elements of another document / iframe work).
 *
 * Targets (setFieldError / clearFieldError / setFieldNote):
 *   - a td control host (`<td-input-field>`, `<td-number-input>`, … — any custom element with the error contract), or an
 *     element inside one: delegated to the host's own `setError()` / `clearError()` / `setHelper()`;
 *   - a kit host the page has not defined yet (server-printed `<td-input-field>` before its module loads): the declarative
 *     `error-text` / `helper-text` attribute is set, which the component reads when it upgrades;
 *   - a host-less `.td-field` (PHP `td_field()` native mode, hand-written markup), or any element inside it (the control,
 *     the label, the footer): the footer line is put in the SAME state the server prints for `error` / `hint`:
 *
 *   <div class="td-field …" id="{id}">
 *     <label class="td-field__label" for="{id}-control">…</label>
 *     <input class="td-field__control" id="{id}-control" aria-invalid="true" aria-errormessage="{id}-error"
 *            aria-describedby="… {id}-error">
 *     <div class="td-field__footer">
 *       <span class="td-field-error" id="{id}-error" data-for="{id}-control">message</span>
 *       <div class="td-field__note" id="{id}-note" hidden>helper</div>
 *     </div>
 *   </div>
 *
 * The error never blocks a submit (like the error contract): use `setCustomValidity()` for that. The nodes written here carry
 * no `data-td-fv`, so `TdFormValidation.validate() / clear()` never touch them.
 */

const FORM_TAGS = new Set(['input', 'select', 'textarea']);
let counter = 0;

const text = (v) => (v === null || v === undefined ? '' : String(v));

/**
 * The kit field tags that own the error contract (`static errorContract` = true, `error-text` / `helper-text` attributes).
 * A FIXED list, not duck typing: a foreign custom element (whatever it is called, whatever it exposes) is never given the
 * message, because its method need not be text-only. A kit test keeps the list equal to the classes in src/.
 */
const KIT_FIELD_TAGS = new Set([
  'td-checkbox', 'td-choice-group', 'td-chip-input', 'td-color-picker', 'td-datetime-picker', 'td-datetime-range', 'td-dropdown',
  'td-dropzone', 'td-icon-picker', 'td-input-field', 'td-media-field', 'td-media-gallery', 'td-number-input', 'td-otp-input',
  'td-rich-text', 'td-scan-input', 'td-slider', 'td-toggle', 'td-tree', 'td-tree-select',
]);

/** Nearest ancestor-or-self element whose tag is a kit field tag AND exposes setError (= upgraded), or null. */
function hostOf(target) {
  for (let n = target; n && n.nodeType === 1; n = n.parentElement) {
    if (KIT_FIELD_TAGS.has(n.localName) && typeof n.setError === 'function') return n;
  }
  return null;
}

/**
 * Kit field host whose module has not defined it yet (`<td-input-field>` printed by the server, the page has not imported
 * the component): it has no setError() until then, so the intent is kept in the declarative attributes `error-text` /
 * `helper-text` that the component reads when it upgrades (it hydrates the server markup in place). Only a kit field tag that
 * is the target itself or carries the server marker `data-td-ssr` counts; any other element is not trusted (markup inside it
 * takes the `.td-field` path).
 */
function pendingHostOf(target) {
  for (let n = target; n && n.nodeType === 1; n = n.parentElement) {
    if (KIT_FIELD_TAGS.has(n.localName) && typeof n.setError !== 'function' && (n === target || n.hasAttribute('data-td-ssr'))) {
      const reg = n.ownerDocument.defaultView && n.ownerDocument.defaultView.customElements;
      if (reg && !reg.get(n.localName)) return n;
    }
  }
  return null;
}

/** @returns {{ host: Element }|{ pending: Element }|{ field: Element, target: Element }} */
function resolve(target, fn) {
  if (target && target.nodeType === 1) {
    const pending = pendingHostOf(target);
    if (pending) return { pending };
    const host = hostOf(target);
    if (host) {
      if (host.constructor.errorContract !== true) throw new TypeError(`${fn}: <${host.localName}> has no error contract`);
      return { host };
    }
    const field = target.closest('.td-field');
    if (field) return { field, target };
  }
  throw new TypeError(`${fn}: expected a td field host or an element inside .td-field`);
}

const child = (parent, cls) => [...parent.children].find((c) => c.classList.contains(cls)) || null;

/** The control that carries the error ARIA: the target itself when it is one, else the field's own control. */
function controlOf(field, target) {
  if (FORM_TAGS.has(target.localName) || target.classList.contains('td-field__control')) return target;
  return field.querySelector('.td-field__control') || field.querySelector('input:not([type="hidden"]), select, textarea');
}

/** ids derived from the field: the wrapper id, else the control id without `-control`, else a generated one. */
function baseId(field, control) {
  if (field.id) return field.id;
  if (control && control.id) return control.id.replace(/-control$/, '');
  field.id = `td-field-${++counter}`;
  return field.id;
}

function tokens(el, name) {
  return (el.getAttribute(name) || '').split(/\s+/).filter(Boolean);
}

function setTokens(el, name, list) {
  if (list.length) el.setAttribute(name, list.join(' '));
  else el.removeAttribute(name);
}

/** add / drop one id in aria-describedby (the author's other tokens stay, in order) */
function describe(control, id, on) {
  if (!control || !id) return;
  const list = tokens(control, 'aria-describedby').filter((t) => t !== id);
  if (on) list.push(id);
  setTokens(control, 'aria-describedby', list);
}

function footerOf(field, create) {
  let footer = child(field, 'td-field__footer');
  if (!footer && create) {
    footer = field.ownerDocument.createElement('div');
    footer.className = 'td-field__footer';
    field.appendChild(footer);
  }
  return footer;
}

/** the footer shows only while one of its children does */
function syncFooter(footer) {
  if (footer) footer.hidden = [...footer.children].every((c) => c.hidden);
}

const errorOf = (footer) => (footer ? child(footer, 'td-field-error') : null);

function showError(field, target, message) {
  const control = controlOf(field, target);
  const base = baseId(field, control);
  const footer = footerOf(field, true);
  let err = errorOf(footer);
  if (!err) {
    err = field.ownerDocument.createElement('span');
    err.className = 'td-field-error';
    footer.insertBefore(err, footer.firstChild);
  }
  const errId = err.id || `${base}-error`;
  err.id = errId;
  err.setAttribute('data-for', base); // same convention as td_field() / the error contract: the field (host) id
  err.textContent = message;
  err.hidden = false;
  const note = child(footer, 'td-field__note');
  if (note) {
    note.hidden = true;
    describe(control, note.id, false);
  }
  footer.hidden = false;
  if (control) {
    // ARIA ownership: aria-invalid / aria-errormessage are ours only while they are absent or already point at our line; an
    // error another source shows (TdFormValidation's native note) keeps them (the description still names both lines)
    const em = control.getAttribute('aria-errormessage');
    if (!em || em === errId) {
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-errormessage', errId);
    }
    describe(control, errId, true);
  }
}

function hideError(field, target) {
  const footer = footerOf(field, false);
  const err = errorOf(footer);
  if (!err) return;
  const control = controlOf(field, target);
  const errId = err.id;
  err.remove();
  if (control) {
    if (control.getAttribute('aria-errormessage') === errId) {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-errormessage');
    }
    describe(control, errId, false);
  }
  const note = child(footer, 'td-field__note');
  if (note && note.textContent) {
    note.hidden = false;
    describe(control, note.id, true);
  }
  syncFooter(footer);
}

/**
 * Show (or, with an empty message, clear) an inline error on a kit field. Text only.
 * @param {Element} target a td control host, a `.td-field`, or any element inside one
 * @param {string|number|null|undefined} message null / undefined / '' clear the error
 * @throws {TypeError} the target is neither a host with the error contract nor inside a `.td-field`
 */
export function setFieldError(target, message) {
  const r = resolve(target, 'setFieldError');
  const msg = text(message);
  if (r.pending) {
    if (msg) r.pending.setAttribute('error-text', msg);
    else r.pending.removeAttribute('error-text');
    return;
  }
  if (r.host) {
    r.host.setError(msg);
    return;
  }
  if (msg === '') hideError(r.field, r.target);
  else showError(r.field, r.target, msg);
}

/**
 * Clear the inline error of a kit field (also one the server printed). Idempotent.
 * @param {Element} target see setFieldError
 * @throws {TypeError} see setFieldError
 */
export function clearFieldError(target) {
  setFieldError(target, '');
}

/**
 * Set (or, with an empty text, clear) the helper note under a kit field. Text only. While an error shows the note stays hidden
 * and comes back when the error is cleared.
 * @param {Element} target see setFieldError
 * @param {string|number|null|undefined} value
 * @throws {TypeError} see setFieldError; or the host has no `setHelper()`
 */
export function setFieldNote(target, value) {
  const r = resolve(target, 'setFieldNote');
  const msg = text(value);
  if (r.pending) {
    if (msg) r.pending.setAttribute('helper-text', msg);
    else r.pending.removeAttribute('helper-text');
    return;
  }
  if (r.host) {
    if (typeof r.host.setHelper !== 'function') throw new TypeError(`setFieldNote: <${r.host.localName}> has no helper contract`);
    r.host.setHelper(msg);
    return;
  }
  const { field } = r;
  const control = controlOf(field, r.target);
  let footer = footerOf(field, msg !== '');
  let note = footer ? child(footer, 'td-field__note') : null;
  if (!note) {
    if (msg === '') return;
    note = field.ownerDocument.createElement('div');
    note.className = 'td-field__note';
    note.id = `${baseId(field, control)}-note`;
    const err = errorOf(footer);
    footer.insertBefore(note, err ? err.nextSibling : footer.firstChild);
  }
  note.textContent = msg;
  const shown = msg !== '' && !errorOf(footer);
  note.hidden = !shown;
  describe(control, note.id, shown);
  syncFooter(footer);
}
