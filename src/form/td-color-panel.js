import { TdBaseElement } from '../base/td-base-element.js';
import {
  parseColorInput, parsePresets, presetCandidates, DEFAULT_PRESETS, HEX_RE, colorName,
} from '../utils/color-picker-model.js';
import { buildSwatchGrid, paintSwatchGrid, moveInSwatchGrid } from '../utils/color-swatches.js';

const FALSY = new Set(['false', '0', 'off']);

/**
 * `<td-color-panel>` (v0.136.0, plan docs/internal/plans/v0.136.0-color-panel.md) — a panel-only colour palette for a
 * popover the SITE owns (dcms2 rich-text toolbar / selection bubble): the swatch grid of td-color-picker (same parse,
 * bounds, defaults, look) + "Xoá màu", with no field, trigger, popup, portal or positioning. Token-native: needs td.css
 * (color-picker.css). No surface of its own — the host popover is the surface.
 *
 * - `presets`: attribute = codes separated by spaces / commas; property = array of `string | { value, label?, id? }`
 *   (wins; a string sets the attribute; null → attribute / defaults). `id` = a site token id kept AS GIVEN (own string
 *   property only, never rendered); string presets → `id: null`. Not set → the 16 defaults; `''` / `[]` → no grid.
 * - `value`: the selected colour (normalised `#rrggbb`; invalid → `''`) — marks its swatch `aria-pressed="true"` +
 *   tick. Silent, no re-render.
 * - `label`: the group's accessible name (default `TdColorPanel.labels.presets`). `allow-clear="false"` hides "Xoá màu".
 * - `pick` (bubbling CustomEvent) on EVERY activation, also of the selected colour: `{ value, id, label }` (`value`
 *   `#rrggbb`; "Xoá màu" → `{ value: '', id: null, label: '' }`). `value` is updated before the event.
 * - Keyboard: the grid is ONE Tab stop (roving tabindex), ←/→/↑/↓ by the measured column count, Home / End, Enter /
 *   Space (native buttons). **Escape is not handled** — it bubbles to the site's popover.
 * - `focus()` → the grid's Tab stop, else "Xoá màu"; nothing to pick → no-op.
 *
 * DOM:
 *   <td-color-panel>
 *     <div class="td-color-panel__presets" role="group" aria-label>
 *       <button type="button" class="td-color-panel__preset" aria-pressed tabindex aria-label [title] data-value>…tick</button>…
 *     </div>
 *     <button type="button" class="td-btn td-btn--ghost td-btn--sm td-color-panel__clear"><span class="td-btn__label">Xoá màu</span></button>
 *   </td-color-panel>
 *
 * @element td-color-panel
 * @attr {string} presets - codes separated by spaces / commas
 * @attr {string} value - the selected colour
 * @attr {string} label - accessible name of the swatch group
 * @attr {string} allow-clear - "false" → no "Xoá màu" button
 * @fires pick - detail: { value, id, label }
 */
export class TdColorPanel extends TdBaseElement {
  /** Texts (Vietnamese); override per site. `preset` template: `{name}`, `{hex}`. */
  static labels = {
    presets: 'Màu có sẵn',
    preset: '{name} {hex}',
    clear: 'Xoá màu',
  };

  /** The 16 default presets (= TdColorPicker.defaultPresets). */
  static defaultPresets = DEFAULT_PRESETS;

  /**
   * Approximate Vietnamese name of `#rrggbb` for a swatch without a label (same as TdColorPicker.colorName).
   * @type {(hex: string) => string}
   */
  static colorName = colorName;

  static get observedAttributes() { return ['presets', 'value', 'label', 'allow-clear']; }

  constructor() {
    super();
    /** @private presets property (wins over the attribute); null = use the attribute */
    this._presetsProp = null;
    this._presetsCapped = false;
    this._warned = false;
    /** @private resolved items of the current grid (hex → item) */
    this._byHex = new Map();
  }

  // --- public API ---

  /** @returns {string} the selected colour, `#rrggbb` or `''` */
  get value() {
    const r = parseColorInput(this.getAttribute('value') ?? '');
    return r.ok ? r.hex : '';
  }

  /** Set the selected colour (silent). `''` / null → none. */
  set value(v) {
    if (v == null || v === '') this.removeAttribute('value');
    else this.setAttribute('value', String(v));
  }

  /** @returns {boolean} false when `allow-clear="false"` */
  get allowClear() { return !FALSY.has(String(this.getAttribute('allow-clear') ?? '').trim().toLowerCase()); }

  set allowClear(v) {
    if (v === false || FALSY.has(String(v).trim().toLowerCase())) this.setAttribute('allow-clear', 'false');
    else this.removeAttribute('allow-clear');
  }

  /** @returns {Array<{ value: string, label: string, id: string|null }>} the presets in use (resolved) */
  get presets() { return this._items().map((p) => ({ value: p.hex, label: p.label, id: p.id })); }

  /** An array of `string | { value, label?, id? }` (wins over the attribute); a string sets the attribute; null → attribute. */
  set presets(v) {
    if (typeof v === 'string') {
      this._presetsProp = null;
      this.setAttribute('presets', v);
      return;
    }
    this._presetsProp = presetCandidates(v); // SEC-01 (as td-color-picker): ≤ 192 entries copied
    this._presetsCapped = Array.isArray(v) && (v.length >>> 0) > (this._presetsProp?.length ?? 0);
    this._warned = false;
    if (this._initialized) this._doRender();
  }

  /** Focus the grid's Tab stop, else "Xoá màu"; nothing to pick → no-op (the site's popover keeps the focus). */
  focus(options) {
    const t = this.querySelector('.td-color-panel__preset[tabindex="0"]') || this.querySelector('.td-color-panel__clear');
    if (t) /** @type {HTMLElement} */ (t).focus(options);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal || !this._initialized) return;
    if (name === 'value') { this._paint(); return; }
    if (name === 'presets') this._warned = false;
    this._doRender();
  }

  // --- render ---

  /** @private resolved presets (property > attribute > defaults), one warning per source when entries are dropped */
  _items() {
    const src = this._presetsProp ?? (this.hasAttribute('presets') ? this.getAttribute('presets') : null);
    const { items, dropped, capped } = parsePresets(src);
    if ((dropped || capped || (this._presetsProp && this._presetsCapped)) && !this._warned) {
      this._warned = true;
      console.warn('td-color-panel: some presets were ignored (not a colour, translucent, over 48, or over the input limit).');
    }
    return items;
  }

  /** Re-render keeping the focus inside (the same colour's swatch, the clear button, else the new Tab stop). */
  _doRender() {
    if (this._suppressRender) return;
    const active = this.ownerDocument.activeElement;
    const inside = !!active && active !== this && this.contains(active);
    const focusHex = inside ? active.getAttribute('data-value') : null;
    const onClear = inside && active.classList.contains('td-color-panel__clear');
    super._doRender();
    if (!inside) return;
    const swatch = focusHex && HEX_RE.test(focusHex) ? this.querySelector(`.td-color-panel__preset[data-value="${focusHex}"]`) : null;
    if (swatch) {
      paintSwatchGrid(this._grid(), this.value);
      for (const b of this.querySelectorAll('.td-color-panel__preset')) /** @type {HTMLElement} */ (b).tabIndex = b === swatch ? 0 : -1;
      /** @type {HTMLElement} */ (swatch).focus({ preventScroll: true });
    } else if (onClear && this.querySelector('.td-color-panel__clear')) {
      /** @type {HTMLElement} */ (this.querySelector('.td-color-panel__clear')).focus({ preventScroll: true });
    } else {
      this.focus({ preventScroll: true });
    }
  }

  render() { return ''; }

  /** @private */
  _grid() { return this.querySelector(':scope > .td-color-panel__presets'); }

  afterRender() {
    const L = TdColorPanel.labels;
    const items = this._items();
    this._byHex = new Map(items.map((p) => [p.hex, p]));
    if (items.length) {
      const grid = buildSwatchGrid(items, {
        groupLabel: (this.getAttribute('label') || '').trim() || L.presets,
        presetTpl: L.preset,
        nameOf: (hex) => this._name(hex),
      });
      this.appendChild(grid);
      this.listen(grid, 'click', (e) => {
        const b = /** @type {Element} */ (e.target).closest?.('.td-color-panel__preset');
        if (!b || !grid.contains(b)) return;
        const hex = b.getAttribute('data-value') || '';
        if (!HEX_RE.test(hex)) return;
        this._pick(hex);
      });
      this.listen(grid, 'keydown', (e) => moveInSwatchGrid(/** @type {KeyboardEvent} */ (e), grid));
    }
    if (this.allowClear) {
      const clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'td-btn td-btn--ghost td-btn--sm td-color-panel__clear';
      const lbl = document.createElement('span');
      lbl.className = 'td-btn__label';
      lbl.textContent = L.clear;
      clear.appendChild(lbl);
      this.appendChild(clear);
      this.listen(clear, 'click', () => this._pick(''));
    }
    this._paint();
  }

  /** @private value → aria-pressed + the Tab stop */
  _paint() {
    paintSwatchGrid(this._grid(), this.value);
  }

  /** @private a user pick: value first (silent), then `pick` */
  _pick(hex) {
    const item = hex ? this._byHex.get(hex) : null;
    this.value = hex;
    this.emit('pick', { value: hex, id: item ? item.id : null, label: item ? item.label : '' });
  }

  /** @private colour name through the (overridable) static hook */
  _name(hex) {
    try { return String(TdColorPanel.colorName(hex) ?? ''); } catch { return ''; }
  }
}

if (!customElements.get('td-color-panel')) customElements.define('td-color-panel', TdColorPanel);
