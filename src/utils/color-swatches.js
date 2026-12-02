/**
 * The colour swatch grid shared by td-color-picker's popup and td-color-panel (v0.136.0, plan v0.136.0-color-panel).
 * Internal module (no package subpath). DOM API only: labels through setAttribute / `title`, colours through CSSOM
 * custom properties (a validated `#rrggbb` only — src/utils/color-picker-model.js HEX_RE). CSS: color-picker.css
 * (`.td-color-panel__presets` / `.td-color-panel__preset`) + check.css (the tick).
 */
import { createCheckMark } from './check-mark.js';
import { pickPole } from '../theme/color.js';
import { HEX_RE, fill } from './color-picker-model.js';

/** @param {HTMLElement} el @param {string} name @param {string} hex */
function setHexVar(el, name, hex) {
  if (el && el.style && typeof hex === 'string' && HEX_RE.test(hex)) el.style.setProperty(name, hex);
}

/**
 * The grid: `<div class="td-color-panel__presets" role="group" aria-label>` of
 * `<button type="button" class="td-color-panel__preset" tabindex="-1" aria-pressed="false" data-value="#rrggbb">` + tick.
 * Name of a swatch: its label (also its `title`), else `presetTpl` filled with `{ name: nameOf(hex), hex }`.
 * @param {Array<{ hex: string, label: string }>} items parsePresets() items (validated hex)
 * @param {{ groupLabel: string, presetTpl: string, nameOf: (hex: string) => string }} o
 * @returns {HTMLDivElement}
 */
export function buildSwatchGrid(items, { groupLabel, presetTpl, nameOf }) {
  const grid = document.createElement('div');
  grid.className = 'td-color-panel__presets';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', groupLabel);
  for (const p of items) {
    const b = document.createElement('button');
    b.className = 'td-color-panel__preset';
    b.setAttribute('type', 'button');
    b.setAttribute('tabindex', '-1');
    b.setAttribute('aria-pressed', 'false');
    b.dataset.value = p.hex; // validated #rrggbb
    b.setAttribute('aria-label', p.label || fill(presetTpl, { name: nameOf(p.hex), hex: p.hex }).trim());
    if (p.label) b.title = p.label;
    setHexVar(b, '--_td-cp-color', p.hex);
    setHexVar(b, '--_td-cp-mark', pickPole(p.hex));
    b.appendChild(createCheckMark('sm'));
    grid.appendChild(b);
  }
  return grid;
}

/**
 * `aria-pressed` on the swatch of `hex` (`''` → none) + the roving Tab stop: the selected swatch, else the current
 * Tab stop, else the first.
 * @param {Element|null} grid
 * @param {string} hex
 */
export function paintSwatchGrid(grid, hex) {
  if (!grid) return;
  const presets = /** @type {HTMLElement[]} */ ([...grid.querySelectorAll('.td-color-panel__preset')]);
  let roving = null;
  for (const b of presets) {
    const on = !!hex && b.getAttribute('data-value') === hex;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) roving = b;
  }
  const keep = roving || presets.find((b) => b.tabIndex === 0) || presets[0];
  for (const b of presets) b.tabIndex = b === keep ? 0 : -1;
}

/**
 * Index an arrow / Home / End moves to in a grid of `len` items laid out in `cols` columns (physical arrows):
 * ←/→ ±1 clamped at the ends, ↑/↓ ±cols (stays when there is no swatch there), Home / End. Other keys → -1.
 * @param {number} i @param {number} len @param {number} cols @param {string} key
 * @returns {number}
 */
export function gridTarget(i, len, cols, key) {
  if (!(len > 0) || i < 0 || i >= len) return -1;
  const c = cols > 0 ? cols : len;
  switch (key) {
    case 'ArrowRight': return Math.min(len - 1, i + 1);
    case 'ArrowLeft': return Math.max(0, i - 1);
    case 'ArrowDown': return i + c < len ? i + c : i;
    case 'ArrowUp': return i - c >= 0 ? i - c : i;
    case 'Home': return 0;
    case 'End': return len - 1;
    default: return -1;
  }
}

/**
 * Roving-tabindex key handler of the grid (columns measured from the layout: the swatches of the first row share its
 * `offsetTop`). Moves the Tab stop + focus and prevents the default; returns the swatch focused, or null when the key
 * is not a grid key / the focus is not on a swatch.
 * @param {KeyboardEvent} e
 * @param {Element} grid
 * @returns {HTMLElement|null}
 */
export function moveInSwatchGrid(e, grid) {
  const items = /** @type {HTMLElement[]} */ ([...grid.querySelectorAll('.td-color-panel__preset')]);
  const i = items.indexOf(/** @type {HTMLElement} */ (grid.ownerDocument.activeElement));
  if (i < 0) return null;
  const top = items[0].offsetTop;
  let cols = items.findIndex((b) => b.offsetTop !== top);
  if (cols < 0) cols = items.length;
  const j = gridTarget(i, items.length, cols, e.key);
  if (j < 0) return null;
  e.preventDefault();
  for (const b of items) b.tabIndex = -1;
  items[j].tabIndex = 0;
  items[j].focus({ preventScroll: true });
  return items[j];
}
