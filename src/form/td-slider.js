import { TdFormElement } from '../base/td-form-element.js';
import { defineCallbackProps, fireCallback } from '../utils/safe-call.js';

/** Max number of step marks rendered (D12): more would flood the DOM and overlap. */
const MAX_MARKS = 50;

/** @returns {number} decimals of a numeric string/number ("0.25" → 2, "1e-3" → 3) */
function decimalsOf(n) {
  const s = String(n);
  const exp = /e-(\d+)$/i.exec(s);
  if (exp) return Number(exp[1]) + ((s.split('e')[0].split('.')[1] || '').length);
  return (s.split('.')[1] || '').length;
}

/**
 * Slider (token-native, 0.8.0 — plan docs/internal/plans/v0.8.0-batch2.md D11/D12/D14/D16). Needs td.css.
 *
 * Structure: a native `<input type="range">` (opacity 0) covers the whole ≥ 24 px `.td-slider__control`, so
 * keyboard, pointer, disabled and form semantics are native; its thumb width equals `--td-slider-thumb` so the
 * pointer ↔ value mapping matches the decorative `.td-slider__track/__fill/__thumb` siblings. The value is
 * drawn from the host custom property `--td-slider-pct` (0…1), updated in place (focus kept).
 *
 * - Exactly ONE `input` and ONE `change` CustomEvent `{ value }` per native event (native ones stopped at the host).
 * - `[data-dragging]` on `.td-slider` while a pointer is down (a styling hook; v0.20.0: the knob keeps its solid look).
 * - Name: `label` (→ `aria-labelledby`) → host `aria-label` → external `<label for="host-id">`.
 *   `aria-valuetext` = the value formatted to the step's decimals.
 * - Error contract (setError / clearError / `error-text`), note appended inside `.td-slider`.
 * - Form-associated (ElementInternals): submits the numeric value, reset, range/step validity, `<fieldset disabled>`.
 *   No `required` (a range always has a value — native `<input type=range>` has no valueMissing either).
 *
 * @element td-slider
 * @attr {number} min - Minimum value (default 0)
 * @attr {number} max - Maximum value (default 100)
 * @attr {number} value - Current value (default: `min`, like the thumb shows)
 * @attr {number} step - Step increment (default 1)
 * @attr {string} name - Form field name (submitted via the host)
 * @attr {string} size - Size preset: sm, md, lg (default md) — width token --td-slider-w (200/300/400 px, max 100%)
 * @attr {string} color - Thumb ring / fill colour, any safe CSS colour (default: --td-slider-color = accent)
 * @attr {string} track-color - Inactive track colour (default: --td-slider-track)
 * @attr {string} label - Optional visible label (names the slider)
 * @attr {boolean} show-label - Show the current value
 * @attr {string} label-position - Value position: top, bottom (default top)
 * @attr {boolean} show-step-labels - Show min/max under the track (ignored with show-step-marks)
 * @attr {boolean} show-step-marks - One mark + label per step (only when ≤ 50 steps)
 * @attr {string} error-text - Error message (error contract)
 * @attr {boolean} disabled - Disable the slider (also via ancestor <fieldset disabled>)
 * @property {Function|null} onInput - v0.122.0: called with the value (number) right BEFORE `input` (a document
 *   capture listener cannot stop it); a throw is logged, the event still fires. Default null.
 * @property {Function|null} onChange - v0.122.0: same, right BEFORE `change`.
 * @attr {boolean} range - v0.137.0: two thumbs (start / end) — plan docs/internal/plans/v0.137.0-slider-range.md
 * @attr {number} start - Range mode: start value (default `min`)
 * @attr {number} end - Range mode: end value (default `max`)
 * @attr {string} start-name - Range mode: form field name of the start (default `{name}[start]`)
 * @attr {string} end-name - Range mode: form field name of the end (default `{name}[end]`)
 * @property {Function|null} format - v0.137.0: `(value: number) => string` for every value text (aria-valuetext,
 *   show-label, step labels, marks). A throw / non-string / '' → the default text + one console.error per hook.
 * @fires input - While the value changes (drag / key), detail: { value: number } (range: { start, end, thumb })
 * @fires change - When the value is committed (release / key), detail: { value: number } (range: { start, end, thumb })
 */
export class TdSlider extends TdFormElement {
  /**
   * Validation texts (Vietnamese); override per site: `TdSlider.messages.rangeUnderflow = 'Minimum is {min}.'`.
   * Placeholders: `{min}` `{max}` `{step}`.
   */
  static messages = {
    rangeUnderflow: 'Giá trị tối thiểu là {min}.',
    rangeOverflow: 'Giá trị tối đa là {max}.',
    stepMismatch: 'Giá trị phải là bội số của {step}.',
    /** v0.137.0 range mode: `start` > `end` (attributes / restore only; the UI never inverts) */
    rangeOrder: 'Giá trị đầu không được lớn hơn giá trị cuối.',
  };

  /** v0.137.0 range mode: the word added to each thumb's accessible name; override per site. */
  static labels = {
    start: 'Từ',
    end: 'Đến',
  };

  static get observedAttributes() {
    // `required` is meaningless for a range (always has a value) → not observed, no `required` property.
    return [...super.observedAttributes.filter((a) => a !== 'required'), 'min', 'max', 'value', 'step', 'size', 'color', 'track-color', 'label',
      'show-label', 'label-position', 'show-step-labels', 'show-step-marks', 'aria-label', 'error-text',
      'range', 'start', 'end', 'start-name', 'end-name'];
  }

  static get booleanAttributes() {
    return [...super.booleanAttributes.filter((a) => a !== 'required'), 'show-label', 'show-step-labels', 'show-step-marks', 'range'];
  }

  static get errorContract() { return true; }

  constructor() {
    super();
    /** @type {boolean} true while a pointer is down on the control */
    this.isDragging = false;
    this._input = null;
    this._root = null;
    this._valueOut = null;
    /** @private range mode: the end input, the control, last shown pair, a moved-but-uncommitted flag, track drag */
    this._inputEnd = null;
    this._control = null;
    this._vals = null;
    this._pending = false;
    this._dragThumb = null;
    this._nativeThumb = null;
    this._endDrag = this._endDrag.bind(this);
  }

  // --- Helpers ---

  _num(attr, fallback) {
    const n = parseFloat(this.getAttribute(attr));
    return Number.isFinite(n) ? n : fallback;
  }

  _getMin() { return this._num('min', 0); }
  _getMax() { return this._num('max', 100); }
  /** @returns {number} the `value` attribute; none (or not a number) → `min` (the thumb's position) */
  _getValue() { return this._num('value', this._getMin()); }
  _getStep() { const s = this._num('step', 1); return s > 0 ? s : 1; }
  _getSize() { const s = this.getAttribute('size'); return s === 'sm' || s === 'lg' ? s : 'md'; }
  /** @returns {string} the sanitized `color` ('' = token default) */
  _getColor() { return this.safeColor(this.getAttribute('color'), ''); }
  /** @returns {string} the sanitized `track-color` ('' = token default) */
  _getTrackColor() { return this.safeColor(this.getAttribute('track-color'), ''); }
  _getLabel() { return this.getAttribute('label') || ''; }
  _getLabelPosition() { return this.getAttribute('label-position') === 'bottom' ? 'bottom' : 'top'; }

  _isRange() { return this.hasAttribute('range'); }
  _getStart() { return this._num('start', this._getMin()); }
  _getEnd() { return this._num('end', this._getMax()); }

  /** @returns {number} decimals used to format values (step and min decide the grid) */
  _decimals() {
    return Math.min(20, Math.max(decimalsOf(this.getAttribute('step') ?? 1), decimalsOf(this._getMin())));
  }

  /** Format a value to the step's decimals (no `0.30000000000000004`). */
  _format(v) {
    return String(Number(Number(v).toFixed(this._decimals())));
  }

  /** Value text: the site `format` hook, else the step-decimals text (a bad answer → default + one console.error). */
  _text(v) {
    const fn = this._formatFn;
    if (fn) {
      try {
        const s = fn(v);
        if (typeof s === 'string' && s) return s;
        throw new TypeError('format must return a non-empty string');
      } catch (err) {
        if (!this._formatWarned) {
          this._formatWarned = true;
          console.error('td-slider: format failed', err);
        }
      }
    }
    return this._format(v);
  }

  /** @returns {number} `n` clamped to [min, max] and snapped to the step grid from `min` (native range rule) */
  _snap(n) {
    const min = this._getMin();
    const max = Math.max(min, this._getMax());
    const step = this._getStep();
    let v = min + Math.round((Math.max(min, Math.min(max, n)) - min) / step) * step;
    if (v > max + 1e-9) v -= step; // snapping up past max → the last step inside the range
    return Number(this._format(Math.max(min, v)));
  }

  /** @returns {number} 0…1 position of `v` in [min, max] */
  _fraction(v) {
    const min = this._getMin();
    const max = this._getMax();
    if (!(max > min)) return 0;
    return Math.min(1, Math.max(0, (v - min) / (max - min)));
  }

  /** @returns {number} the value shown (the native, clamped + snapped one once rendered) */
  _shownValue() {
    return this._input ? parseFloat(this._input.value) : this._getValue();
  }

  // --- Rendering ---

  _marksHtml(min, max, step) {
    if (!this.hasAttribute('show-step-marks') || !(max > min)) return '';
    const span = (max - min) / step;
    if (span > MAX_MARKS + 1e-9) {
      console.warn(`[td-slider] show-step-marks ignored: ${span} steps > ${MAX_MARKS}.`);
      return '';
    }
    const count = Math.floor(span + 1e-9);
    let marks = '';
    for (let i = 0; i <= count; i++) {
      const v = min + i * step;
      marks += `<span class="td-slider__mark"><span class="td-slider__mark-label">${this.escapeHtml(this._text(v))}</span></span>`;
    }
    return `<span class="td-slider__marks" aria-hidden="true">${marks}</span>`;
  }

  render() {
    const id = this.id;
    const min = this._getMin();
    const max = this._getMax();
    const step = this._getStep();
    const value = this._getValue();
    const label = this._getLabel();
    const marks = this._marksHtml(min, max, step);
    const e = (s) => this.escapeHtml(s);

    const labelHtml = label
      ? `<span class="td-slider__label" id="${e(id)}-label">${e(label)}</span>`
      : '';
    const range = this._isRange();
    const valueHtml = this.hasAttribute('show-label')
      ? `<output class="td-slider__value" for="${e(id)}-control${range ? ` ${e(id)}-control-end` : ''}" aria-hidden="true">${e(range ? `${this._text(this._getStart())} – ${this._text(this._getEnd())}` : this._text(value))}</output>`
      : '';
    const rangeHtml = this.hasAttribute('show-step-labels') && !marks
      ? `<div class="td-slider__range" aria-hidden="true"><span>${e(this._text(min))}</span><span>${e(this._text(max))}</span></div>`
      : '';
    const top = this._getLabelPosition() === 'top';

    if (range) {
      // v0.137.0: two native ranges over the same control (start / end), names + thumbs per end (plan v0.137.0)
      const dis = this._effectiveDisabled ? ' disabled' : '';
      const L = this.constructor.labels;
      const input = (end, v) => `<input type="range" class="td-slider__input td-slider__input--${end ? 'end' : 'start'}" id="${e(id)}-control${end ? '-end' : ''}" min="${min}" max="${max}" step="${step}" value="${v}"${dis}>`;
      return `<div class="td-slider td-slider--${this._getSize()} td-slider--range">${labelHtml}${top ? valueHtml : ''}<div class="td-slider__control">${input(false, this._getStart())}${input(true, this._getEnd())}<span class="td-slider__track" aria-hidden="true"><span class="td-slider__fill"></span></span>${marks}<span class="td-slider__thumb td-slider__thumb--start" aria-hidden="true"></span><span class="td-slider__thumb td-slider__thumb--end" aria-hidden="true"></span><span id="${e(id)}-start-name" hidden>${e(L.start)}</span><span id="${e(id)}-end-name" hidden>${e(L.end)}</span></div>${top ? '' : valueHtml}${rangeHtml}</div>`;
    }

    return `<div class="td-slider td-slider--${this._getSize()}">${labelHtml}${top ? valueHtml : ''}<div class="td-slider__control"><input type="range" class="td-slider__input" id="${e(id)}-control" min="${min}" max="${max}" step="${step}" value="${value}"${label ? ` aria-labelledby="${e(id)}-label"` : ''}${this._effectiveDisabled ? ' disabled' : ''}><span class="td-slider__track" aria-hidden="true"><span class="td-slider__fill"></span></span>${marks}<span class="td-slider__thumb" aria-hidden="true"></span></div>${top ? '' : valueHtml}${rangeHtml}</div>`;
  }

  afterRender() {
    this._root = this.querySelector('.td-slider');
    this._input = this.querySelector('.td-slider__input');
    this._valueOut = this.querySelector('.td-slider__value');
    this.isDragging = false;
    const range = this._isRange();
    this._inputEnd = range ? this.querySelector('.td-slider__input--end') : null;
    this._control = range ? this.querySelector('.td-slider__control') : null;
    this._pending = false;
    this._dragThumb = null;
    this._nativeThumb = null;

    const input = this._input;
    if (range && input && this._inputEnd) {
      input.disabled = this._inputEnd.disabled = this._effectiveDisabled;
      for (const [el, thumb] of [[input, 'start'], [this._inputEnd, 'end']]) {
        this.listen(el, 'input', (ev) => this._onRangeNative(ev, 'input', thumb));
        this.listen(el, 'change', (ev) => this._onRangeNative(ev, 'change', thumb));
        // a native thumb drag: remember the thumb → the drag end (_endDrag) focuses it (WebKit does not focus a range
        // on click) and commits even where no native `change` follows a pointer drag (WebKit); once per gesture
        this.listen(el, 'pointerdown', () => {
          if (this._effectiveDisabled) return;
          this._nativeThumb = thumb;
          this._startDrag();
        });
      }
      const c = this._control;
      this.listen(c, 'pointerdown', (ev) => this._onTrackDown(ev));
      this.listen(c, 'pointermove', (ev) => this._onTrackMove(ev));
      this.listen(c, 'pointerup', () => this._onTrackUp());
      this.listen(c, 'pointercancel', () => this._onTrackUp());
      this._placeRange();
    } else if (input) {
      input.disabled = this._effectiveDisabled;
      this.listen(input, 'input', (ev) => this._onNative(ev, 'input'));
      this.listen(input, 'change', (ev) => this._onNative(ev, 'change'));
      this.listen(input, 'pointerdown', () => this._startDrag());
    }

    // Per-mark position (0…1) as a CSSOM custom property — no inline style markup.
    const min = this._getMin();
    const step = this._getStep();
    this.querySelectorAll('.td-slider__mark').forEach((mark, i) => {
      mark.style.setProperty('--td-slider-mark', String(this._fraction(min + i * step)));
    });

    this._applyColors();
    this._applyName();
    this._updateUI();
    this._syncForm();
    this._applyErrorState();
  }

  disconnectedCallback() {
    this._dragThumb = null;
    this._nativeThumb = null;
    this._endDrag();
    super.disconnectedCallback();
  }

  /** Native input/change from the range → ONE CustomEvent of the same kind (native stopped here). */
  _onNative(ev, kind) {
    ev.stopPropagation();
    const value = parseFloat(this._input.value);
    this.setAttribute('value', String(value)); // in place (attributeChangedCallback) + form value
    fireCallback(this, kind === 'input' ? 'onInput' : 'onChange', value);
    this.emit(kind, { value });
  }

  // --- Range mode (v0.137.0) ---

  /** Native ranges ← attributes: start from `start`, end = max(shown start, `end`) — identity never swaps. */
  _placeRange() {
    if (!this._input || !this._inputEnd) return;
    this._input.value = String(this._getStart());
    this._inputEnd.value = String(this._getEnd());
    if (parseFloat(this._inputEnd.value) < parseFloat(this._input.value)) this._inputEnd.value = this._input.value;
  }

  /** @param {'start'|'end'} thumb @returns {number} the shown value of that thumb (attribute before the render) */
  _shown(thumb) {
    const input = thumb === 'start' ? this._input : this._inputEnd;
    if (input) return parseFloat(input.value);
    // before the render: the same rule as _placeRange (native clamp + snap, end never below start)
    const start = this._snap(this._getStart());
    return thumb === 'start' ? start : Math.max(start, this._snap(this._getEnd()));
  }

  /** Native input/change of one thumb: clamp against the other thumb (stop, no crossing), then the kit events. */
  _onRangeNative(ev, kind, thumb) {
    ev.stopPropagation();
    if (kind === 'change') { this._commit(thumb); return; }
    const input = thumb === 'start' ? this._input : this._inputEnd;
    const v = parseFloat(input.value);
    this._moveTo(thumb, v);
    input.value = String(this._vals[thumb]); // pushed into the other thumb → stays there
  }

  /** Move `thumb` to `v` (stopped at the other thumb); writes BOTH attributes (repairs an inverted raw pair). */
  _moveTo(thumb, v) {
    const { start, end } = this._vals;
    const next = thumb === 'start' ? Math.min(v, end) : Math.max(v, start);
    if (next === this._vals[thumb]) return; // blocked / unchanged → no event
    const pair = { start, end, [thumb]: next };
    this._writePair(pair.start, pair.end);
    this._pending = true;
    this._fire('input', thumb);
  }

  _writePair(start, end) {
    this.setAttribute('start', this._format(start));
    this.setAttribute('end', this._format(end));
  }

  /** `change` once per gesture / key, only when something moved since the last one. */
  _commit(thumb) {
    if (!this._pending) return;
    this._pending = false;
    this._fire('change', thumb);
  }

  _fire(kind, thumb) {
    const detail = { start: this._vals.start, end: this._vals.end, thumb };
    fireCallback(this, kind === 'input' ? 'onInput' : 'onChange', { ...detail });
    this.emit(kind, detail);
  }

  /** @returns {number|null} the snapped value under clientX (same geometry as the drawn thumbs) */
  _valueAt(x) {
    const rect = this._control.getBoundingClientRect();
    const thumbEl = this.querySelector('.td-slider__thumb');
    const t = thumbEl ? thumbEl.getBoundingClientRect().width : 0;
    const span = rect.width - t;
    if (!(span > 0)) return null;
    const f = Math.min(1, Math.max(0, (x - rect.left - t / 2) / span));
    const min = this._getMin();
    return this._snap(min + f * (this._getMax() - min));
  }

  /** Pointer down on the track (not on a native thumb): the nearest thumb jumps there and follows the pointer. */
  _onTrackDown(ev) {
    if (this._effectiveDisabled || ev.button !== 0 || ev.target === this._input || ev.target === this._inputEnd) return;
    const v = this._valueAt(ev.clientX);
    if (v === null) return;
    const { start, end } = this._vals;
    const ds = Math.abs(v - start);
    const de = Math.abs(v - end);
    const thumb = ds < de ? 'start' : de < ds ? 'end' : (v < start ? 'start' : 'end');
    ev.preventDefault();
    this._dragThumb = thumb;
    try { this._control.setPointerCapture(ev.pointerId); } catch { /* synthetic pointer */ }
    (thumb === 'start' ? this._input : this._inputEnd).focus({ preventScroll: true });
    this._startDrag();
    this._moveTo(thumb, v);
  }

  _onTrackMove(ev) {
    if (!this._dragThumb) return;
    const v = this._valueAt(ev.clientX);
    if (v !== null) this._moveTo(this._dragThumb, v);
  }

  _onTrackUp() {
    const thumb = this._dragThumb;
    if (!thumb) return;
    this._dragThumb = null;
    this._commit(thumb);
  }

  _startDrag() {
    if (this._effectiveDisabled || !this._root) return;
    this.isDragging = true;
    this._root.setAttribute('data-dragging', '');
    // pointerup can land outside the input (drag past the end) → listen on the document until it ends.
    document.addEventListener('pointerup', this._endDrag, true);
    document.addEventListener('pointercancel', this._endDrag, true);
  }

  _endDrag() {
    document.removeEventListener('pointerup', this._endDrag, true);
    document.removeEventListener('pointercancel', this._endDrag, true);
    this.isDragging = false;
    if (this._root) this._root.removeAttribute('data-dragging');
    // range: the end of a native thumb drag commits (no-op when the native `change` already did)
    const thumb = this._nativeThumb;
    this._nativeThumb = null;
    if (!thumb || !this._isRange()) return;
    // WebKit's mousedown default takes the focus off a range it does not mouse-focus → the dragged thumb gets it back
    const input = thumb === 'start' ? this._input : this._inputEnd;
    if (input && input.isConnected && document.activeElement !== input) input.focus({ preventScroll: true });
    this._commit(thumb);
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (this._helperAttr(name, oldVal, newVal)) return; // v0.54.0: helper-text in place (TdFormElement)
    if (oldVal === newVal || !this._initialized) {
      super.attributeChangedCallback(name, oldVal, newVal);
      return;
    }
    switch (name) {
      case 'value':
        if (this._isRange()) return; // ignored in range mode
        if (this._input) this._input.value = String(this._getValue());
        this._updateUI();
        this._syncForm();
        return;
      case 'color':
      case 'track-color':
        this._applyColors();
        return;
      case 'aria-label':
        this._applyName();
        return;
      case 'start':
      case 'end':
        if (!this._isRange()) return; // ignored in single mode
        this._placeRange();
        this._updateUI();
        this._syncForm();
        return;
      case 'name':
      case 'start-name':
      case 'end-name':
        this._syncForm();
        return;
      default:
        // error-text (no re-render) and disabled (effective-disabled + re-render) go through the base.
        super.attributeChangedCallback(name, oldVal, newVal);
    }
  }

  /** Value → host `--td-slider-pct`, the value text and `aria-valuetext` (in place, focus kept). */
  _updateUI() {
    if (this._isRange() && this._inputEnd) { this._updateRangeUI(); return; }
    const value = this._shownValue();
    const text = this._text(value);
    this._setOwnedStyle('--td-slider-pct', String(this._fraction(value)));
    if (this._valueOut) this._valueOut.textContent = text;
    if (this._input) this._input.setAttribute('aria-valuetext', text);
  }

  /** Range: both pcts on the host, the value text, per-thumb aria-valuetext / -valuemin / -valuemax, the thumb on top. */
  _updateRangeUI() {
    const start = this._shown('start');
    const end = this._shown('end');
    this._vals = { start, end };
    this._setOwnedStyle('--td-slider-pct-start', String(this._fraction(start)));
    this._setOwnedStyle('--td-slider-pct-end', String(this._fraction(end)));
    if (this._valueOut) this._valueOut.textContent = `${this._text(start)} – ${this._text(end)}`;
    const set = (el, v, lo, hi) => {
      el.setAttribute('aria-valuetext', this._text(v));
      el.setAttribute('aria-valuemin', String(lo));
      el.setAttribute('aria-valuemax', String(hi));
    };
    set(this._input, start, this._getMin(), end);
    set(this._inputEnd, end, start, this._getMax());
    // both near max → the start must stay grabbable (pulled left); else the end (pulled right)
    if (this._root) this._root.setAttribute('data-top', this._fraction(start) > 0.5 ? 'start' : 'end');
  }

  /** Per-instance colours as host CSSOM custom properties (safeColor; invalid → token default). */
  _applyColors() {
    // Owned: an invalid/absent colour removes only a value WE set (a site's own inline var survives).
    this._setOwnedStyle('--td-slider-color', this._getColor());
    this._setOwnedStyle('--td-slider-track', this._getTrackColor());
  }

  _applyName() {
    if (!this._isRange() || !this._inputEnd) {
      this._applyAccessibleName(this._input, !!this._getLabel());
      return;
    }
    // Range: the group name (label → host aria-label → external labels) + "Từ" / "Đến" per thumb.
    const hasLabel = !!this._getLabel();
    for (const [el, thumb] of [[this._input, 'start'], [this._inputEnd, 'end']]) {
      const word = `${this.id}-${thumb}-name`;
      this._applyAccessibleName(el, hasLabel);
      if (hasLabel) el.setAttribute('aria-labelledby', `${this.id}-label ${word}`);
      else if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', `${el.getAttribute('aria-label')} ${this.constructor.labels[thumb]}`);
      else el.setAttribute('aria-labelledby', `${el.getAttribute('aria-labelledby') || ''} ${word}`.trim());
    }
  }

  /** @private Range: the error / description ARIA the base puts on the start input is mirrored onto the end input. */
  _syncDescribedBy() {
    super._syncDescribedBy();
    const a = this._input;
    const b = this._inputEnd;
    if (!a || !b || !this._isRange()) return;
    for (const n of ['aria-invalid', 'aria-errormessage', 'aria-describedby']) {
      const v = a.getAttribute(n);
      if (v === null) b.removeAttribute(n);
      else b.setAttribute(n, v);
    }
  }

  /** @returns {string|null} the validity flag of `value` against min / max / step, null = valid */
  _limitFlag(value) {
    const min = this._getMin();
    const max = this._getMax();
    const step = this._getStep();
    if (value < min) return 'rangeUnderflow';
    if (value > max) return 'rangeOverflow';
    if (step > 0 && Math.abs(((value - min) / step) - Math.round((value - min) / step)) > 1e-9) return 'stepMismatch';
    return null;
  }

  /** @private Push the current value into form submission + range/step validation. */
  _syncForm() {
    if (this._isRange()) { this._syncRangeForm(); return; }
    // Validate/submit the COMPONENT value (host attribute), not the native range input's
    // value — the native <input type=range> clamps/snaps invalid values, which would hide
    // rangeOverflow/Underflow/stepMismatch and submit a sanitized value (ISSUE-1).
    const value = this._getValue();
    this._setFormValue(String(value));

    const min = this._getMin();
    const max = this._getMax();
    const step = this._getStep();
    if (value < min) {
      this._setValidity({ rangeUnderflow: true }, this._msg('rangeUnderflow', { min, max, step }), this._focusTarget());
    } else if (value > max) {
      this._setValidity({ rangeOverflow: true }, this._msg('rangeOverflow', { min, max, step }), this._focusTarget());
    } else if (step > 0 && Math.abs(((value - min) / step) - Math.round((value - min) / step)) > 1e-9) {
      this._setValidity({ stepMismatch: true }, this._msg('stepMismatch', { min, max, step }), this._focusTarget());
    } else {
      this._setValidity({});
    }
  }

  /**
   * @private Range: TWO entries (`start-name` / `end-name`, fallback `{name}[start]` / `{name}[end]`; all or nothing),
   * the raw attribute values verbatim; validity per end, then the order.
   */
  _syncRangeForm() {
    const start = this._getStart();
    const end = this._getEnd();
    const name = this.getAttribute('name');
    // absent → `{name}-…`; an explicit '' stays empty (→ nothing submitted)
    const ks = this.getAttribute('start-name') ?? (name ? `${name}[start]` : '');
    const ke = this.getAttribute('end-name') ?? (name ? `${name}[end]` : '');
    let data = null;
    if (ks && ke) {
      data = new FormData();
      data.append(ks, String(start));
      data.append(ke, String(end));
    }
    this._setFormValue(data, JSON.stringify([start, end]));

    const vars = { min: this._getMin(), max: this._getMax(), step: this._getStep() };
    const fs = this._limitFlag(start);
    const fe = this._limitFlag(end);
    if (fs) this._setValidity({ [fs]: true }, this._msg(fs, vars), this._input || undefined);
    else if (fe) this._setValidity({ [fe]: true }, this._msg(fe, vars), this._inputEnd || undefined);
    else if (start > end) this._setValidity({ rangeUnderflow: true }, this._msg('rangeOrder', vars), this._inputEnd || undefined);
    else this._setValidity({});
  }

  _captureDefaults() {
    super._captureDefaults();
    // Presence-aware: null = no initial `value` attr → reset removes it again and _getValue() resolves to `min`.
    this._defaultValueAttr = this.getAttribute('value');
    this._defaultStartAttr = this.getAttribute('start');
    this._defaultEndAttr = this.getAttribute('end');
  }

  _restoreDefaults() {
    if (this._isRange()) {
      const put = (n, v) => (v === null ? this.removeAttribute(n) : this.setAttribute(n, v));
      put('start', this._defaultStartAttr ?? null);
      put('end', this._defaultEndAttr ?? null);
      this._placeRange();
      if (this._inputEnd) this._updateUI();
      this._syncForm();
      return;
    }
    if (this._defaultValueAttr === null) this.removeAttribute('value');
    else this.setAttribute('value', this._defaultValueAttr);
    if (this._input) {
      this._input.value = String(this._getValue());
      this._updateUI();
    }
    this._syncForm();
  }

  /** Restore: range mode → the JSON pair state; single mode → the base (`value`). */
  _restoreState(state, mode) {
    if (this._isRange()) {
      let pair = null;
      try { pair = typeof state === 'string' ? JSON.parse(state) : null; } catch { pair = null; }
      if (Array.isArray(pair) && pair.length === 2 && pair.every(Number.isFinite)) {
        this.setAttribute('start', String(pair[0]));
        this.setAttribute('end', String(pair[1]));
      }
      return;
    }
    super._restoreState(state, mode);
  }

  /** @protected The error note lives inside the block (D16). */
  _errorHost() {
    return this._root || this.querySelector('.td-slider') || this;
  }

  _focusTarget() {
    return this.querySelector('.td-slider__input');
  }

  // --- Public API ---

  /** @returns {number|{start: number, end: number}} the current (native, clamped) value; range mode → the shown pair */
  getValue() {
    if (this._isRange()) return { start: this._shown('start'), end: this._shown('end') };
    return this._shownValue();
  }

  /**
   * Set the value, clamped to [min, max] and snapped to the nearest `step` from `min` (like a native range);
   * no event is fired.
   * @param {number} val
   */
  setValue(val) {
    if (this._isRange()) { this._setPair(val); return; }
    if (val !== null && typeof val === 'object') return; // a range pair in single mode → ignored
    const n = Number(val);
    if (!Number.isFinite(n)) return;
    this.setAttribute('value', this._format(this._snap(n)));
  }

  /**
   * Range mode `setValue({ start?, end? })`: each given end clamped + snapped; one end given → stops at the other
   * (shown) thumb; both inverted → swapped. Writes the complete pair (repairs an inverted raw pair). No event.
   */
  _setPair(val) {
    if (!val || typeof val !== 'object') return;
    const ok = (k) => val[k] !== undefined && val[k] !== null && Number.isFinite(Number(val[k]));
    const hs = ok('start');
    const he = ok('end');
    if (!hs && !he) return;
    let start = hs ? this._snap(Number(val.start)) : this._shown('start');
    let end = he ? this._snap(Number(val.end)) : this._shown('end');
    if (start > end) {
      if (hs && he) [start, end] = [end, start];
      else if (hs) start = end;
      else end = start;
    }
    this._writePair(start, end);
  }

  /** v0.137.0: `(value: number) => string` for every value text; null = the step-decimals text. */
  get format() { return this._formatFn ?? null; }

  set format(fn) {
    this._formatFn = typeof fn === 'function' ? fn : null;
    this._formatWarned = false;
    if (this._initialized) this._doRender(); // marks / step labels are drawn at render
  }

  /** @param {boolean} bool */
  setDisabled(bool) {
    if (bool) this.setAttribute('disabled', '');
    else this.removeAttribute('disabled');
  }
}

defineCallbackProps(TdSlider, ['onInput', 'onChange']);

if (!customElements.get('td-slider')) {
  customElements.define('td-slider', TdSlider);
}
