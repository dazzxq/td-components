/**
 * tdButton(label, opts) — the JS twin of native PHP td_button() (v0.164.0, garagesale). Returns a DOM
 * `<button class="td-btn td-btn--{variant} td-btn--{size}">` with the same classes and children td_button() prints
 * (`span.td-btn__icon` + `span.td-btn__label` + the hidden shared spinner), styled by td.css `.td-btn`
 * (src/styles/components/button.css); no custom element, no registration, no innerHTML.
 *
 *   import { tdButton } from '@dazzxq/td-components/button-markup';
 *   toolbar.appendChild(tdButton('Lưu', { variant: 'primary', icon: 'check', type: 'submit' }));
 *
 * Options (the overlap with td_button; same validation): variant primary|secondary|success|danger|info|warning|ghost|plain
 * (default secondary, like PHP), size sm|md|lg (xs → sm, unknown → md), icon (registry name; unknown → no icon, as
 * PHP), iconPosition left|right, type button|submit|reset (default button), disabled, id, class (string or array of
 * class tokens; invalid tokens dropped), ariaLabel. Not here on purpose: href (links: `<td-button href>` / td_link),
 * tooltip, loading, name / value (use `<td-button>` or `setButtonBusy` from `./button-busy` on the returned button).
 * Icon geometry: the icon runtime (a core icon not installed yet is completed when the registry lands).
 * Known difference from PHP: an empty `id` prints nothing (td_button prints `id=""`).
 */
import { resolveIconName, tdIcon } from '../icons/icon-runtime.js';
import { ensureSpinner } from './button-busy.js';

const VARIANTS = ['primary', 'secondary', 'success', 'danger', 'info', 'warning', 'ghost', 'plain'];
const SIZES = ['sm', 'md', 'lg'];
const TYPES = ['button', 'submit', 'reset'];
const CLASS_RE = /^[A-Za-z_][A-Za-z0-9_-]*$/;

/** @internal Valid class tokens of a string / array (Td::classTokens). */
function classTokens(c) {
  const list = Array.isArray(c) ? c : (typeof c === 'string' ? c.trim().split(/\s+/) : []);
  return list.filter((t) => typeof t === 'string' && CLASS_RE.test(t));
}

/** @internal A non-empty string / number as a string, else null (td_button's scalar checks). */
function text(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const s = String(v);
  return s !== '' ? s : null;
}

/**
 * @param {string} label visible text ('' = icon-only: give `ariaLabel`)
 * @param {{ variant?: string, size?: string, icon?: string, iconPosition?: 'left'|'right', type?: string,
 *   disabled?: boolean, id?: string, class?: string|string[], ariaLabel?: string }} [opts]
 * @returns {HTMLButtonElement}
 */
export function tdButton(label, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const variant = VARIANTS.includes(o.variant) ? o.variant : 'secondary';
  const size = o.size === 'xs' ? 'sm' : (SIZES.includes(o.size) ? o.size : 'md');
  const btn = document.createElement('button');
  btn.setAttribute('class', ['td-btn', `td-btn--${variant}`, `td-btn--${size}`, ...classTokens(o.class)].join(' '));
  btn.setAttribute('type', TYPES.includes(o.type) ? o.type : 'button');
  const id = text(o.id);
  if (id !== null) btn.setAttribute('id', id);
  if (o.disabled) btn.setAttribute('disabled', '');
  const aria = text(o.ariaLabel);
  if (aria !== null) btn.setAttribute('aria-label', aria);

  let icon = null;
  if (typeof o.icon === 'string' && o.icon !== '' && resolveIconName(o.icon) !== null) {
    const svg = tdIcon(o.icon, { size: 's' });
    if (svg) {
      icon = document.createElement('span');
      icon.setAttribute('class', 'td-btn__icon');
      icon.setAttribute('aria-hidden', 'true');
      icon.appendChild(svg);
    }
  }
  const str = label == null ? '' : String(label);
  let span = null;
  if (str !== '') {
    span = document.createElement('span');
    span.setAttribute('class', 'td-btn__label');
    span.textContent = str;
  }
  const parts = o.iconPosition === 'right' ? [span, icon] : [icon, span];
  for (const p of parts) if (p) btn.appendChild(p);
  ensureSpinner(btn); // the hidden shared spinner (setButtonBusy shows it)
  return /** @type {HTMLButtonElement} */ (btn);
}
