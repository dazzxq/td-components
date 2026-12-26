/**
 * TdModal — stacked modal dialogs + Promise dialogs (static utility, no TdBaseElement). Token-native: needs td.css
 * (src/styles/components/modal.css + button.css); no Tailwind, no adopted/inline <style>, CSP-strict.
 *
 * DOM contract (one root per open dialog, portaled to <body>):
 *   <div id="{id}" class="td-modal td-modal--{xs|sm|md|lg|xl|2xl|3xl|4xl|5xl|full}[ td-modal--viewport][ td-modal--glass]"
 *        data-state="opening|open|closing" [data-covered]>
 *     <div class="td-modal__backdrop" aria-hidden="true"></div>             ← scrim, closes only with show({ backdropCloses }) (ADR 0006)
 *     <div class="td-modal__dialog td-glass-surface td-glass-surface--strong td-glass-surface--lg"
 *          role="dialog|alertdialog" aria-modal="true" aria-labelledby="{id}-title" | aria-label (no header)
 *          [aria-describedby="{id}-message"] tabindex="-1"
 *          (CSSOM: --td-modal-w, --td-modal-h, --td-modal-body-pad, --td-modal-body-overflow)>
 *       <div class="td-modal__header" [hidden]>
 *         <h2 class="td-modal__title" id="{id}-title">title</h2>
 *         <button type="button" class="td-modal__close" aria-label="Đóng" [hidden]>
 *           <span class="td-modal__close-icon" data-td-icon="close" aria-hidden="true">svg</span></button>
 *       </div>
 *       <div class="td-modal__body">body</div>
 *       <div class="td-modal__footer" [hidden]>footer | .td-btn actions</div>
 *     </div>
 *   </div>
 *
 * Behaviour (CHANGELOG v0.9.0 item 1):
 * - Each open dialog registers with the layer registry (utils/layers.js) at LAYERS.modal as a BLOCKING boundary:
 *   everything below it (page, lower modals, a lightbox) is `inert`; Tab is trapped (focus is pulled back from
 *   anywhere); Escape is consumed and does nothing (ADR 0006 — it never closes, and it never reaches a layer
 *   below); higher layers (dropdown menu, tooltip, loading) get the keyboard first. One scroll lease per stack.
 * - Focus: moves into the dialog on open. Initial target: `focusTarget` (only if connected AND inside the dialog)
 *   → v0.57.1 the first usable `[autofocus]` of the body / footer
 *   → first body field → first focusable other than the X → the X → the dialog. `autoFocus:false` → the dialog.
 *   On close, focus returns to the opener only when this dialog was on top (else it stays where it is); if the
 *   opener is gone/outside the new top dialog, the new top dialog is focused. Restored BEFORE `onClose`.
 * - z-index: `var(--td-z-modal)` for every dialog; DOM order stacks. Covered dialogs `[data-covered]` go solid.
 * - v0.95.0 (K7): `TdModal.setActionDisabled(id, index, disabled)` changes the base disabled state of an `actions`
 *   button at runtime; it survives the busy cycles of other actions.
 *
 * Trusted-HTML hatches (developer content ONLY, never user input): `show({ body: '<html string>' })` and
 * `messageHtml` on the Promise dialogs. `title`, `message`, button labels are always text — v0.59.0: `message` may also be
 * a Node (developer DOM, inserted as is) or an array (strings → one <p> each as TEXT, Nodes as is); never parsed HTML.
 *
 * @example
 * const id = TdModal.show({ title: 'Xin chào', body: formElement, actions: [
 *   { label: 'Hủy', value: false },
 *   { label: 'Lưu', variant: 'primary', value: true, onClick: () => save() }, // thenable → busy until settled
 * ] });
 * const ok = await TdModal.confirm({ title: 'Xóa?', message: 'Không thể hoàn tác.', confirmVariant: 'danger' });
 */

import { TdModalStackManager } from './td-modal-stack.js';
import {
  LAYERS, focusablesIn, setFocusHandoff, followFocusHandoff, restoreFocus,
} from '../utils/layers.js';
import { fillIconSlots } from '../icons/icon-runtime.js';
import '../icons/uses/td-modal.js';
import { transitionEndMs } from '../utils/transition.js';
import { openDialogLayer } from './dialog-layer.js';
import { externalOverlayAbove } from '../utils/external-overlay.js';
import { preparePhrase, phraseMatches } from '../utils/confirm-phrase.js';
import { mqBelow } from '../utils/breakpoints.js';

const MODAL_LAYER = LAYERS.modal; // --td-z-modal
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', 'full'];
const BTN_VARIANTS = ['primary', 'secondary', 'danger', 'success', 'warning', 'info'];
const CLASS_TOKEN = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const OVERFLOWS = ['visible', 'hidden', 'auto', 'scroll', 'clip'];
const FIELD = 'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled])';
const EXIT_MS = 240; // min wait before the root is removed (≥ --td-modal-exit-dur 200ms + margin; longer tokens extend it)
const REDUCED_EXIT_MS = 120; // reduced motion: the opacity-only fade (--td-dur-fast) when the computed style can't be read
const EXIT_MARGIN = 40;
const SPINNER = '<span class="td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true" hidden>'
  + '<svg class="td-spinner__svg" viewBox="0 0 50 50" aria-hidden="true" focusable="false">'
  + '<circle class="td-spinner__track" cx="25" cy="25" r="20"></circle>'
  + '<circle class="td-spinner__arc" cx="25" cy="25" r="20"></circle></svg></span>';

let confirmSeq = 0; // ids of the type-to-confirm field (v0.44.0)

const isThenable = (v) => !!v && (typeof v === 'object' || typeof v === 'function') && typeof v.then === 'function';

/**
 * A developer CSS value for `prop`, or '' (D22): must parse for that property and must not pull in url()/var().
 * @param {string} prop
 * @param {unknown} value
 * @param {string} option name for the warning
 */
/**
 * K-DSU-6: add site-owned classes (whitespace-separated string) to a modal part. A token must be a plain class name
 * (letters, digits, `_`, `-`; not starting with a digit or `-`) and must not start with `td-` (the kit's own
 * namespace: a site cannot fake `td-modal--viewport` & co). Bad tokens are skipped with a console.warn; a value that
 * is not a string is ignored. classList only (no attribute string, no markup) so it is CSP-safe.
 * @param {Element} el
 * @param {*} value
 * @param {string} option name for the warning
 */
function addPartClasses(el, value, option) {
  if (value === undefined || value === null) return;
  if (typeof value !== 'string') {
    console.warn(`TdModal: ignored ${option} (a string of class names is required)`);
    return;
  }
  for (const token of value.split(/\s+/)) {
    if (!token) continue;
    if (CLASS_TOKEN.test(token) && !token.startsWith('td-')) el.classList.add(token);
    else console.warn(`TdModal: ignored invalid class "${token}" in ${option}`);
  }
}

function cssValue(prop, value, option) {
  if (value === null || value === undefined || value === '') return '';
  const v = String(value).trim();
  const ok = v && v.length <= 200 && !/url\(|var\(|image-set\(|[;{}]/i.test(v)
    && typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports(prop, v);
  if (!ok) {
    console.warn(`TdModal: ignored invalid ${option} "${v}"`);
    return '';
  }
  return v;
}

function prefersReducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/**
 * Build a `.td-btn` button (label as text). Busy state = aria-busy + aria-disabled + spinner (button.css).
 * @param {string} label
 * @param {string} variant
 * @returns {HTMLButtonElement}
 */
function makeButton(label, variant) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `td-btn td-btn--${BTN_VARIANTS.includes(variant) ? variant : 'secondary'}`;
  const text = document.createElement('span');
  text.className = 'td-btn__label';
  text.textContent = label == null ? '' : String(label);
  btn.appendChild(text);
  btn.insertAdjacentHTML('beforeend', SPINNER); // constant markup, no interpolation
  return btn;
}

function setButtonBusy(btn, busy) {
  if (busy) {
    btn.setAttribute('aria-busy', 'true');
    btn.setAttribute('aria-disabled', 'true');
  } else {
    btn.removeAttribute('aria-busy');
    btn.removeAttribute('aria-disabled');
  }
  const spinner = btn.querySelector('.td-btn__spinner');
  if (spinner) spinner.hidden = !busy;
}

export class TdModal {
  /**
   * Default labels (Vietnamese); override per site: `TdModal.labels.close = 'Close'`. `*Title` / `confirmMessage`
   * are the defaults of the Promise dialogs when the call passes no `title` / `message`.
   */
  static labels = {
    close: 'Đóng',
    confirm: 'Xác nhận',
    cancel: 'Hủy',
    ok: 'Đóng', // v0.163.0 (was 'OK'): the single button of success / error / info; `confirm()` keeps 'Xác nhận' (pass a verb)
    confirmTitle: 'Xác nhận',
    confirmMessage: 'Bạn có chắc chắn?',
    successTitle: 'Thành công',
    errorTitle: 'Lỗi',
    infoTitle: 'Thông tin',
    loading: 'Đang tải', // v0.164.0 (garagesale): accessible name of a `TdModal.setTitle(id, '', { pending: true })` title
    // v0.44.0 type-to-confirm (`{phrase}` → the phrase, always as text)
    typeToConfirmLabel: 'Gõ {phrase} để xác nhận',
    typeToConfirmMismatch: 'Chưa khớp, hãy gõ đúng {phrase}',
    typeToConfirmMatched: 'Đã khớp, có thể xác nhận',
  };

  /**
   * Compatibility map: modal id → `{ el, layer }` while the dialog's keyboard/inert registration is active.
   * @type {Map<string, { el: HTMLElement, layer: { release(): void, isTop(): boolean } }>}
   */
  static _focusTrapHandlers = new Map();

  /**
   * Build the modal root (not yet attached).
   * @private
   * @param {string} id
   * @returns {HTMLElement}
   */
  static _createModalElement(id) {
    const root = document.createElement('div');
    root.id = id;
    root.className = 'td-modal td-modal--md';
    root.setAttribute('data-state', 'opening');
    // Static markup only; every dynamic value is set below through the DOM (textContent / attributes).
    root.innerHTML = '<div class="td-modal__backdrop" aria-hidden="true"></div>'
      + '<div class="td-modal__dialog td-glass-surface td-glass-surface--strong td-glass-surface--lg"'
      + ' role="dialog" aria-modal="true" tabindex="-1">'
      + '<div class="td-modal__header"><h2 class="td-modal__title"></h2>'
      + '<button type="button" class="td-modal__close">'
      + '<span class="td-modal__close-icon" data-td-icon="close" aria-hidden="true"></span></button></div>'
      + '<div class="td-modal__body"></div>'
      + '<div class="td-modal__footer" hidden></div>'
      + '</div>';
    root.querySelector('.td-modal__title').id = `${id}-title`;
    root.querySelector('.td-modal__close').setAttribute('aria-label', TdModal.labels.close || 'Đóng');
    fillIconSlots(root);
    // No backdrop-click close by default (ADR 0006; opt-in `backdropCloses`, v0.78.0). Keep focus in the dialog when the
    // scrim is clicked.
    root.querySelector('.td-modal__backdrop').addEventListener('mousedown', (e) => e.preventDefault());
    return root;
  }

  /**
   * Show a modal.
   * @param {Object} options
   * @param {string} [options.title='Modal'] - Title (text).
   * @param {string|Node} [options.body=''] - Body: a Node (preferred) or an HTML string. **The string form is a
   *   TRUSTED-HTML hatch** (`innerHTML`): developer markup only, never user input.
   * @param {HTMLElement[]|HTMLElement|null} [options.footer=null] - Footer element(s), appended as is.
   * @param {Array<{label: string, id?: string, variant?: string, value?: *, close?: boolean, disabled?: boolean,
   *   onClick?: (ctx: {id: string, value: *, button: HTMLButtonElement}) => (boolean|void|PromiseLike<*>)}>}
   *   [options.actions] - Footer buttons (`.td-btn`; wins over `footer`). `onClick` returning a thenable keeps
   *   the dialog open with that button busy (`aria-busy`) and the other actions + X disabled; resolved `false`,
   *   sync `false`, `close:false` or a rejection keep it open; otherwise it closes and `onClose(value)` gets the
   *   action's `value`. `disabled` is the button's BASE state: a busy cycle restores it when it ends; change it at
   *   runtime with `TdModal.setActionDisabled(id, index, disabled)` (never by assigning `ctx.button.disabled`).
   *   Opt-in (K-DSU-15): `id` (non-empty string, unique per dialog) names the action for `TdModal.getAction(modalId, ref)`
   *   (the rendered button) and `TdModal.setActionState(modalId, ref, { busy, disabled, label })`; `ref` is that id or the index.
   *   Opt-in (K-OVR-2): `shortLabel` (string) — under 720 px (kit md) the button shows it, nowrap; the full `label` stays the
   *   accessible name (`aria-label`) and becomes a td-tooltip. `grow` (boolean) — under 720 px the button takes the free
   *   width of the footer row (`flex-grow: 1`). Neither set → unchanged.
   * @param {string} [options.size='md'] - xs, sm, md, lg, xl, 2xl, 3xl, 4xl, 5xl, full.
   * @param {string|null} [options.width=null] - Custom width (any valid CSS width without url()/var()).
   * @param {string|null} [options.height=null] - Custom height (same rule).
   * @param {boolean} [options.fullViewport=false] - Dialog fills the viewport (no bottom sheet).
   * @param {boolean} [options.closable=true] - Show the X. The modal never closes on backdrop click unless
   *   `backdropCloses`, nor on Escape unless `escapeCloses`.
   * @param {boolean} [options.escapeCloses=false] - Escape closes the dialog (not while an action is busy). Only for
   *   dialogs whose close loses no user data (ADR 0006 addendum), e.g. pickers.
   * @param {boolean} [options.backdropCloses=false] - v0.78.0: a click that starts AND ends on the scrim closes the
   *   dialog (top dialog only; not while busy; through `beforeClose` with `reason: 'backdrop'`). Same rule as
   *   `escapeCloses`: only for dialogs whose close loses no user data.
   * @param {'solid'|'glass'} [options.surface='solid'] - v0.96.0: `'glass'` = frosted dialog surface (class
   *   `td-modal--glass`, tokens `--td-modal-glass-bg` / `--td-modal-glass-blur`); falls back to solid under reduced
   *   transparency, `data-td-glass="off"`, more contrast and forced colours. Any other value = solid.
   * @param {'default'|'fade'} [options.motion='default'] - v0.102.0: `'fade'` = this dialog only fades in / out (no
   *   scale, no sheet slide; class `td-modal--fade`). Any other value = the default motion, `fullViewport` included.
   * @param {'fill'} [options.footerLayout] - K-DSU-6: `'fill'` = the footer's actions take the free width of the row
   *   (`flex: 1 1 auto`) and never wrap their text, at every width (class `td-modal--footer-fill`). Any other value =
   *   unchanged. `actions[].grow` / `shortLabel` still work (they are a subset of / complementary to `fill`).
   * @param {string} [options.class] - K-DSU-6: site classes (whitespace-separated) added to the `.td-modal` root.
   * @param {string} [options.dialogClass] - same, on `.td-modal__dialog`.
   * @param {string} [options.titleClass] - same, on `.td-modal__title`.
   * @param {string} [options.bodyClass] - same, on `.td-modal__body`. Tokens must be plain class names and must not start
   *   with `td-`; bad ones are skipped with a console.warn. Promise dialogs ignore all of these.
   * @param {boolean} [options.showHeader=true] - Without a header the title becomes the dialog's `aria-label`.
   * @param {string} [options.labelledBy] - K-DSU-15: id of an element INSIDE the body that names the dialog: sets
   *   `aria-labelledby` to it and drops `aria-label` (replaces the title as the accessible name). An id that is not in the
   *   body → console.warn and the default naming stays. Not set → unchanged.
   * @param {boolean} [options.showFooter=true]
   * @param {Function|null} [options.onClose=null] - Called once on every close path, after focus is restored.
   * @param {(root: HTMLElement, payload: *) => void} [options.onShow] - Called once after the open state is set
   *   (second animation frame) unless the modal was closed before; errors are caught and warned.
   * @param {*} [options.onShowPayload] - Second argument of `onShow`.
   * @param {boolean} [options.autoFocus=true] - false: focus the dialog itself instead of the first field.
   * @param {HTMLElement|null} [options.focusTarget=null] - Initial focus (honoured only if inside the dialog).
   * @param {string|number} [options.bodyPadding] - Body padding (valid CSS padding).
   * @param {string} [options.bodyOverflow] - visible | hidden | auto | scroll | clip.
   * @param {Element|null} [options.themeRoot=null] - v0.42.0 (ADR 0020): render in the theme scope
   *   (`[data-td-theme]`) of this element; without it the dialog follows the page theme.
   * @param {(ctx: { reason: 'button'|'escape'|'action'|'request'|'backdrop', value: * }) => (boolean|void|PromiseLike<boolean|void>)}
   *   [options.beforeClose] - v0.44.0 guard of the USER close paths (X, Escape with `escapeCloses`, the scrim with
   *   `backdropCloses`, a closing action —
   *   also "Lưu": call `tracker.markClean()` before it returns —, `requestClose()`). `false` (sync or resolved) keeps
   *   the dialog open, so does a throw / rejection (console.error); anything else closes. While it is pending, further
   *   attempts share it and actions do not run. `close()` / `closeById()` / `closeAll()` never run it.
   * @returns {string} Modal id
   */
  static show(options = {}) {
    return TdModal._open(options, null);
  }

  /**
   * @private
   * @param {Object} options public show() options
   * @param {{ role?: string, message?: HTMLElement }|null} internal promise-dialog extras
   */
  static _open(options = {}, internal = null) {
    const opts = options || {};
    const id = TdModalStackManager.generateId();
    const root = TdModal._createModalElement(id);
    const dialog = /** @type {HTMLElement} */ (root.querySelector('.td-modal__dialog'));
    const opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement : null;

    const instance = {
      id,
      element: root,
      dialog,
      opener,
      // the open modal the opener lives in (focus falls back through closed ancestors' openers)
      openerOwner: opener ? TdModalStackManager.stack.find((m) => m.element.contains(opener)) || null : null,
      onClose: typeof opts.onClose === 'function' ? opts.onClose : null,
      closable: opts.closable !== false,
      closed: false,
      busy: false,
      // v0.44.0: guard of the user close paths (show() only — the Promise dialogs pass no beforeClose)
      beforeClose: !internal && typeof opts.beforeClose === 'function' ? opts.beforeClose : null,
      guarding: null, // the pending guard's Promise<boolean>
      layer: null,
      close: (value) => TdModal._closeInstance(instance, value),
    };

    TdModal._configureModal(root, opts, instance);
    // v0.96.0: opt-in frosted surface, show() only (the Promise dialogs stay solid); any other value = solid
    if (!internal && opts.surface === 'glass') root.classList.add('td-modal--glass');
    // v0.102.0: opt-in fade-only motion (no scale / slide), show() only; any other value = the default motion
    if (!internal && opts.motion === 'fade') root.classList.add('td-modal--fade');
    // K-DSU-6: opt-in footer layout + site classes on the parts, show() only (after _configureModal reset root.className)
    if (!internal) {
      if (opts.footerLayout === 'fill') root.classList.add('td-modal--footer-fill');
      addPartClasses(root, opts.class, 'class');
      addPartClasses(dialog, opts.dialogClass, 'dialogClass');
      addPartClasses(root.querySelector('.td-modal__title'), opts.titleClass, 'titleClass');
      addPartClasses(root.querySelector('.td-modal__body'), opts.bodyClass, 'bodyClass');
    }
    // v0.78.0 (ADR 0006 addendum): opt-in backdrop close, show() only (the Promise dialogs never take it)
    if (!internal && opts.backdropCloses === true) TdModal._bindBackdropClose(instance);
    if (internal && internal.role) dialog.setAttribute('role', internal.role);
    if (internal && internal.message) {
      internal.message.id = `${id}-message`;
      dialog.setAttribute('aria-describedby', internal.message.id);
    }

    document.body.appendChild(root);
    TdModalStackManager.push(instance);
    const autoFocus = opts.autoFocus !== false;
    const focusTarget = opts.focusTarget || null;
    // v0.27.0 (§A): the layer mechanics live in the shared dialog-layer controller — same order, same timing.
    instance.handle = openDialogLayer({
      root,
      dialog,
      themeFrom: typeof Element !== 'undefined' && opts.themeRoot instanceof Element ? opts.themeRoot : null,
      viewport: { root, scroller: dialog.querySelector('.td-modal__body') }, // v0.36.2: above the keyboard
      layer: MODAL_LAYER,
      // v0.91.0: gutter colour lease (the stack pushed above holds the scroll one). v0.138.1: a full-viewport surface sits
      // right beside the strip → the lease is the dialog (its surface colour), a centred dialog keeps its scrim
      scrim: root.classList.contains('td-modal--viewport') ? dialog : root.querySelector('.td-modal__backdrop'),
      opener,
      // ADR 0006: Escape never closes (consumed so it cannot reach a layer below) — except `escapeCloses` dialogs
      // whose close loses no user data (e.g. the datetime picker keeps a pending copy); never while busy.
      onEscape: () => {
        if (opts.escapeCloses === true && !instance.busy) TdModal._requestClose(instance, 'escape');
        return true;
      },
      // v0.21.1 F4: opened over a lightbox that sits above the modals (lightbox opened from a modal) → promoted above
      // it; under TdModalStackManager.BASE_Z_INDEX its normal z is the stack's (kept in sync by _sync()).
      baseZ: () => (TdModalStackManager._zBase() !== null ? instance.zIndex : null),
      // The initial target is chosen once the content is laid out (second frame); focus moved into the dialog at once.
      onOpened: () => {
        if (!TdModal._isOpen(id)) return;
        root.setAttribute('data-state', 'open');
        TdModal._initialFocus(instance, autoFocus, focusTarget);
        if (typeof opts.onShow === 'function') {
          try { opts.onShow(root, opts.onShowPayload); } catch (err) { console.warn('TdModal onShow failed:', err); }
        }
      },
      wasTop: () => TdModalStackManager.getTop() === instance,
      beforeRelease: () => {
        TdModalStackManager.removeById(instance.id);
        TdModal._removeFocusTrap(instance.id);
      },
      restoreFocus: (ctx) => TdModal._restoreFocus(instance, ctx),
      // onClose: called once on every close path, after focus is restored, before the exit transition
      onClosing: (value) => {
        if (typeof instance.onClose === 'function') instance.onClose(value);
      },
      exitMs: () => TdModal._exitMs(instance),
    });
    instance.layer = instance.handle.layer;
    TdModal._focusTrapHandlers.set(id, { el: root, layer: instance.layer });
    return id;
  }

  /**
   * @private
   * @param {object} instance
   * @param {boolean} autoFocus
   * @param {HTMLElement|null} focusTarget
   */
  static _initialFocus(instance, autoFocus, focusTarget) {
    const { dialog, element: root } = instance;
    if (TdModalStackManager.getTop() !== instance) return; // a later modal owns focus
    const active = document.activeElement;
    if (active && active !== dialog && active !== document.body && root.contains(active)) return; // user moved on
    const tryFocus = (el) => {
      if (!el || typeof el.focus !== 'function') return false;
      try { el.focus({ preventScroll: true }); } catch { return false; }
      return document.activeElement === el;
    };
    if (autoFocus) {
      if (focusTarget instanceof HTMLElement && focusTarget.isConnected && dialog.contains(focusTarget)
        && tryFocus(focusTarget)) return;
      const body = dialog.querySelector('.td-modal__body');
      const eligible = new Set(focusablesIn(dialog));
      // v0.57.1: the first usable [autofocus] of the body / footer (DOM order). A host that is not focusable itself
      // (e.g. <td-input-field autofocus>) hands it to its first eligible descendant; disabled / hidden ones are skipped
      // (eligible = focusablesIn: not :disabled, no [hidden]/[inert] ancestor, rendered, visible).
      for (const part of dialog.querySelectorAll('.td-modal__body, .td-modal__footer')) {
        for (const el of part.querySelectorAll('[autofocus]')) {
          if (el.matches(':disabled') || el.hasAttribute('disabled')) continue;
          if (eligible.has(el) && tryFocus(el)) return;
          // Codex impl r1: a visible element focusable only by script (tabindex="-1") is a valid autofocus target too
          const shown = !el.closest('[hidden], [inert]') && el.getClientRects().length > 0;
          if (shown && !eligible.has(el) && tryFocus(el)) return;
          const inner = [...eligible].find((f) => f !== el && el.contains(f));
          if (inner && tryFocus(inner)) return;
        }
      }
      const fields = body ? [...body.querySelectorAll(FIELD)].filter((el) => eligible.has(el)) : [];
      for (const el of fields) if (tryFocus(el)) return;
      const close = dialog.querySelector('.td-modal__close');
      for (const el of eligible) if (el !== close && tryFocus(el)) return;
      if (tryFocus(close)) return;
    }
    tryFocus(dialog);
  }

  /**
   * v0.44.0: ask to close a modal THROUGH its `beforeClose` guard (for a hand-built footer). Not while an action is busy.
   * `close()` / `closeById()` / `closeAll()` stay unguarded (the app's own decision — logout, route change).
   * @param {string} modalId
   * @param {*} [value] passed to the guard and to onClose
   * @returns {Promise<boolean>} true once closed; false when it stays open (guard refused, busy, unknown id)
   */
  static requestClose(modalId, value) {
    const inst = TdModalStackManager.stack.find((m) => m.id === modalId);
    if (!inst || typeof inst.close !== 'function' || !inst.handle) return Promise.resolve(false);
    return TdModal._requestClose(inst, 'request', value);
  }

  /**
   * @private v0.44.0 (QĐ 12-15): the guarded close. Sync guard → closes (or not) synchronously; async → `guarding`
   * until it settles (further attempts get the same Promise); a code close meanwhile drops the result silently.
   * @param {object} inst
   * @param {'button'|'escape'|'action'|'request'|'backdrop'} reason
   * @param {*} [value]
   * @returns {Promise<boolean>}
   */
  static _requestClose(inst, reason, value) {
    if (inst.closed) return Promise.resolve(false);
    if (inst.guarding) return inst.guarding;
    if (inst.busy) return Promise.resolve(false);
    const guard = inst.beforeClose;
    if (typeof guard !== 'function') {
      inst.close(value);
      return Promise.resolve(true);
    }
    let result;
    let then;
    try {
      result = guard({ reason, value });
      // `.then` is read ONCE, here (review r2 / r3 E): a throwing getter is a refusal; the captured function is the one
      // called below — a stateful getter cannot answer "thenable" now and "plain value" later
      then = !!result && (typeof result === 'object' || typeof result === 'function') ? result.then : undefined;
    } catch {
      console.error('TdModal: beforeClose threw — the dialog stays open'); // fixed text, never the caller's error (SEC-3)
      return Promise.resolve(false);
    }
    if (typeof then !== 'function') {
      if (result === false || inst.closed) return Promise.resolve(inst.closed);
      inst.close(value);
      return Promise.resolve(true);
    }
    const pending = Promise.resolve().then(() => new Promise((res, rej) => {
      // the captured `then` — never re-read — called only AFTER the pending Promise is installed below (review r4 E2):
      // a synchronous thenable re-entering requestClose() gets that same Promise, never a second guard run
      try { then.call(result, res, rej); } catch { rej(); }
    })).then((v) => {
      inst.guarding = null;
      if (inst.closed) return true; // closed by code meanwhile: the guard's answer no longer matters
      if (v === false) return false;
      inst.close(value);
      return true;
    }, () => {
      inst.guarding = null;
      if (inst.closed) return true;
      console.error('TdModal: beforeClose rejected — the dialog stays open');
      return false;
    });
    inst.guarding = pending;
    return pending;
  }

  /**
   * @private v0.78.0: `backdropCloses` — a click that STARTED and ENDED on this dialog's scrim asks to close
   * (`reason: 'backdrop'`, through busy / beforeClose like Escape). A text selection dragged out of the dialog, a press
   * that began before the dialog existed, or a dialog that is not on top never closes (lightbox precedent).
   * @param {object} inst
   */
  static _bindBackdropClose(inst) {
    const backdrop = inst.element.querySelector('.td-modal__backdrop');
    let downOnBackdrop = false;
    inst.element.addEventListener('pointerdown', (e) => {
      downOnBackdrop = e.target === backdrop && e.isPrimary !== false && e.button === 0
        && !externalOverlayAbove(inst.element); // ADR 0042: external UI above owns the press
    });
    backdrop.addEventListener('click', (e) => {
      const armed = downOnBackdrop;
      downOnBackdrop = false;
      if (!armed || e.target !== backdrop || inst.closed || externalOverlayAbove(inst.element)) return;
      if (TdModalStackManager.getTop() !== inst || (inst.handle && !inst.handle.layer.isTop())) return;
      TdModal._requestClose(inst, 'backdrop');
    });
  }

  /**
   * v0.95.0 (K7): change the BASE disabled state of an `actions` button of an open `show()` dialog at runtime. The
   * state survives the busy cycles of other actions (a busy cycle ends by restoring the base state, never the
   * initial `actions[i].disabled`). Idle → applied at once; the button that is busy keeps its busy state and takes
   * the new value when its cycle ends; other buttons during a busy cycle take it when the cycle ends. A focused button
   * that becomes disabled hands focus to the dialog first (focus never drops out of the modal).
   * @param {string} modalId id returned by `show()`
   * @param {number} index position in the ORIGINAL `actions` array (non-object entries keep their index)
   * @param {boolean} disabled
   * @returns {boolean} true when applied; false for an unknown / closed modal, a dialog without `actions` (own
   *   `footer`, Promise dialogs), or an index that is not an integer naming a rendered button. Never throws.
   */
  static setActionDisabled(modalId, index, disabled) {
    if (!Number.isInteger(index)) return false;
    const found = TdModal._findAction(modalId, index);
    if (!found) return false;
    TdModal._applyActionDisabled(found.inst, found.entry, disabled);
    return true;
  }

  /**
   * K-DSU-15: the rendered footer button of an `actions` entry of an open `show()` dialog — a handle for focus,
   * measuring or a tooltip, so callers never query `.td-modal__footer button`. Change its state with
   * `TdModal.setActionState()`, never by assigning `button.disabled` / `aria-busy` yourself.
   * @param {string} modalId id returned by `show()`
   * @param {string|number} ref `actions[].id` (string) or the position in the ORIGINAL `actions` array (integer)
   * @returns {HTMLButtonElement|null} null for an unknown / closed modal, a dialog without `actions` or an unknown ref
   */
  static getAction(modalId, ref) {
    const found = TdModal._findAction(modalId, ref);
    return found ? found.entry.btn : null;
  }

  /**
   * K-DSU-15: change the state of one `actions` button of an open `show()` dialog. Only the keys present are applied.
   * - `disabled` (boolean): the BASE disabled state, exactly `TdModal.setActionDisabled()`.
   * - `hidden` (boolean): v0.164.0 (garagesale) show / hide the button (`button.hidden`; not a disabled state, it keeps the
   *   base `disabled` and any busy cycle). A focused button that gets hidden hands focus to the dialog first.
   * - `label` (string): the button text (text only). With a `shortLabel` it is the new full label; the short one stays.
   * - `busy` (boolean): true → the button is busy (`aria-busy`, spinner) and the other actions + X are disabled, Escape /
   *   scrim / X do not close — the same lock as an `onClick` that returns a thenable; false → release. Only a busy set
   *   here is released here (the pending `onClick` thenable holds its own busy; the button stays busy until both end).
   * @param {string} modalId id returned by `show()`
   * @param {string|number} ref `actions[].id` (string) or the original index (integer)
   * @param {{ busy?: boolean, disabled?: boolean, hidden?: boolean, label?: string }} state
   * @returns {boolean} true when applied; false for an unknown / closed modal, no `actions`, an unknown ref, a non-object
   *   `state`, or `busy: true` while another action's busy cycle is running (the other keys are still applied). Never throws.
   */
  static setActionState(modalId, ref, state) {
    const found = TdModal._findAction(modalId, ref);
    if (!found || !state || typeof state !== 'object') return false;
    const { inst, entry } = found;
    if ('disabled' in state && state.disabled !== undefined) TdModal._applyActionDisabled(inst, entry, state.disabled);
    if ('hidden' in state && state.hidden !== undefined) {
      // v0.164.0: focus never drops out of the modal (a hidden button loses focus to <body>)
      if (state.hidden && document.activeElement === entry.btn) inst.dialog.focus({ preventScroll: true });
      entry.btn.hidden = !!state.hidden;
    }
    if ('label' in state && state.label != null) TdModal._applyActionLabel(entry, String(state.label));
    if ('busy' in state && state.busy !== undefined) {
      if (state.busy) {
        if (inst.busy && !entry.ownBusy && !entry.externalBusy) return false; // another action is busy — never stack
        entry.setOwnerBusy('externalBusy', true);
      } else if (entry.externalBusy) {
        entry.setOwnerBusy('externalBusy', false);
      }
    }
    return true;
  }

  /**
   * v0.164.0 (garagesale): change the title of an OPEN dialog (e.g. when the real title arrives after a fetch). Text only
   * (`textContent`, never HTML). With `showHeader: false` the dialog's `aria-label` follows the title. `pending: true`
   * shows a `td-skeleton` bar instead of the text, plus `span.td-sr-only` with `TdModal.labels.loading` so the accessible
   * name is "Đang tải" (header shown: `aria-labelledby` reads it; no header: `aria-label`); the next `setTitle(id, text)`
   * replaces it.
   * @param {string} modalId id returned by `show()` (any open dialog)
   * @param {string} text the title (ignored while `pending`)
   * @param {{ pending?: boolean }} [opts]
   * @returns {boolean} false for an unknown / closed modal or one without a title node. Never throws.
   */
  static setTitle(modalId, text, opts) {
    const inst = TdModalStackManager.stack.find((m) => m.id === modalId);
    const titleEl = inst && !inst.closed ? inst.element.querySelector('.td-modal__title') : null;
    if (!titleEl) return false;
    const pending = !!(opts && typeof opts === 'object' && opts.pending);
    const name = pending ? String(TdModal.labels.loading || 'Đang tải') : (text == null ? '' : String(text));
    if (pending) {
      const bar = document.createElement('span');
      bar.className = 'td-skeleton td-skeleton--w-50';
      bar.setAttribute('aria-hidden', 'true');
      const sr = document.createElement('span');
      sr.className = 'td-sr-only';
      sr.textContent = name;
      titleEl.replaceChildren(bar, sr);
    } else {
      titleEl.textContent = name;
    }
    const header = inst.element.querySelector('.td-modal__header');
    if (header && header.hidden) {
      if (name) inst.dialog.setAttribute('aria-label', name);
      else inst.dialog.removeAttribute('aria-label');
    }
    return true;
  }

  /** @private action entry by id (string) or original index (integer) of an open dialog with `actions` */
  static _findAction(modalId, ref) {
    const inst = TdModalStackManager.stack.find((m) => m.id === modalId);
    if (!inst || inst.closed || !Array.isArray(inst.actionEntries)) return null;
    const entry = typeof ref === 'string' ? inst.actionIds && inst.actionIds.get(ref)
      : Number.isInteger(ref) ? inst.actionEntries[ref] : null;
    return entry ? { inst, entry } : null;
  }

  /** @private base disabled state of one action (see setActionDisabled) */
  static _applyActionDisabled(inst, entry, disabled) {
    entry.disabled = !!disabled;
    // the busy button keeps its state until its cycle ends; the others are disabled by the cycle and read
    // entry.disabled when it ends (setBusy) — only an idle dialog applies at once
    if (!inst.busy) {
      if (entry.disabled && document.activeElement === entry.btn) inst.dialog.focus({ preventScroll: true });
      entry.btn.disabled = entry.disabled;
    }
  }

  /** @private text of one action; a shortLabel entry keeps showing the short text below the md breakpoint */
  static _applyActionLabel(entry, label) {
    const short = entry.short;
    if (short) {
      short.label = label;
      if (entry.btn.hasAttribute('data-td-short')) {
        entry.btn.setAttribute('aria-label', label);
        entry.btn.setAttribute('data-tooltip', label);
        return;
      }
    }
    const text = entry.btn.querySelector('.td-btn__label');
    if (text) text.textContent = label;
  }

  /** Close the top modal. */
  static close() {
    const top = TdModalStackManager.getTop();
    if (top) this.closeById(top.id);
  }

  /**
   * Close a modal by id (any position in the stack).
   * @param {string} modalId
   */
  static closeById(modalId) {
    const inst = TdModalStackManager.stack.find((m) => m.id === modalId);
    if (inst && typeof inst.close === 'function') {
      inst.close();
      return;
    }
    TdModal._removeFocusTrap(modalId);
    const removed = TdModalStackManager.removeById(modalId);
    if (removed && removed.element && removed.element.parentNode) removed.element.remove();
  }

  /** Close every modal (top first); focus ends on the bottom-most opener. */
  static closeAll() {
    TdModalStackManager.closeAll();
    for (const id of Array.from(TdModal._focusTrapHandlers.keys())) TdModal._removeFocusTrap(id);
  }

  /**
   * @private single close path (idempotent)
   * @param {object} inst
   * @param {*} [value] passed to onClose (action value)
   */
  static _closeInstance(inst, value) {
    if (inst.closed) return;
    inst.closed = true;
    if (typeof inst.disposeShortLabels === 'function') inst.disposeShortLabels();
    // v0.27.0 (§A): phase 1 of the shared dialog-layer close (popups covered, closing state + inert dialog, stack
    // bookkeeping, layer released, focus restored by _restoreFocus below, onClose) — then the root is removed after the
    // exit transition (_exitMs). Same steps, same order as before the extraction.
    inst.handle.close(value);
  }

  /**
   * @private Focus (D10) on close — the modal's own restore (stack-aware), run by the dialog-layer controller.
   * @param {object} inst
   * @param {{ wasTop: boolean, focusWasHere: boolean, over: Element|null }} ctx
   */
  static _restoreFocus(inst, ctx) {
    const root = inst.element;
    const { wasTop, focusWasHere, over } = ctx;
    // Focus (D10): resolved when this dialog was on top; moved only if focus was in it (never steal it from a higher
    // layer — that layer follows the hand-off when it releases, e.g. the loading overlay).
    // The outward opener: walk out of dialogs that are gone, then through closed overlays' hand-offs (an opener inside
    // a closed lightbox → that lightbox's opener). Never a node of this closing dialog (v0.21.1 review round 2: an
    // out-of-order teardown could otherwise hand focus back to ourselves).
    let opener = inst.opener;
    let owner = inst.openerOwner;
    while (opener && owner && owner.closed) { // opener sat in a dialog that is gone → that dialog's opener
      opener = owner.opener;
      owner = owner.openerOwner;
    }
    let resolved = followFocusHandoff(opener);
    if (resolved && root.contains(resolved)) resolved = null;
    if (wasTop) {
      const newTop = TdModalStackManager.getTop();
      // v0.21.1: promoted over a still-open layer (modal → lightbox → this modal) → that layer is the one below, not
      // the previous modal (inert under it): the opener inside it, else that layer itself; then the new top dialog.
      const below = over ? over : (newTop ? newTop.element : null);
      const openerOk = !!resolved && resolved.isConnected && (!below || below.contains(resolved));
      const overTarget = over
        ? /** @type {HTMLElement|null} */ (over.querySelector('[role="dialog"], [role="alertdialog"]'))
          || (over instanceof HTMLElement ? over : null)
        : null;
      const chain = [openerOk ? resolved : null, overTarget, newTop ? newTop.dialog : null]
        .filter((t) => t instanceof HTMLElement && !root.contains(t));
      setFocusHandoff(root, chain[0] || null);
      if (focusWasHere) {
        let moved = false;
        for (const t of chain) { // a target that cannot take focus (inert / hidden) → the next one down
          try { t.focus({ preventScroll: true }); } catch { /* ignore */ }
          if (document.activeElement === t) { moved = true; break; }
        }
        // Every explicit target failed (e.g. the opener was removed and an UNPROMOTED lightbox is below): the top
        // registered boundary (its dialog / element) — restoreFocus never returns into this dialog (released above).
        if (!moved) moved = restoreFocus(null) && !root.contains(document.activeElement);
        if (!moved && root.contains(document.activeElement) && document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    } else {
      // Not on top (closed under a higher dialog / lightbox): whoever later resolves through this dialog follows its
      // own outward opener chain, not the current top dialog (which may be the very dialog resolving it).
      setFocusHandoff(root, resolved);
    }
  }

  /**
   * @private How long the closing root stays connected: the whole exit transition actually computed in the closing
   * state (dialog + scrim) — under reduced motion that is the 120 ms opacity fade (P5), otherwise the longer of
   * --td-modal-exit-dur (scale) and --td-modal-exit-fade-dur (opacity, scrim).
   * @param {object} inst
   * @returns {number}
   */
  static _exitMs(inst) {
    const root = inst.element;
    const measured = transitionEndMs(inst.dialog, root.querySelector('.td-modal__backdrop'));
    if (prefersReducedMotion()) return (measured === null ? REDUCED_EXIT_MS : measured) + EXIT_MARGIN;
    return Math.max(EXIT_MS, TdModal._cssMs(root, '--td-modal-exit-dur', 0) + EXIT_MARGIN, (measured || 0) + EXIT_MARGIN);
  }

  /**
   * @private a CSS time custom property of `el` in ms ("300ms" / "0.3s"); `fallback` when unset or unparsable.
   * @param {Element} el
   * @param {string} prop
   * @param {number} fallback
   * @returns {number}
   */
  static _cssMs(el, prop, fallback) {
    let raw = '';
    try { raw = getComputedStyle(el).getPropertyValue(prop).trim(); } catch { return fallback; }
    const m = /^(-?[\d.]+)(ms|s)$/i.exec(raw);
    if (!m) return fallback;
    const n = Number(m[1]) * (m[2].toLowerCase() === 's' ? 1000 : 1);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  /**
   * Whether a modal with this id is still open (in the stack).
   * @private
   * @param {string} modalId
   */
  static _isOpen(modalId) {
    return TdModalStackManager.stack.some((m) => m.id === modalId);
  }

  /**
   * Promise-dialog message block (role=alertdialog + aria-describedby → the text).
   * v0.59.0: `message` = a string (unchanged: `<p>` + textContent), a Node (Element /
   * DocumentFragment: moved in as is) or an array (string / number → one `<p>` each as TEXT, Node → as is, null /
   * undefined → skipped, anything else → `<p>` String(x)) — both in `div.td-modal__text.td-modal__text--blocks`.
   * @private
   * @param {'confirm'|'success'|'error'|'info'} kind
   * @param {string|Node|Array<string|number|Node|null|undefined>} message text / developer DOM
   * @param {string} [messageHtml] TRUSTED HTML (developer content only)
   */
  static _messageBlock(kind, message, messageHtml) {
    const wrap = document.createElement('div');
    wrap.className = kind === 'confirm' ? 'td-modal__message' : `td-modal__message td-modal__message--${kind}`;
    if (kind !== 'confirm') {
      const icon = document.createElement('span');
      icon.className = 'td-modal__icon';
      icon.setAttribute('data-td-icon', kind);
      icon.setAttribute('data-td-icon-size', 'l');
      icon.setAttribute('aria-hidden', 'true');
      wrap.appendChild(icon);
      fillIconSlots(wrap);
    }
    const html = typeof messageHtml === 'string';
    // v0.163.0: an empty message on a notice (info / success / error default '') is title + icon only: no empty <p>,
    // and the caller gets text: null so no aria-describedby points at a node that is not there
    if (kind !== 'confirm' && !html && (message == null || message === '')) return { wrap, text: null };
    const blocks = !html && (Array.isArray(message) || message instanceof Node);
    const p = document.createElement(html || blocks ? 'div' : 'p');
    p.className = blocks ? 'td-modal__text td-modal__text--blocks' : 'td-modal__text';
    if (html) p.innerHTML = messageHtml; // trusted hatch (D8)
    else if (blocks) {
      for (const item of Array.isArray(message) ? message : [message]) {
        if (item == null) continue;
        if (item instanceof Node) { p.appendChild(item); continue; }
        const para = document.createElement('p');
        para.textContent = String(item); // TEXT, never HTML
        p.appendChild(para);
      }
    } else p.textContent = message == null ? '' : String(message);
    wrap.appendChild(p);
    return { wrap, text: p };
  }

  /**
   * Confirm dialog — resolves exactly once: confirm → true; cancel / X / closeAll → false.
   * `onConfirm` returning a thenable keeps the dialog open with the confirm button busy; it resolves true and
   * closes when that settles to anything but `false`; `false` or a rejection keeps it open (D6). Sync callbacks
   * behave like `actions` (v0.16.0): returning `false` or throwing (logged with console.error) keeps it open;
   * anything else resolves true and closes.
   * @param {Object} options
   * @param {string} [options.title=TdModal.labels.confirmTitle]
   * @param {string|Node|Array<string|Node>} [options.message=TdModal.labels.confirmMessage] - Text; v0.59.0: a Node
   *   (developer DOM, moved in as is) or an array (each string → its own paragraph, as TEXT; Nodes as is).
   * @param {string} [options.messageHtml] - TRUSTED HTML message (developer content only); wins over `message`.
   * @param {string} [options.confirmText='Xác nhận']
   * @param {string} [options.cancelText='Hủy']
   * @param {'primary'|'danger'|'success'|'warning'} [options.confirmVariant='primary']
   * @param {Function} [options.onConfirm]
   * @param {Function} [options.onCancel]
   * @param {Element|null} [options.themeRoot] - v0.42.0: follow this element's theme scope (see show())
   * @param {string} [options.typeToConfirm] - v0.44.0: the confirm button works only once this phrase is typed in a
   *   field under the message (NFC, trimmed, whitespace runs = one space; case- and accent-sensitive; ≤ 100 code
   *   points). Until then it is `aria-disabled` (still focusable); a click / Enter shows the mismatch error. The field
   *   gets the first focus. PRESENT but invalid (not a string — null / undefined included —, empty / blank after
   *   normalisation, > 100 code points) → FAIL CLOSED: the Promise rejects with a TypeError (fixed message), no dialog
   *   opens, onConfirm never runs (Codex review round 1, SEC-1). The option is read ONCE (review r2 A): a getter / Proxy
   *   cannot pass validation with one value and build the gate with another; one that throws → the same rejection.
   * @param {'cancel'|'confirm'} [options.initialFocus='cancel'] - v0.98.0: which button gets the first focus. Any other
   *   value → 'cancel'. `typeToConfirm` set → its field always gets it. With 'confirm', the key that opened the dialog
   *   cannot activate the button (a held Enter / a Space released after opening is ignored; a fresh press works).
   * @returns {Promise<boolean>}
   */
  static confirm(options = {}) {
    const o = options || {};
    /** @type {string|null} the normalised phrase — the gate is built from this cached value only */
    let phrase = null;
    try {
      if (Object.prototype.hasOwnProperty.call(o, 'typeToConfirm')) {
        const prep = preparePhrase(o.typeToConfirm); // the ONLY read of the option
        if (!prep || prep.truncated) return Promise.reject(new TypeError('TdModal.confirm: typeToConfirm must be a non-empty string of at most 100 characters'));
        phrase = prep.phrase;
      }
    } catch {
      return Promise.reject(new TypeError('TdModal.confirm: typeToConfirm must be a non-empty string of at most 100 characters'));
    }
    return new Promise((resolve) => {
      const {
        title = TdModal.labels.confirmTitle || 'Xác nhận',
        message = TdModal.labels.confirmMessage || 'Bạn có chắc chắn?',
        messageHtml,
        confirmText = TdModal.labels.confirm || 'Xác nhận',
        cancelText = TdModal.labels.cancel || 'Hủy',
        confirmVariant = 'primary',
        onConfirm = () => {},
        onCancel = () => {},
        themeRoot = null,
        initialFocus = 'cancel',
      } = options || {};
      let settled = false;
      let confirming = false; // a close during onConfirm() is the confirmation, not a dismissal
      let modalId = '';
      const variant = ['primary', 'danger', 'success', 'warning'].includes(confirmVariant) ? confirmVariant : 'primary';
      const cancelButton = makeButton(cancelText, 'secondary');
      const confirmButton = makeButton(confirmText, variant);
      const gate = phrase === null ? null : TdModal._typeToConfirm(phrase, confirmButton);
      // v0.98.0: the field (typeToConfirm) always wins; otherwise 'confirm' moves the first focus to the confirm button
      const focusConfirm = !gate && initialFocus === 'confirm';
      const unguard = focusConfirm ? TdModal._guardKeyBleed(confirmButton) : () => {};

      const settle = (value) => {
        if (settled) return false;
        settled = true;
        resolve(value);
        return true;
      };
      const setBusy = (busy) => {
        const inst = TdModalStackManager.stack.find((m) => m.id === modalId);
        if (inst) inst.busy = busy;
        setButtonBusy(confirmButton, busy);
        cancelButton.disabled = busy;
        const x = inst && inst.element.querySelector('.td-modal__close');
        if (x) x.disabled = busy;
        if (gate) gate.setBusy(busy);
      };

      cancelButton.addEventListener('click', () => {
        if (!settle(false)) return;
        try { TdModal.closeById(modalId); } catch { /* ignore */ }
        try { onCancel(); } catch { /* ignore */ }
      });
      confirmButton.addEventListener('click', () => {
        if (settled || confirmButton.getAttribute('aria-busy') === 'true') return;
        if (gate && !gate.check()) return; // v0.44.0: phrase not typed yet → the error, nothing else
        let result;
        confirming = true;
        let threw = false;
        try {
          result = typeof onConfirm === 'function' ? onConfirm() : undefined;
        } catch (err) {
          threw = true;
          console.error(err);
        }
        confirming = false;
        if (settled) return; // onConfirm closed the dialog itself (resolved true via onClose)
        if (threw) return; // like actions: a throwing handler keeps the dialog open
        if (!isThenable(result)) {
          if (result === false) return; // keep open
          if (!settle(true)) return;
          try { TdModal.closeById(modalId); } catch { /* ignore */ }
          return;
        }
        setBusy(true);
        Promise.resolve(result).then((v) => {
          if (settled) return;
          setBusy(false);
          if (v === false) return; // keep open
          settle(true);
          TdModal.closeById(modalId);
        }, (err) => {
          if (settled) return;
          setBusy(false);
          console.warn('TdModal.confirm onConfirm rejected:', err);
        });
      });

      const { wrap, text } = TdModal._messageBlock('confirm', message, messageHtml);
      let body = wrap;
      if (gate) {
        body = document.createDocumentFragment();
        body.append(wrap, gate.field);
      }
      modalId = TdModal._open({
        title,
        body,
        footer: [cancelButton, confirmButton],
        size: 'sm',
        themeRoot,
        // v0.44.0 (QĐ 10): with a phrase the field takes the first focus (the confirm button is locked anyway)
        focusTarget: gate ? gate.input : (focusConfirm ? confirmButton : cancelButton),
        onClose: () => {
          unguard();
          if (confirming) { settle(true); return; }
          if (!settle(false)) return;
          try { onCancel(); } catch { /* ignore */ }
        },
      }, { role: 'alertdialog', message: text });
      if (gate) gate.describe(text.id);
    });
  }

  /**
   * @private v0.98.0: with the first focus on the confirm button, the key that opened
   * the dialog must not activate it. Enter / Space pressed down BEFORE the dialog opened (so its keydown is not seen
   * here) cannot: its auto-repeat keydown on the button is cancelled, and its keyup on the button is cancelled together
   * with the click it may produce. Mouse, touch, assistive-tech clicks and fresh key presses pass.
   * @param {HTMLButtonElement} button
   * @returns {() => void} removes the listeners (called on close)
   */
  static _guardKeyBleed(button) {
    const fresh = new Set();
    let swallow = false;
    let timer = 0;
    const act = (e) => e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
    const down = (e) => {
      if (!act(e)) return;
      if (!e.repeat) { fresh.add(e.key); return; }
      if (e.target === button && !fresh.has(e.key)) e.preventDefault();
    };
    const up = (e) => {
      if (!act(e)) return;
      const seen = fresh.delete(e.key);
      if (e.target !== button || seen) return;
      e.preventDefault();
      swallow = true;
      clearTimeout(timer);
      timer = setTimeout(() => { swallow = false; }, 0);
    };
    const click = (e) => {
      if (!swallow || e.target !== button) return;
      swallow = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    document.addEventListener('keydown', down, true);
    document.addEventListener('keyup', up, true);
    document.addEventListener('click', click, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', down, true);
      document.removeEventListener('keyup', up, true);
      document.removeEventListener('click', click, true);
    };
  }

  /**
   * @private v0.44.0: the type-to-confirm field of `confirm()` and its gate on the
   * confirm button. Every text (label template, phrase, messages) goes in as TEXT nodes — never innerHTML.
   * @param {string} phrase the normalised, validated phrase (confirm() reads and checks the option once)
   * @param {HTMLButtonElement} confirmButton
   * @returns {null | { field: HTMLElement, input: HTMLInputElement, check(): boolean, setBusy(b: boolean): void,
   *   describe(id: string): void }}
   */
  static _typeToConfirm(phrase, confirmButton) {
    const labels = TdModal.labels;
    const id = `td-modal-confirm-${++confirmSeq}`;
    const field = document.createElement('div');
    field.className = 'td-modal__confirm-field td-field';
    const label = document.createElement('label');
    label.className = 'td-field__label';
    label.htmlFor = `${id}-input`;
    const strong = document.createElement('strong');
    strong.className = 'td-modal__phrase';
    strong.textContent = phrase;
    const tpl = String(labels.typeToConfirmLabel || 'Gõ {phrase} để xác nhận');
    const at = tpl.indexOf('{phrase}');
    if (at === -1) label.append(document.createTextNode(`${tpl} `), strong);
    else {
      label.append(document.createTextNode(tpl.slice(0, at)), strong,
        document.createTextNode(tpl.slice(at + '{phrase}'.length).split('{phrase}').join(phrase)));
    }
    const input = document.createElement('input');
    input.type = 'text';
    input.id = `${id}-input`;
    input.className = 'td-field__control';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'none'); // never "off" (kit rule): "none" is the standard keyword
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('enterkeyhint', 'done');
    const error = document.createElement('span');
    error.className = 'td-field-error';
    error.id = `${id}-error`;
    error.hidden = true;
    const status = document.createElement('span');
    status.className = 'td-modal__confirm-status td-sr-only';
    status.setAttribute('role', 'status');
    field.append(label, input, error, status);

    let matched = false;
    let composing = false;
    let describedBy = '';
    const lock = () => {
      if (matched) confirmButton.removeAttribute('aria-disabled');
      else confirmButton.setAttribute('aria-disabled', 'true');
    };
    const syncDescribedBy = () => {
      const ids = [describedBy, error.hidden ? '' : error.id].filter(Boolean).join(' ');
      if (ids) input.setAttribute('aria-describedby', ids);
      else input.removeAttribute('aria-describedby');
    };
    const hideError = () => {
      if (error.hidden) return;
      error.hidden = true;
      error.textContent = '';
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-errormessage');
      syncDescribedBy();
    };
    const evaluate = () => {
      const now = phraseMatches(input.value, phrase);
      if (now === matched) return;
      matched = now;
      lock();
      // QĐ 8: announce the unlock once per transition — never every key
      status.textContent = matched ? String(labels.typeToConfirmMatched || '') : '';
    };
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => {
      composing = false;
      hideError(); // reward early, like the input path (review round 1, ISSUE-1)
      evaluate();
    });
    input.addEventListener('input', (e) => {
      if (composing || /** @type {InputEvent} */ (e).isComposing) return; // QĐ 5: an uncommitted IME word is not typed yet
      hideError(); // reward early
      evaluate();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      if (e.isComposing || e.keyCode === 229 || composing) return; // the IME's own Enter commits the word
      e.preventDefault();
      if (input.readOnly) return;
      confirmButton.click(); // QĐ 9: matched → confirm; else → the error (the click handler checks)
    });
    lock();
    return {
      field,
      input,
      check() {
        if (!composing) evaluate();
        if (matched) return true;
        const tplMsg = String(labels.typeToConfirmMismatch || '');
        error.textContent = tplMsg.split('{phrase}').join(phrase);
        error.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-errormessage', error.id);
        syncDescribedBy();
        // the attempt came from the button: back to the field, which now reads as invalid + the error (described-by)
        if (document.activeElement !== input && !input.readOnly) {
          try { input.focus({ preventScroll: true }); } catch { /* ignore */ }
        }
        return false;
      },
      setBusy(busy) {
        input.readOnly = busy;
        if (!busy) lock(); // setButtonBusy() cleared aria-disabled
      },
      describe(messageId) {
        describedBy = messageId || '';
        syncDescribedBy();
      },
    };
  }

  /**
   * @private success/error/info: OK → true, dismiss → false.
   * @param {'success'|'error'|'info'} kind
   */
  static _notice(kind, options, defaults) {
    return new Promise((resolve) => {
      const {
        title = defaults.title,
        message = defaults.message,
        messageHtml,
        okText = TdModal.labels.ok || 'Đóng',
        themeRoot = null,
      } = options || {};
      let settled = false;
      let modalId = '';
      const okButton = makeButton(okText, defaults.variant);
      okButton.addEventListener('click', () => {
        if (settled) return;
        settled = true;
        resolve(true);
        try { TdModal.closeById(modalId); } catch { /* ignore */ }
      });
      const { wrap, text } = TdModal._messageBlock(kind, message, messageHtml);
      modalId = TdModal._open({
        title,
        body: wrap,
        footer: [okButton],
        size: 'sm',
        themeRoot,
        onClose: () => {
          if (settled) return;
          settled = true;
          resolve(false);
        },
      }, { role: 'alertdialog', message: text });
    });
  }

  /**
   * Success dialog — OK → true, dismiss → false.
   * @param {{ title?: string, message?: string|Node|Array<string|Node>, messageHtml?: string, okText?: string, themeRoot?: Element|null }} [options]
   *   `messageHtml` is TRUSTED HTML (developer content only).
   * @returns {Promise<boolean>}
   */
  static success(options = {}) {
    return TdModal._notice('success', options, { title: TdModal.labels.successTitle || 'Thành công', message: '', variant: 'success' });
  }

  /**
   * Error dialog — OK → true, dismiss → false.
   * @param {{ title?: string, message?: string|Node|Array<string|Node>, messageHtml?: string, okText?: string, themeRoot?: Element|null }} [options]
   *   `messageHtml` is TRUSTED HTML (developer content only).
   * @returns {Promise<boolean>}
   */
  static error(options = {}) {
    return TdModal._notice('error', options, { title: TdModal.labels.errorTitle || 'Lỗi', message: '', variant: 'danger' });
  }

  /**
   * Info dialog — OK → true, dismiss → false.
   * @param {{ title?: string, message?: string|Node|Array<string|Node>, messageHtml?: string, okText?: string, themeRoot?: Element|null }} [options]
   *   `messageHtml` is TRUSTED HTML (developer content only).
   * @returns {Promise<boolean>}
   */
  static info(options = {}) {
    return TdModal._notice('info', options, { title: TdModal.labels.infoTitle || 'Thông tin', message: '', variant: 'primary' });
  }

  // TdModal.loading() removed — use TdLoading.show() / TdLoading.hide() instead

  /**
   * Configure content, size and per-instance custom properties.
   * @private
   */
  static _configureModal(root, options = {}, instance = null) {
    const {
      title = 'Modal',
      body = '',
      footer = null,
      actions = null,
      size = 'md',
      width = null,
      height = null,
      fullViewport = false,
      closable = true,
      showHeader = true,
      showFooter = true,
    } = options;
    const dialog = root.querySelector('.td-modal__dialog');
    const header = root.querySelector('.td-modal__header');
    const titleEl = root.querySelector('.td-modal__title');
    const closeBtn = root.querySelector('.td-modal__close');
    const bodyEl = root.querySelector('.td-modal__body');
    const footerEl = root.querySelector('.td-modal__footer');
    const titleText = title == null ? '' : String(title);

    titleEl.textContent = titleText;
    header.hidden = !showHeader;
    if (showHeader) {
      dialog.setAttribute('aria-labelledby', titleEl.id);
      dialog.removeAttribute('aria-label');
    } else {
      dialog.removeAttribute('aria-labelledby');
      if (titleText) dialog.setAttribute('aria-label', titleText);
    }
    closeBtn.hidden = closable === false;
    closeBtn.addEventListener('click', () => {
      if (instance && instance.busy) return;
      if (instance && instance.handle) TdModal._requestClose(instance, 'button'); // v0.44.0: through the guard
      else TdModal.closeById(root.id);
    });

    if (typeof body === 'string') bodyEl.innerHTML = body; // TRUSTED hatch (documented)
    else if (body && typeof body === 'object' && typeof body.nodeType === 'number') bodyEl.appendChild(body);

    // K-DSU-15: a heading INSIDE the body names the dialog (resolved after the body is in place)
    if (typeof options.labelledBy === 'string' && options.labelledBy) {
      const target = Array.from(bodyEl.querySelectorAll('[id]')).find((n) => n.id === options.labelledBy);
      if (target) {
        dialog.setAttribute('aria-labelledby', target.id);
        dialog.removeAttribute('aria-label');
      } else console.warn(`TdModal: labelledBy "${options.labelledBy}" is not an element of the body — default name kept`);
    }

    footerEl.replaceChildren();
    if (showFooter && Array.isArray(actions) && actions.length) {
      TdModal._renderActions(footerEl, actions, instance, root);
    } else if (showFooter && footer) {
      for (const el of (Array.isArray(footer) ? footer : [footer])) {
        if (el && typeof el.nodeType === 'number') footerEl.appendChild(el);
      }
    }
    footerEl.hidden = footerEl.childNodes.length === 0;

    root.className = `td-modal td-modal--${SIZES.includes(size) ? size : 'md'}${fullViewport ? ' td-modal--viewport' : ''}`;
    const setProp = (name, v) => { if (v) dialog.style.setProperty(name, v); };
    if (!fullViewport) {
      setProp('--td-modal-w', cssValue('width', width, 'width'));
      setProp('--td-modal-h', cssValue('height', height, 'height'));
    }
    if (options.bodyPadding !== undefined) {
      setProp('--td-modal-body-pad', cssValue('padding', options.bodyPadding, 'bodyPadding'));
    }
    if (options.bodyOverflow !== undefined) {
      const o = String(options.bodyOverflow);
      if (OVERFLOWS.includes(o)) {
        dialog.style.setProperty('--td-modal-body-overflow', o);
        // v0.126.0: a body that does not scroll keeps no scrollbar gutter (no empty strip)
        if (o !== 'auto' && o !== 'scroll') dialog.style.setProperty('--td-modal-body-gutter', 'auto');
      }
      else console.warn(`TdModal: ignored invalid bodyOverflow "${o}"`);
    }
  }

  /**
   * Footer actions (D6).
   * @private
   */
  static _renderActions(footerEl, actions, instance, root) {
    const buttons = [];
    // v0.95.0 (K7): entries by ORIGINAL index (sparse) for TdModal.setActionDisabled(); entry.disabled = base state
    const byIndex = [];
    if (instance) instance.actionEntries = byIndex;
    const byId = new Map(); // K-DSU-15: actions[].id → entry
    if (instance) instance.actionIds = byId;
    // v0.44.0 (QĐ 14): a closing action goes through the guard too (it is the user asking to close)
    const closeWith = (value) => (instance ? TdModal._requestClose(instance, 'action', value) : TdModal.closeById(root.id));
    const setBusy = (busyBtn, busy) => {
      if (instance) instance.busy = busy;
      if (busy) {
        // external busy can start while another action / the X holds focus: hand focus to the dialog before it is
        // natively disabled (else focus drops to <body>, outside the trap)
        const ae = document.activeElement;
        const x0 = root.querySelector('.td-modal__close');
        if (ae && (ae === x0 || buttons.some((b) => b.btn === ae && b.btn !== busyBtn))) {
          const dlg = root.querySelector('.td-modal__dialog');
          if (dlg) dlg.focus({ preventScroll: true });
        }
      }
      for (const b of buttons) {
        if (b.btn === busyBtn) {
          setButtonBusy(b.btn, busy);
          if (!busy) {
            // v0.95.0 (K7): the busy button takes its (possibly changed) base state; it held focus all cycle, so a
            // newly disabled one hands focus to the dialog first (else focus would drop to <body>, outside the trap)
            if (b.disabled && document.activeElement === b.btn) {
              const dlg = root.querySelector('.td-modal__dialog');
              if (dlg) dlg.focus({ preventScroll: true });
            }
            b.btn.disabled = b.disabled;
          }
        } else b.btn.disabled = busy || b.disabled;
      }
      const x = root.querySelector('.td-modal__close');
      if (x) x.disabled = busy;
    };
    // K-OVR-2: shortLabel entries, swapped by one breakpoint listener per modal (see _bindShortLabels)
    const shorts = [];
    actions.forEach((a, index) => {
      if (!a || typeof a !== 'object') return;
      const btn = makeButton(a.label, typeof a.variant === 'string' ? a.variant : 'secondary');
      const entry = { btn, disabled: !!a.disabled, short: null, externalBusy: false, ownBusy: false,
        // two independent owners of the busy state: the onClick thenable ('ownBusy') and TdModal.setActionState ('externalBusy');
        // the button is busy while either holds it, and each releases only its own hold
        setOwnerBusy: (owner, on) => { entry[owner] = on; setBusy(btn, entry.ownBusy || entry.externalBusy); } };
      if (typeof a.id === 'string' && a.id) {
        if (byId.has(a.id)) console.warn(`TdModal: duplicate action id "${a.id}" ignored (the first one wins)`);
        else byId.set(a.id, entry);
      }
      if (a.grow === true) btn.setAttribute('data-td-grow', '');
      if (typeof a.shortLabel === 'string' && a.shortLabel.trim() && a.label != null && a.shortLabel !== String(a.label)) {
        entry.short = { btn, label: String(a.label), short: a.shortLabel };
        shorts.push(entry.short);
      }
      btn.disabled = entry.disabled;
      buttons.push(entry);
      byIndex[index] = entry;
      btn.addEventListener('click', () => {
        if ((instance && (instance.busy || instance.closed || instance.guarding))
          || btn.getAttribute('aria-busy') === 'true') return;
        const shouldClose = a.close !== false;
        let result;
        try {
          result = typeof a.onClick === 'function' ? a.onClick({ id: root.id, value: a.value, button: btn }) : undefined;
        } catch (err) {
          console.error(err);
          return; // a throwing handler keeps the dialog open
        }
        if (!isThenable(result)) {
          if (result !== false && shouldClose) closeWith(a.value);
          return;
        }
        entry.setOwnerBusy('ownBusy', true);
        Promise.resolve(result).then((v) => {
          if (instance && instance.closed) return;
          entry.setOwnerBusy('ownBusy', false);
          if (v !== false && shouldClose) closeWith(a.value);
        }, (err) => {
          if (instance && instance.closed) return;
          entry.setOwnerBusy('ownBusy', false);
          console.warn('TdModal action rejected:', err);
        });
      });
      footerEl.appendChild(btn);
    });
    if (shorts.length && instance) TdModal._bindShortLabels(instance, shorts);
  }

  /**
   * K-OVR-2: under the kit md breakpoint (720 px) the `shortLabel` actions show their short text (nowrap via
   * `[data-td-short]`), the full label is the accessible name + a td-tooltip. One MediaQueryList per modal, released when
   * the modal closes. The tooltip module loads lazily, the first time a short label is shown.
   * @private
   */
  static _bindShortLabels(instance, shorts) {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(mqBelow('md'));
    const apply = (narrow) => {
      for (const s of shorts) {
        const text = s.btn.querySelector('.td-btn__label');
        if (text) text.textContent = narrow ? s.short : s.label;
        if (narrow) {
          s.btn.setAttribute('aria-label', s.label);
          s.btn.setAttribute('data-tooltip', s.label);
          s.btn.setAttribute('data-td-short', '');
        } else {
          s.btn.removeAttribute('aria-label');
          s.btn.removeAttribute('data-tooltip');
          s.btn.removeAttribute('data-td-short');
        }
      }
      if (narrow) import('./td-tooltip.js').catch(() => {}); // self-initialising singleton; a failed load = no tooltip
    };
    const onChange = (e) => apply(e.matches);
    apply(mql.matches);
    if (typeof mql.addEventListener === 'function') mql.addEventListener('change', onChange);
    else if (typeof mql.addListener === 'function') mql.addListener(onChange);
    instance.disposeShortLabels = () => {
      if (typeof mql.removeEventListener === 'function') mql.removeEventListener('change', onChange);
      else if (typeof mql.removeListener === 'function') mql.removeListener(onChange);
      instance.disposeShortLabels = null;
    };
  }

  /**
   * Release the keyboard/inert registration of a modal (idempotent).
   * @private
   * @param {string} modalId
   */
  static _removeFocusTrap(modalId) {
    const entry = TdModal._focusTrapHandlers.get(modalId);
    if (entry) {
      TdModal._focusTrapHandlers.delete(modalId);
      if (entry.layer) entry.layer.release();
    }
  }
}
