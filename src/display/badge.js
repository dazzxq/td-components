/**
 * tdBadge(text, opts) — the JS twin of PHP td_badge() (v0.164.0, garagesale). Returns a DOM element (`span.td-badge…`),
 * styled by td.css `.td-badge` (src/styles/components/badge.css); no custom element, no innerHTML — the text goes in
 * through textContent. Same validation as PHP:
 *   - variant 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' (unknown → 'neutral')
 *   - outline / stamp / glass: truthy → the modifier class (same order as PHP: outline, stamp, glass)
 *   - class: string or array of tokens; only `[A-Za-z_][A-Za-z0-9_-]*` tokens are kept, duplicates dropped
 *   - id: a non-empty string / number → the id attribute
 *   - icon: registry icon name (core, alias or a registerIcons() "site-*") → decorative `span.td-badge__icon` (size s)
 *     + `span.td-badge__label`; an unknown name → no icon, plain text (markup as without `icon`; no warning)
 * Not mirrored: PHP's `attrs` pass-through (set attributes on the returned element instead).
 */
import { hasIcon, tdIcon } from '../icons/icon-runtime.js';

const VARIANTS = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'];
const CLASS_TOKEN = /^[A-Za-z_][A-Za-z0-9_-]*$/;

/** Mirrors PHP Td::classTokens(): valid tokens only, unique, in order. */
function classTokens(value) {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? value.trim().split(/\s+/) : [];
  return [...new Set(list.filter((c) => typeof c === 'string' && CLASS_TOKEN.test(c)))];
}

/**
 * @param {string} text label (TEXT, never HTML)
 * @param {{ variant?: string, outline?: boolean, stamp?: boolean, glass?: boolean, icon?: string,
 *   id?: string|number, class?: string|string[] }} [opts]
 * @returns {HTMLSpanElement}
 */
export function tdBadge(text, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const variant = VARIANTS.includes(o.variant) ? o.variant : 'neutral';
  const cls = ['td-badge', `td-badge--${variant}`];
  if (o.outline) cls.push('td-badge--outline');
  if (o.stamp) cls.push('td-badge--stamp');
  if (o.glass) cls.push('td-badge--glass');
  const span = document.createElement('span');
  span.setAttribute('class', [...cls, ...classTokens(o.class)].join(' '));
  if ((typeof o.id === 'string' || typeof o.id === 'number') && String(o.id) !== '') span.setAttribute('id', String(o.id));
  const label = String(text ?? '');
  const svg = typeof o.icon === 'string' && o.icon !== '' && hasIcon(o.icon) ? tdIcon(o.icon, { size: 's' }) : null;
  if (svg) {
    const icon = document.createElement('span');
    icon.setAttribute('class', 'td-badge__icon');
    icon.setAttribute('aria-hidden', 'true');
    icon.appendChild(svg);
    const lab = document.createElement('span');
    lab.setAttribute('class', 'td-badge__label');
    lab.textContent = label;
    span.append(icon, lab);
  } else {
    span.textContent = label;
  }
  return span;
}
