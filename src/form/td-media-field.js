import {
  TdFormElement, ssrClassKey, ssrContentNodes, ssrSameAttrs, ssrSamePart, ssrIsErrorNote,
} from '../base/td-form-element.js';
import { ssrMarker } from '../base/td-base-element.js';
import { fillIconSlots } from '../icons/icon-runtime.js';
import '../icons/uses/td-media-field.js';
import { TdMediaPicker, onDefaultsChange } from '../feedback/td-media-picker.js';
import { openCropDialog } from '../feedback/crop-dialog.js';
import {
  isAdapter, normalizeAsset, normalizeError, LatestRequest, cleanCropPresets, cropDerivativePayload, runCropDerivative,
  runBeforeApply,
} from '../utils/media-picker-core.js';
import { safeMediaUrl } from '../utils/media-url.js';
import { PreviewThumbs } from '../utils/preview-thumbs.js';
import {
  KINDS, parseAspectRatio, parseCrop, parseFocal, parseKinds, parseCropRatio, parseCropMode, parseCropShape, serializeCrop, serializeFocal, cropRatioInRange,
  cropPreviewVars, fieldEntries, encodeState, decodeState,
} from '../utils/media-field-model.js';

const ALT_MAX = 500;
/** Attributes the no-JS hidden inputs of php/td.php td_media_field() may carry. */
const HIDDEN_ATTRS = ['type', 'class', 'name', 'value', 'disabled'];
/** v0.35: the no-JS hidden inputs, in FormData order (usage: id, crop, focal — alt is the visible input). */
const HIDDEN_CLASSES = ['td-media-field__value', 'td-media-field__crop', 'td-media-field__focal'];
const ROLES = {
  open: 'td-media-field__open', crop: 'td-media-field__crop-btn', remove: 'td-media-field__remove', alt: 'td-media-field__alt',
};
/** v0.35 (decision 30): the unitless CSSOM custom properties of the crop preview on the `<img>`. */
const CROP_VARS = ['--_td-mf-crop-x', '--_td-mf-crop-y', '--_td-mf-crop-w', '--_td-mf-crop-h'];
const EPS = 1e-6;
const posInt = (n) => (Number.isInteger(n) && n > 0 && n <= 100000 ? n : undefined);
/** Same numbers (± 1e-6) of two `{…}` objects over `keys`, or both null. */
const sameNums = (a, b, keys) => (!a || !b ? !a && !b : keys.every((k) => Math.abs(a[k] - b[k]) <= EPS));
const CROP_KEYS = ['x', 'y', 'width', 'height'];
/** review R1 #3: for COMPARISON only, a whole-image crop (± 1e-6) is "no crop" (null) — the stored raw is never rewritten. */
const cropForCompare = (c) => (c && [c.x, c.y].every((v) => Math.abs(v) <= EPS)
  && [c.width, c.height].every((v) => Math.abs(v - 1) <= EPS) ? null : c);
/** @type {WeakSet<HTMLImageElement>} preview images already waiting for `load` (crop preview) */
const LOAD_BOUND = new WeakSet();

const cap = (s) => [...String(s ?? '')].slice(0, ALT_MAX).join('');
const safeSrc = (u) => (typeof u === 'string' && u && safeMediaUrl(u) ? u : '');
const fill = (t, params) => String(t ?? '').replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));

/**
 * <td-media-field> — ONE media asset as a form value (v0.32.0).
 * Token-native: needs td.css (src/styles/components/media-field.css). Form-associated (TdFormElement).
 *
 * - The value is the opaque `assetId` (`''` = empty); `preview-src` / `preview-alt` / `kind` only DISPLAY the asset
 *   (never submitted, never identity). The `value` attribute (+ the preview attributes, `alt`, `crop`) is the default /
 *   reset state; a later attribute change sets the live state too.
 * - Choosing: the frame's open button (the whole frame; v0.79.0: no "Đổi ảnh" button) opens `TdMediaPicker.open()` once at a time (double-open lock),
 *   options resolved open params > `pickerOptions` > `adapter` > `TdMediaPicker.configureDefaults()`; single selection,
 *   `initialIds = [value]`, `kinds` from `accept-kind`, `title` = `label`. A new id → value, preview, alt
 *   (`usage.altText`), crop `null`, then `input` + `change` (detail `{ value, selection }`); the same id refreshes the
 *   preview only (no event); cancel changes nothing. the corner X ("Gỡ") → `''`, `input` + `change`, focus to the open button.
 *   No adapter anywhere → one console warning, nothing opens.
 * - `.value = id` without a preview + an adapter → a lazy `adapter.get(id)` (latest wins, aborted by the next change).
 * - Form shape (decision 24): reference `name=assetId`; `usage` → `name[id]`, `name[alt]`, `name[crop]` (`crop` = the
 *   validated attribute string, kept byte-identical, `null` once the asset changes). A usage `name` ending in `[]` is
 *   not submitted (one warning). Restore state: JSON v1 (`encodeState`), the preview URL re-validated on restore.
 * - SSR (ADR 0012, contract `media-field@2`): php/td.php td_media_field() prints exactly render()'s tree + the no-JS
 *   hidden inputs / alt `name` — adopted IN PLACE (internals first, then the no-JS parts removed); anything else →
 *   safe render keeping the alt being typed + the focus. Re-connect re-binds in place while the markup still matches.
 * - v0.35 (CHANGELOG v0.35.0, `usage` mode only — else one warning, ignored): `croppable` adds the
 *   crop icon button ("Cắt ảnh") (an un-cropped source: `adapter.get(value)` → `urls.preview` + `width/height` when an adapter
 *   resolves, else `preview-src`, no pixels) and makes the picker run its crop step (`crop` is ALWAYS passed to
 *   `open()`: `{ enabled: false }` when not croppable); `crop-ratio` (`W/H` | `W:H` | number | `free`; absent → the
 *   `aspect-ratio`, then free); `focal-point` submits a fourth entry `name[focal]` (JSON v1 `{"v":1,"x","y"}` or `null`)
 *   + edits it in the crop dialog; `focal` = its default. State machine: design table 28b (state first, then events).
 *   Croppable + a frame ratio: the `<img>` shows the cropped area (CSSOM `--_td-mf-crop-x/y/w/h`, unitless) when the
 *   crop's pixel ratio is within 2 % of the frame's; else `object-fit: cover`.
 *
 * DOM contract (JS render() = PHP):
 *   <td-media-field class="td-media-field" name label [aspect-ratio] [preview-fit] [preview-shape] [accept-kind] [usage] [required]
 *                   [disabled] [value] [preview-src] [preview-alt] [kind] [alt] [crop] [prompt] [helper-text] [error-text] [hide-label] [hide-hints] [hide-alt]>
 *     <span class="td-media-field__label" id="{id}-label">label[<span class="td-field__required" aria-hidden="true"> *</span>]</span>
 *     <div class="td-media-field__frame" data-state="empty|filled" data-kind="image|video|file">
 *       [<svg class="td-media-field__sizer" viewBox="0 0 W H" aria-hidden="true" focusable="false"></svg>]
 *       <button type="button" class="td-media-field__open" aria-haspopup="dialog" aria-labelledby="{id}-label {id}-state"
 *               [aria-describedby="{id}-help {id}-error"] [aria-invalid aria-errormessage] [disabled]>
 *         empty:  <span class="td-media-field__empty"><span class="td-media-field__badge-icon"><span class="td-media-field__icon"
 *                 data-td-icon="{kind}" aria-hidden="true"></span></span><span class="td-media-field__prompt">…</span></span>
 *         image / video poster: <img class="td-media-field__img" src alt="" loading="lazy" decoding="async"
 *                 referrerpolicy="no-referrer">[<span class="td-media-field__badge">Video</span>]
 *         file / no preview: <span class="td-media-field__file"><span class="td-media-field__icon" data-td-icon="{kind}"
 *                 aria-hidden="true"></span><span class="td-media-field__name">{preview-alt | noPreview}</span></span>
 *         <span class="td-sr-only" id="{id}-state">Chưa chọn | Đã chọn: …</span>
 *       </button>
 *       <div class="td-media-field__tools" [hidden when empty]>
 *         [croppable + usage: <button type="button" class="td-media-field__tool td-media-field__crop-btn" aria-haspopup="dialog"
 *                 aria-labelledby="{id}-crop-t {id}-label" title="Cắt ảnh" [hidden]><span class="td-media-field__icon"
 *                 data-td-icon="crop|crosshair (crop-mode=focal)" aria-hidden="true"></span><span class="td-sr-only" id="{id}-crop-t">Cắt ảnh</span></button>]
 *         <button type="button" class="td-media-field__tool td-media-field__remove" aria-labelledby="{id}-remove-t {id}-label"
 *                 title="Gỡ"><span class="td-media-field__icon" data-td-icon="close" aria-hidden="true"></span>
 *                 <span class="td-sr-only" id="{id}-remove-t">Gỡ</span></button>
 *       </div>
 *     </div>
 *     [<span class="td-media-field__ratio">3:2</span>]   (below the frame, empty and filled)
 *     [croppable + usage: <span class="td-media-field__status" role="status">{crop source error}</span>]
 *     [<div class="td-field td-media-field__usage"><label class="td-field__label" for="{id}-alt">Mô tả ảnh (alt)</label>
 *       <input type="text" class="td-field__control td-media-field__alt" id="{id}-alt" maxlength="500"></div>]
 *     [<span class="td-media-field__help" id="{id}-help">…</span>]
 *     [<span class="td-field-error" id="{id}-error" data-for="{id}">…</span>]
 *   </td-media-field>
 *
 * @element td-media-field
 * @attr {string} name
 * @attr {string} label
 * @attr {string} value - default assetId
 * @attr {string} aspect-ratio - `W/H`, `W:H` or one number (1.91 → 1.91:1); absent / invalid → the natural ratio
 * @attr {string} preview-fit - cover (default) | contain (only with `preview-shape="ratio"`)
 * @attr {string} preview-shape - v0.77.0: omitted = a square 1:1 preview, image contained; `ratio` = the pre-v0.77 frame (aspect-ratio / image ratio)
 * @attr {string} accept-kind - image | video | file list (default image)
 * @attr {boolean} usage - submit `name[id]`, `name[alt]`, `name[crop]` + show the alt input
 * @attr {string} preview-src @attr {string} preview-alt @attr {string} kind
 * @attr {string} alt @attr {string} crop - JSON v1 (kept as is)
 * @attr {boolean} croppable - v0.35 (usage only): "Cắt ảnh" button + the picker's crop step
 * @attr {string} crop-ratio - v0.35: `W/H` | `W:H` | number | `free` (absent → aspect-ratio, then free)
 * @attr {string} crop-mode - v0.75.0 (usage only): `pan` (the crop dialog keeps its frame still, the image moves — avatars) | `box` (default);
 *   v0.113.0 `focal`: the crop step only picks the focal point (button "Điểm trọng tâm"), `focal-point` implied, `name[crop]`
 *   always `null` (an incoming `crop` is kept but unused), no crop preview
 * @attr {string} crop-shape - v0.75.0 (usage only): `circle` (round frame; only with `crop-mode="pan"` and a 1:1 crop) | `rect` (default)
 * @attr {boolean} focal-point - v0.35 (usage only): submit `name[focal]` (+ edited in the crop dialog when croppable)
 * @attr {string} focal - v0.35: JSON v1 `{"v":1,"x","y"}` (kept as is)
 * @attr {boolean} focal-optional - v0.119.0 (box / pan with `focal-point`; v0.120.0: `crop-mode="focal"` too, no `focal-point` needed): the focal point may stay unset (null) in the crop dialog
 * @attr {string} focal-previews - v0.144.0: `crop-mode="focal"` only — JSON `[{ "label": "…", "ratio": number }]` (≤ 4): ratio frames previewed under the focal dialog's image (`openCropDialog` `focalPreviews`); invalid JSON → one warning
 * @attr {string} crop-presets - v0.119.0: JSON `[{ "label": "…", "ratio": number|null }]` — the crop dialog's ratio presets
 *   (both paths; invalid JSON → ignored + one warning; invalid entries dropped; empty → the global `TdCropper.presets`)
 * @attr {string} crop-ratio-label - v0.119.0: the dialog title suffix of a locked ratio ("Cắt ảnh · {label}")
 * @attr {string} crop-output - v0.119.0: `metadata` (default) | `new-asset` — the site cuts the crop through
 *   `adapter.createCropDerivative()` and the value becomes the derived asset (no adapter / method, or focal mode → one warning, metadata)
 * @attr {string} required-ratio - v0.161.0: the ratio the server requires (`W/H` | `W:H` | number in [0.01, 100]) → the picker's
 *   `selection.aspectRatio` hint (warning + "Cắt thành {ratio}" with "Sửa ảnh"); never blocks; invalid → ignored + one warning
 * @attr {boolean} hide-label - v0.79.0: the label is visually hidden (still the accessible name)
 * @attr {boolean} hide-hints - v0.79.0: hides the empty prompt and the ratio text
 * @attr {boolean} hide-alt - v0.79.2 (usage): hides the alt editor only (CSS); name[alt] / usage.altText still carry the alt
 * @attr {string} prompt @attr {string} helper-text @attr {string} error-text
 * @attr {boolean} required @attr {boolean} disabled
 * @fires input - detail: { value, selection } (also on each alt keystroke)
 * @fires change - detail: { value, selection } (alt: on blur after an edit)
 * @fires before-picker-open - K-DCMS-15, cancelable (bubbles, composed), detail: frozen { value, selection } — fired once when
 *   the user opens the picker (after the disabled / already-open guards, before the adapter lookup); `preventDefault()`
 *   → the kit opens nothing (no warning, no busy state) and the host runs its own picker, then
 *   `field.setSelection(result, { emit: true })`
 */
export class TdMediaField extends TdFormElement {
  /** v0.32.0: adopts php/td.php td_media_field() markup in place (contract media-field@2). */
  static hydratable = true;

  /** Texts (Vietnamese); override per site (an SSR page whose texts differ is safely re-rendered). */
  static labels = {
    prompt: { image: 'Chọn ảnh', video: 'Chọn video', file: 'Chọn file' },
    /** @deprecated v0.79.0: no longer rendered (the frame itself changes the asset); kept so site overrides do not break */
    replace: { image: 'Đổi ảnh', video: 'Đổi video', file: 'Đổi file' },
    remove: 'Gỡ',
    alt: 'Mô tả ảnh (alt)',
    empty: 'Chưa chọn',
    selected: 'Đã chọn: {name}',
    noPreview: 'Đã chọn (không có ảnh xem trước)',
    video: 'Video',
    required: 'Vui lòng chọn {kind}.',
    kinds: { image: 'ảnh', video: 'video', file: 'file' },
    /** v0.35 */
    crop: 'Cắt ảnh',
    cropError: 'Không tải được ảnh để cắt.',
    /** v0.113.0: the crop button with `crop-mode="focal"` */
    focalEdit: 'Điểm trọng tâm',
    /** v0.113.0: the dialog title with `crop-mode="focal"` (same key as the gallery / picker) */
    focalTitle: 'Chọn điểm trọng tâm',
    /** v0.119.0 (QĐ4): `crop-output="new-asset"` — "Cắt ảnh" status while the site cuts the image / its failure */
    cropDerivativeBusy: 'Đang tạo ảnh đã cắt…',
    cropDerivativeError: 'Không tạo được ảnh đã cắt. Thử lại.',
  };

  static get observedAttributes() {
    return [...super.observedAttributes, 'value', 'label', 'aspect-ratio', 'preview-fit', 'accept-kind', 'usage',
      'preview-src', 'preview-alt', 'kind', 'alt', 'crop', 'prompt', 'error-text',
      'croppable', 'crop-ratio', 'crop-mode', 'crop-shape', 'focal-point', 'focal', 'preview-shape',
      'focal-optional', 'crop-presets', 'crop-ratio-label', 'crop-output', 'focal-previews', 'required-ratio'];
  }

  static get booleanAttributes() { return [...super.booleanAttributes, 'usage', 'croppable', 'focal-point', 'focal-optional']; }

  static get errorContract() { return true; }

  constructor() {
    super();
    this._value = '';
    this._previewSrc = '';
    this._previewAlt = '';
    this._kind = 'image';
    this._alt = '';
    /** @type {string|null} validated crop JSON, submitted as is */
    this._cropRaw = null;
    /** @type {string|null} v0.35: validated focal JSON, submitted as is (with `focal-point`) */
    this._focalRaw = null;
    /** @type {string} v0.35: the crop source error shown in the status region (text only) */
    this._cropStatus = '';
    this._cropReq = new LatestRequest();
    /** @type {AbortController|null} v0.35: the running "Cắt ảnh" flow (source get + dialog) */
    this._cropCtrl = null;
    /** @type {import('../utils/media-picker-core.js').MediaAsset|null} */
    this._asset = null;
    this._valueSet = false;
    this._liveReady = false;
    this._picking = false;
    this._pickGen = 0;
    this._getReq = new LatestRequest();
    this._adapterProp = null;
    this._pickerOptions = null;
    /** v0.112.0: `thumbLoader` (undefined = on, false = off, object = broker config) + the preview's loader */
    this._thumbCfg = undefined;
    this._thumbs = new PreviewThumbs(this, {
      images: () => { const img = this._part('img'); return img ? [img] : []; },
      cellOf: () => this._part('open'),
      config: () => this._thumbCfg,
    });
    /** @type {string|null} role of the control that had the focus (kept across a move) */
    this._focusRole = null;
    this._warned = new Set();
  }

  connectedCallback() {
    const reconnect = this._initialized;
    if (!this._initialized) {
      // properties assigned before define live in own data properties that shadow the accessors below
      for (const p of ['adapter', 'pickerOptions', 'thumbLoader', 'requiredRatio']) {
        if (Object.prototype.hasOwnProperty.call(this, p)) {
          const v = this[p];
          delete this[p];
          this[p] = v;
        }
      }
      if (!this.classList.contains('td-media-field')) this.classList.add('td-media-field');
    }
    super.connectedCallback();
    if (reconnect) this._refocusAfterMove();
    // review SEC-1: an id without a preview (restored state, `.value =`) waits for an adapter — configureDefaults() later
    if (this._unsubDefaults) this._unsubDefaults();
    this._unsubDefaults = onDefaultsChange(() => this._sourceChanged());
    if (this._needsPreview()) this._lazyGet();
  }

  disconnectedCallback() {
    if (this._unsubDefaults) { this._unsubDefaults(); this._unsubDefaults = null; }
    super.disconnectedCallback();
    this._cancelPicker(); // review R3 #1: a picker result arriving after the field left is dropped AND the picker closes
    this._getReq.abort();
    this._abortCrop();
    this._clearCropPreview(); // CSSOM vars off while detached: a re-connect re-binds the markup unchanged
    this._thumbs.teardown(); // v0.112.0: loader off first, then the preview back to render()'s markup
  }

  // --- Public API ---

  /** @returns {string} the selected assetId ('' = empty) */
  get value() { return this._value; }

  /** Select an asset by id (silent; no preview → lazy `adapter.get(id)`); '' / null clears. */
  set value(v) {
    const id = v == null ? '' : String(v);
    if (!this._liveReady) { // before the first connect: merged with the attributes by _initLive()
      this._value = id;
      this._valueSet = true;
      return;
    }
    if (id === this._value) return;
    this._applyLive({ id, src: '', previewAlt: '', kind: this._kinds()[0], alt: this._alt, cropRaw: null, focalRaw: null, asset: null },
      { lazy: this._initialized && this.isConnected });
  }

  /** @returns {object|null} the field's own adapter (lower priority than `pickerOptions.adapter`) */
  get adapter() { return this._adapterProp; }

  set adapter(a) {
    this._adapterProp = a ?? null;
    this._sourceChanged();
  }

  /**
   * v0.161.0 (ADR 0060): the ratio the SERVER requires (attribute `required-ratio`: `W/H`, `W:H` or one number, ratio in
   * [0.01, 100]) → the picker's `selection.aspectRatio` hint (a mismatching image shows a warning + "Cắt thành {ratio}";
   * nothing is blocked). Distinct from `aspect-ratio` (the frame) — that one is never forwarded. Invalid / out of range →
   * null + one console.warn per field. Set a number / string (→ the attribute) or null (removes it).
   * @type {number|null}
   */
  get requiredRatio() { return this._requiredRatio(); }

  set requiredRatio(v) {
    if (v === null || v === undefined || v === '') this.removeAttribute('required-ratio');
    else this.setAttribute('required-ratio', String(v));
  }

  /** @private v0.161.0: `required-ratio` parsed (null when absent / invalid — one warning) */
  _requiredRatio() {
    const raw = this.getAttribute('required-ratio');
    if (raw === null || raw.trim() === '') return null;
    const a = parseAspectRatio(raw);
    const r = a ? a.w / a.h : null;
    if (r !== null && cropRatioInRange(r)) return r;
    this._warnOnce('required-ratio', 'td-media-field: required-ratio must be W/H, W:H or a number with a ratio in [0.01, 100] — ignored.');
    return null;
  }

  /** @returns {object|null} options merged over TdMediaPicker defaults when the picker opens */
  get pickerOptions() { return this._pickerOptions; }

  set pickerOptions(o) {
    this._pickerOptions = o && typeof o === 'object' ? o : null;
    this._sourceChanged();
  }

  /**
   * v0.112.0: the preview through the thumbnail loader (page-wide WAF budget of its host, retry, no broken-image icon).
   * `false` → off (the pre-0.112 preview); an object → the broker config (`configureThumbBudget`); else on.
   * @returns {any}
   */
  get thumbLoader() { return this._thumbCfg; }

  set thumbLoader(v) {
    this._thumbCfg = v;
    if (this._initialized) this._thumbs.reconfigure();
  }

  /**
   * @returns {Array<{ assetId: string, asset: object|null, usage: { altText: string, crop: object|null,
   *   focalPoint: { x: number, y: number }|null } }>} `[]` when empty; `asset` is null when only server / restored data
   *   is known; `focalPoint` (v0.35) is the field's focal with `focal-point` (+ `usage`), else null
   */
  get selection() {
    if (!this._value) return [];
    const cr = this._effCropRaw();
    const c = cr ? parseCrop(cr) : null;
    const f = this._focalOn() && this._focalRaw ? parseFocal(this._focalRaw) : null;
    return [{
      assetId: this._value,
      asset: this._asset,
      usage: { altText: this._alt, crop: c ? { normalized: { ...c.crop } } : null, focalPoint: f ? { ...f.focal } : null },
    }];
  }

  /**
   * Set the selection from code: a SelectedMedia (or a one-item array), or null / [] to clear. Silent by default.
   * K-DCMS-15: `{ emit: true }` applies it like an outcome of the kit's picker: the same comparison (the same asset id
   * only refreshes the preview, no event; a crop / focal change on a croppable field does emit) and `input` then
   * `change` (detail `{ value, selection }`); a clear emits only when the field had a value. Pair it with a cancelled
   * `before-picker-open` to run a host picker.
   * @param {object|object[]|null} sel
   * @param {{ emit?: boolean }} [options]
   */
  setSelection(sel, { emit = false } = {}) {
    const s = Array.isArray(sel) ? sel[0] : sel;
    if (emit === true) {
      if (s && typeof s === 'object' && typeof s.assetId === 'string' && s.assetId) {
        this._onOutcome({ status: 'selected', selection: [s] }, null, this._prov());
        return;
      }
      const had = !!this._value;
      this._valueSet = true;
      this._applyLive({ id: '', src: '', previewAlt: '', kind: this._kinds()[0], alt: '', cropRaw: null, focalRaw: null, asset: null });
      if (had) {
        this._emit('input');
        this._emit('change');
      }
      return;
    }
    if (!s || typeof s !== 'object' || typeof s.assetId !== 'string' || !s.assetId) {
      this._valueSet = true;
      this._applyLive({ id: '', src: '', previewAlt: '', kind: this._kinds()[0], alt: '', cropRaw: null, focalRaw: null, asset: null });
      return;
    }
    const asset = normalizeAsset(s.asset, { safeUrl: (u) => safeMediaUrl(u) });
    const n = s.usage?.crop?.normalized;
    let cropRaw = null;
    if (n && typeof n === 'object') {
      // v0.34 path kept as is (decision 29): the raw numbers, never re-rounded (NOT serializeCrop)
      cropRaw = parseCrop(JSON.stringify({ v: 1, x: n.x, y: n.y, width: n.width, height: n.height }))?.raw ?? null;
    }
    const fp = s.usage?.focalPoint;
    let focalRaw = null;
    if (fp && typeof fp === 'object') {
      focalRaw = parseFocal(JSON.stringify({ v: 1, x: fp.x, y: fp.y }))?.raw ?? null; // same rule as the crop (table 28b)
    }
    const altText = typeof s.usage?.altText === 'string' ? s.usage.altText : (asset?.defaultAltText ?? '');
    this._valueSet = true;
    this._applyLive({ id: s.assetId, ...this._previewOf(asset), alt: cap(altText), cropRaw, focalRaw, asset });
  }

  // --- State ---

  /** @private accepted kinds (accept-kind) */
  _kinds() { return parseKinds(this.getAttribute('accept-kind') ?? ''); }

  /** @private the valid aspect ratio (invalid → warned once per value, treated as absent) */
  _ratio() {
    const raw = this.getAttribute('aspect-ratio');
    if (raw == null || raw.trim() === '') return null;
    const r = parseAspectRatio(raw);
    if (!r) this._warnOnce(`ratio:${raw}`, `td-media-field: aspect-ratio "${raw}" is not W/H, W:H or a positive number — ignored.`);
    return r;
  }

  /** @private */
  _cropFromAttr() {
    const raw = this.getAttribute('crop');
    if (raw == null || raw === '' || raw === 'null') return null;
    const c = parseCrop(raw);
    if (!c) this._warnOnce(`crop:${raw}`, 'td-media-field: crop is not a JSON v1 crop ({"v":1,"x","y","width","height"} in 0..1) — ignored.');
    return c ? c.raw : null;
  }

  /** @private v0.35: the `focal` attribute → validated raw string (invalid → one warning, null) */
  _focalFromAttr() {
    const raw = this.getAttribute('focal');
    if (raw == null || raw === '' || raw === 'null') return null;
    const f = parseFocal(raw);
    if (!f) this._warnOnce(`focal:${raw}`, 'td-media-field: focal is not a JSON v1 focal ({"v":1,"x","y"} in 0..1) — ignored.');
    return f ? f.raw : null;
  }

  /**
   * @private v0.35 (decision 27): `croppable` / `crop-ratio` / `focal-point` / `focal` need `usage` (the reference form
   * shape has no crop entry) — without it: one warning, ignored (fail closed).
   * @returns {boolean} usage mode
   */
  _usageFor35() {
    const usage = this.hasAttribute('usage');
    if (!usage && ['croppable', 'crop-ratio', 'crop-mode', 'crop-shape', 'focal-point', 'focal'].some((a) => this.hasAttribute(a))) {
      this._warnOnce('v035-usage', 'td-media-field: croppable / crop-ratio / crop-mode / crop-shape / focal-point / focal need the usage attribute — ignored.');
    }
    return usage;
  }

  /** @private v0.35: the crop UI is on (`croppable` + `usage`) */
  _croppable() { return this.hasAttribute('croppable') && this._usageFor35(); }

  /** @private v0.35: `name[focal]` is submitted (`focal-point` + `usage`; v0.113.0: implied by `crop-mode="focal"`) */
  _focalOn() { return (this.hasAttribute('focal-point') || this._focalMode()) && this._usageFor35(); }

  /**
   * @private v0.113.0 (QĐ4 / QĐ4b): `crop-mode="focal"` + `usage` — the crop step only picks the focal point; the
   * effective crop is always null (the stored `crop` attribute / value is kept, unused, so `box` brings it back)
   */
  _focalMode() {
    return parseCropMode(this.getAttribute('crop-mode')) === 'focal' && this.hasAttribute('usage');
  }

  /** @private v0.113.0: the crop the field uses (preview, selection, FormData, state): null in focal mode */
  _effCropRaw() { return this._focalMode() ? null : this._cropRaw; }

  /**
   * @private v0.35 (decision 27): the locked crop ratio (w / h) or null (free): `crop-ratio` (`free` → null; invalid →
   * one warning, then the fallback), else the frame's `aspect-ratio`, else free.
   * @returns {number|null}
   */
  _cropRatio() {
    const raw = this.getAttribute('crop-ratio');
    if (raw != null && raw.trim() !== '') {
      const r = parseCropRatio(raw);
      if (r === 'free') return null;
      if (typeof r === 'number') return r;
      this._warnOnce('crop-ratio', 'td-media-field: crop-ratio must be free or W/H, W:H, a number with a ratio in [0.01, 100] — ignored.');
    }
    const f = this._ratio();
    if (!f) return null;
    if (cropRatioInRange(f.w / f.h)) return f.w / f.h;
    // review R1 #5: the frame's aspect-ratio is valid up to 10000:1, the crop ratio only in [0.01, 100]
    this._warnOnce('crop-ratio-frame', 'td-media-field: aspect-ratio is outside the crop ratio range [0.01, 100] — the crop is free.');
    return null;
  }

  /** @private v0.119.0 (QĐ2): `focal-optional` (box / pan with the focal tool); v0.120.0 (QĐ4): focal mode needs no `focal-point` */
  _focalOptional() { return this.hasAttribute('focal-optional') && (this._focalMode() || this.hasAttribute('focal-point')); }

  /** @private v0.119.0 (QĐ3): `crop-presets` → a cleaned list (null when absent / empty / invalid — invalid JSON warns once) */
  _cropPresets() {
    const raw = this.getAttribute('crop-presets');
    if (raw == null || !raw.trim()) return null;
    let v;
    try { v = JSON.parse(raw); } catch { v = undefined; }
    if (!Array.isArray(v)) {
      this._warnOnce('crop-presets', 'td-media-field: crop-presets must be a JSON array of { label, ratio } — ignored.');
      return null;
    }
    const list = cleanCropPresets(v);
    return list.length ? list : null;
  }

  /** @private v0.144.0: `focal-previews` (focal mode) → the JSON array as is (the crop dialog cleans it); invalid JSON warns once, null */
  _focalPreviews() {
    const raw = this.getAttribute('focal-previews');
    if (raw == null || !raw.trim()) return null;
    let v;
    try { v = JSON.parse(raw); } catch { v = undefined; }
    if (!Array.isArray(v)) {
      this._warnOnce('focal-previews', 'td-media-field: focal-previews must be a JSON array of { label, ratio } — ignored.');
      return null;
    }
    return v;
  }

  /** @private v0.119.0 (QĐ3): `crop-ratio-label` (trimmed, ≤ 40) or '' */
  _cropRatioLabel() { return (this.getAttribute('crop-ratio-label') || '').trim().slice(0, 40); }

  /** @private v0.119.0 (QĐ4): `crop-output="new-asset"` (trimmed, case-insensitive); focal mode → one warning, false */
  _derivedOutput() {
    if ((this.getAttribute('crop-output') || '').trim().toLowerCase() !== 'new-asset') return false;
    if (!this._focalMode()) return true;
    this._warnOnce('crop-output-focal', "td-media-field: crop-output=\"new-asset\" needs a box / pan crop — focal mode keeps metadata.");
    return false;
  }

  /** @private v0.119.0: the per-call crop options shared by both paths (only the set ones) */
  _cropExtras() {
    const presets = this._cropPresets();
    const ratioLabel = this._cropRatioLabel();
    return {
      ...(this._focalOptional() ? { focalPointOptional: true } : {}),
      ...(presets ? { presets } : {}),
      ...(ratioLabel ? { ratioLabel } : {}),
    };
  }

  /** @private v0.119.0 (QĐ1): `{ initial?, focalPoint? }` of the current value for the picker (box / pan) */
  _storedCrop() {
    if (!this._value) return {};
    const crop = this._cropRaw ? parseCrop(this._cropRaw)?.crop ?? null : null;
    const focal = this._focalOn() && this._focalRaw ? parseFocal(this._focalRaw)?.focal ?? null : null;
    return { ...(crop ? { initial: { normalized: { ...crop } } } : {}), ...(focal ? { focalPoint: { ...focal } } : {}) };
  }

  /** @private v0.113.0: the current focal point (`{ x, y }` copy) or null */
  _focalPoint() {
    const f = this._focalRaw ? parseFocal(this._focalRaw)?.focal : null;
    return f ? { ...f } : null;
  }

  /** @private */
  _stateFromAttrs() {
    const k = this.getAttribute('kind');
    return {
      id: this.getAttribute('value') ?? '',
      src: safeSrc(this.getAttribute('preview-src')),
      previewAlt: this.getAttribute('preview-alt') ?? '',
      kind: KINDS.includes(k) ? k : 'image',
      alt: cap(this.getAttribute('alt') ?? ''),
      cropRaw: this._cropFromAttr(),
      focalRaw: this._focalFromAttr(),
      asset: null,
    };
  }

  /** @private the live state on first connect: attributes, an early `.value` winning over the attribute */
  _initLive() {
    if (this._liveReady) return;
    const s = this._stateFromAttrs();
    if (this._valueSet && s.id !== this._value) {
      Object.assign(s, { id: this._value, src: '', previewAlt: '', kind: this._kinds()[0], cropRaw: null, focalRaw: null });
    }
    this._valueSet = false;
    this._set(s);
    this._liveReady = true;
  }

  /** @private */
  _set(s) {
    this._value = s.id;
    this._previewSrc = s.src;
    this._previewAlt = s.previewAlt;
    this._kind = KINDS.includes(s.kind) ? s.kind : 'image';
    this._alt = cap(s.alt);
    this._cropRaw = s.cropRaw;
    this._focalRaw = s.focalRaw ?? null;
    this._asset = s.asset ?? null;
    // review R1 #2 (TOCTOU): where the asset came from — reused as the crop source only on an EXACT match
    this._assetProv = this._asset ? (s.assetProv ?? null) : null;
    // review R2 path 1: a preview produced by an adapter (picker outcome) carries that source; an attribute /
    // programmatic preview (null) is the only one trusted as the no-adapter crop source, and is kept apart to come back
    // when an adapter-derived preview is invalidated
    this._previewProv = s.previewProv ?? null;
    if (!this._previewProv) this._explicitPreview = { id: this._value, src: this._previewSrc, previewAlt: this._previewAlt, kind: this._kind };
  }

  /** @private the current source provenance: adapter + context + source generation */
  _prov() {
    return { adapter: this._resolveAdapter(), context: this._resolveContext(), gen: this._srcGen || 0 };
  }

  /** @private review R1 #2: `p` is exactly the current adapter / context / source generation */
  _provMatches(p) {
    if (!p) return false;
    const now = this._prov();
    return !!now.adapter && p.adapter === now.adapter && Object.is(p.context, now.context) && p.gen === now.gen;
  }

  /** @private set the whole live state (silent), repaint in place, sync the form; `lazy` → fetch a missing preview */
  _applyLive(s, { lazy = false } = {}) {
    this._getReq.abort();
    // decision 28a: a value change aborts a pending crop source / open crop dialog; ISSUE-9 (impl review R3): so does ANY
    // change of the effective crop image (preview src / kind) on any path — the dialog never crops a stale image
    const imageChanged = (s.src ?? '') !== (this._previewSrc ?? '') || (s.kind ?? this._kind) !== this._kind;
    if (s.id !== this._value || (this._cropCtrl && imageChanged)) {
      this._abortCrop();
      this._cropStatus = '';
    }
    this._set(s);
    this._liveReady = true;
    if (this._initialized) this._update();
    if (lazy && this._needsPreview()) this._lazyGet();
  }

  /** @private preview fields of an asset (video → its poster = urls.preview) */
  _previewOf(asset) {
    if (!asset) return { src: '', previewAlt: '', kind: this._kinds()[0] };
    return { src: safeSrc(asset.urls?.preview), previewAlt: asset.name || '', kind: asset.kind };
  }

  /** @private an id without anything to show, nothing fetched yet */
  _needsPreview() {
    return !!this._value && !this._previewSrc && !this._previewAlt && !this._asset;
  }

  /** @private pickerOptions.adapter > field.adapter > TdMediaPicker defaults (decision 6) */
  _resolveAdapter() {
    if (isAdapter(this._pickerOptions?.adapter)) return this._pickerOptions.adapter;
    if (isAdapter(this._adapterProp)) return this._adapterProp;
    const d = TdMediaPicker.defaults?.adapter;
    return isAdapter(d) ? d : null;
  }

  /** @private the effective adapter / context */
  _resolveContext() {
    return this._pickerOptions?.context ?? TdMediaPicker.defaults?.context;
  }

  /**
   * @private review SEC-1 r2 (TOCTOU): the adapter / context changed (configureDefaults, `adapter`, `pickerOptions`, incl.
   * removal) → FIRST invalidate the pending get (abort + new source generation), THEN refetch when an adapter resolves.
   */
  _sourceChanged() {
    this._srcGen = (this._srcGen || 0) + 1;
    this._getReq.abort();
    // v0.35 review R1 #2: a pending crop source AND an open crop dialog of the old adapter / context are aborted
    if (this._cropCtrl) this._abortCrop();
    this._assetProv = null; // a cached asset of the old source is never the crop source again
    // review R2 path 2: a picker opened under the old source never commits (invalidate + close it)
    if (this._picking) this._cancelPicker();
    // review R2 path 1: an adapter-derived preview of the old source goes; the explicit preview-src (same value) comes back
    if (this._previewProv) {
      const ex = this._explicitPreview;
      const keep = !!ex && ex.id === this._value;
      this._previewSrc = keep ? ex.src : '';
      this._previewAlt = keep ? ex.previewAlt : '';
      if (keep) this._kind = ex.kind;
      this._asset = null;
      this._previewProv = null;
      if (this._initialized) this._update();
    }
    if (this._initialized && this.isConnected && this._needsPreview()) this._lazyGet();
    if (this._initialized) this._syncCropBtn(); // the "Cắt ảnh" source (28a) may have appeared / gone
  }

  /**
   * @private decision 27: fetch the preview of an id set by code (latest wins; a later change aborts it). A result is
   * applied only when the request generation (LatestRequest), the source generation, the adapter and the id all still
   * match — an old adapter that ignores its AbortSignal can never populate the preview.
   */
  _lazyGet() {
    this._getReq.abort(); // even when no adapter resolves: an older request never survives
    const adapter = this._resolveAdapter();
    if (!adapter) return;
    const id = this._value;
    const context = this._resolveContext();
    const gen = this._srcGen || 0;
    this._getReq.run((signal) => adapter.get(id, { context, signal })).then((r) => {
      if (r.stale || id !== this._value || gen !== (this._srcGen || 0) || adapter !== this._resolveAdapter()
        || !Object.is(context, this._resolveContext())) return;
      if (r.error) {
        normalizeError(r.error, null, { operation: 'td-media-field get' }); // logs operation + code only (review SEC-2)
        return;
      }
      const asset = normalizeAsset(r.value, { safeUrl: (u) => safeMediaUrl(u) });
      if (!asset || asset.id !== id) return;
      const p = this._previewOf(asset);
      this._previewSrc = p.src;
      this._previewAlt = p.previewAlt;
      this._kind = p.kind;
      this._asset = asset;
      this._assetProv = { adapter, context, gen };
      this._previewProv = { adapter, context, gen }; // review R2 path 1
      if (this._initialized) this._update();
    });
  }

  // --- Render ---

  /** @private */
  _label(key, params = {}) {
    let v = TdMediaField.labels;
    for (const part of key.split('.')) v = v && typeof v === 'object' ? v[part] : undefined;
    return typeof v === 'string' ? fill(v, params) : '';
  }

  render() {
    const e = (s) => this.escapeHtml(String(s ?? ''));
    const id = this.id;
    const kinds = this._kinds();
    const ratio = this._ratio();
    const filled = this._value !== '';
    const kind = filled ? this._kind : kinds[0];
    const dis = this._effectiveDisabled ? ' disabled' : '';
    const label = this.getAttribute('label') || '';
    const help = this.getAttribute('helper-text') || '';
    const err = this.errorMessage;
    // v0.54.0 (QĐ 3): while an error shows the helper is hidden and out of the description
    const described = [help && !err ? `${id}-help` : '', err ? `${id}-error` : ''].filter(Boolean).join(' ');
    const croppable = this._croppable();
    this._focalOn(); // warns once when focal-point / focal lack usage
    const cropLabel = this._label(this._focalMode() ? 'focalEdit' : 'crop'); // v0.113.0
    let inner;
    if (!filled) {
      const prompt = this.getAttribute('prompt') || this._label(`prompt.${kind}`);
      inner = `<span class="td-media-field__empty"><span class="td-media-field__badge-icon"><span class="td-media-field__icon" data-td-icon="${kind}" aria-hidden="true"></span></span>`
        + `<span class="td-media-field__prompt">${e(prompt)}</span></span>`;
    } else if (this._previewSrc && kind !== 'file') {
      inner = `<img class="td-media-field__img" src="${e(this._previewSrc)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
        + (kind === 'video' ? `<span class="td-media-field__badge">${e(this._label('video'))}</span>` : '');
    } else {
      inner = `<span class="td-media-field__file"><span class="td-media-field__icon" data-td-icon="${kind}" aria-hidden="true"></span>`
        + `<span class="td-media-field__name">${e(this._previewAlt || this._label('noPreview'))}</span></span>`;
    }
    const name = this._previewAlt || (this._previewSrc ? this._value : '');
    const state = !filled ? this._label('empty') : (name ? this._label('selected', { name }) : this._label('noPreview'));
    return `<span class="td-media-field__label" id="${e(id)}-label">${e(label)}`
      + (this.hasAttribute('required') ? '<span class="td-field__required" aria-hidden="true"> *</span>' : '') + '</span>'
      + `<div class="td-media-field__frame" data-state="${filled ? 'filled' : 'empty'}" data-kind="${kind}">`
      + (ratio ? `<svg class="td-media-field__sizer" viewBox="0 0 ${ratio.w} ${ratio.h}" aria-hidden="true" focusable="false"></svg>` : '')
      + `<button type="button" class="td-media-field__open" aria-haspopup="dialog" aria-labelledby="${e(id)}-label ${e(id)}-state"`
      + (described ? ` aria-describedby="${e(described)}"` : '')
      + (err ? ` aria-invalid="true" aria-errormessage="${e(id)}-error"` : '') + `${dis}>`
      + inner + `<span class="td-sr-only" id="${e(id)}-state">${e(state)}</span></button>`
      + `<div class="td-media-field__tools"${filled ? '' : ' hidden'}>`
      + (croppable
        ? `<button type="button" class="td-media-field__tool td-media-field__crop-btn" aria-haspopup="dialog" aria-labelledby="${e(id)}-crop-t ${e(id)}-label" title="${e(cropLabel)}"${this._cropBtnShown() ? '' : ' hidden'}${dis}>`
          + `<span class="td-media-field__icon" data-td-icon="${this._focalMode() ? 'crosshair' : 'crop'}" aria-hidden="true"></span><span class="td-sr-only" id="${e(id)}-crop-t">${e(cropLabel)}</span></button>`
        : '')
      + `<button type="button" class="td-media-field__tool td-media-field__remove" aria-labelledby="${e(id)}-remove-t ${e(id)}-label" title="${e(this._label('remove'))}"${dis}>`
      + `<span class="td-media-field__icon" data-td-icon="close" aria-hidden="true"></span><span class="td-sr-only" id="${e(id)}-remove-t">${e(this._label('remove'))}</span></button></div></div>`
      + (ratio ? `<span class="td-media-field__ratio">${e(ratio.text)}</span>` : '')
      + (croppable ? `<span class="td-media-field__status" role="status">${e(this._ssrRender ? '' : this._cropStatus)}</span>` : '')
      + (this.hasAttribute('usage')
        ? `<div class="td-field td-media-field__usage"><label class="td-field__label" for="${e(id)}-alt">${e(this._label('alt'))}</label>`
          + `<input type="text" class="td-field__control td-media-field__alt" id="${e(id)}-alt" maxlength="${ALT_MAX}"${dis}></div>`
        : '')
      + (help ? `<span class="td-media-field__help" id="${e(id)}-help"${err ? ' hidden' : ''}>${e(help)}</span>` : '')
      + (err ? `<span class="td-field-error" id="${e(id)}-error" data-for="${e(id)}">${e(err)}</span>` : '');
  }

  /** @private keep the focused control focused across an attribute re-render */
  _doRender() {
    const active = this.ownerDocument?.activeElement;
    const role = this._initialized && active && active !== this && this.contains(active) ? this._roleOf(active) : null;
    super._doRender();
    if (role) this._part(role)?.focus({ preventScroll: true });
  }

  afterRender() {
    const open = this._part('open');
    if (!open) return;
    fillIconSlots(this);
    // render() writes the description / error ids itself: both are the component's own
    this._describedByTarget = open;
    this._foreignDescribedBy = [];
    this._ownDescribedBy = new Set([`${this.id}-help`, `${this.id}-error`]);
    this._errorNote = [...this.children].find(ssrIsErrorNote) || null;
    this.listen(open, 'click', () => this._openPicker(open));
    const crop = this._part('crop');
    if (crop) this.listen(crop, 'click', () => this._openCrop(crop));
    const remove = this._part('remove');
    if (remove) this.listen(remove, 'click', () => this._remove());
    const alt = this._part('alt');
    if (alt) {
      if (alt.value !== this._alt) alt.value = this._alt;
      this.listen(alt, 'input', (ev) => {
        ev.stopPropagation(); // the host fires its own event (no duplicate native one)
        this._alt = cap(alt.value);
        this._syncForm();
        this._emit('input');
      });
      this.listen(alt, 'change', (ev) => {
        ev.stopPropagation();
        this._emit('change');
      });
    }
    if (!this._hostBound) { // host listeners: once per connection (afterRender also runs after each re-render)
      this._hostBound = true;
      this.listen(this, 'focusin', (ev) => { this._focusRole = this._roleOf(ev.target); });
      this.listen(this, 'focusout', (ev) => {
        if (this.contains(/** @type {Node} */ (ev.relatedTarget))) return;
        // Chromium blurs a removed control BEFORE the removal (still connected): decide after it — a field still on the
        // page without the focus forgets the role; a removed (or already re-inserted + refocused) one keeps it
        queueMicrotask(() => {
          if (this.isConnected && !this.contains(this.ownerDocument.activeElement)) this._focusRole = null;
        });
      });
      this._cleanups.push(() => { this._hostBound = false; });
    }
    this._syncCropBtn();
    this._syncCropPreview();
    this._syncForm();
    this._applyErrorState();
    this._thumbs.sync(); // v0.112.0: after the SSR gate / render — the markup itself never changes
  }

  /** @protected v0.54.0: the helper note keeps its `span.td-media-field__help#{id}-help` (contract @1) */
  _helperNoteSpec() {
    return { tag: 'span', className: 'td-media-field__help', idSuffix: 'help' };
  }

  /** @protected helper note in the open button's description */
  _describedByIds() {
    return this._helperDescribedByIds();
  }

  /** @protected label clicks / validity bubble → the open button */
  _focusTarget() { return this._part('open'); }

  /** @private */
  _part(role) {
    const sel = {
      open: ':scope > .td-media-field__frame > button.td-media-field__open',
      crop: ':scope > .td-media-field__frame > .td-media-field__tools > button.td-media-field__crop-btn',
      status: ':scope > span.td-media-field__status',
      img: ':scope > .td-media-field__frame > button.td-media-field__open > img.td-media-field__img, '
        + ':scope > .td-media-field__frame > button.td-media-field__open > span.td-media-field__view > img.td-media-field__img',
      view: ':scope > .td-media-field__frame > button.td-media-field__open > span.td-media-field__view',
      remove: ':scope > .td-media-field__frame > .td-media-field__tools > button.td-media-field__remove',
      alt: ':scope > .td-media-field__usage > input.td-media-field__alt',
      frame: ':scope > div.td-media-field__frame',
      tools: ':scope > .td-media-field__frame > div.td-media-field__tools',
    }[role];
    return sel ? this.querySelector(sel) : null;
  }

  /** @private */
  _roleOf(el) {
    if (!el || !el.classList) return null;
    for (const [role, cls] of Object.entries(ROLES)) if (el.classList.contains(cls)) return role;
    return null;
  }

  /** @private a move (remove + insert) drops the focus: put it back on the same control */
  _refocusAfterMove() {
    const role = this._focusRole;
    const active = this.ownerDocument.activeElement;
    if (!role || (active && active !== this.ownerDocument.body && active !== this.ownerDocument.documentElement)) return;
    this._part(role)?.focus({ preventScroll: true });
  }

  /** @private repaint the value-dependent parts IN PLACE (open button content, frame state, tools, alt) */
  _update() {
    const frame = this._part('frame');
    const open = this._part('open');
    const tools = this._part('tools');
    if (!frame || !open || !tools) { this._doRender(); return; }
    const tpl = document.createElement('template');
    tpl.innerHTML = this.render();
    const top = [...tpl.content.children];
    const wFrame = top.find((n) => n.classList.contains('td-media-field__frame'));
    const wOpen = wFrame.querySelector('.td-media-field__open');
    const wTools = wFrame.querySelector('.td-media-field__tools');
    for (const a of ['data-state', 'data-kind']) frame.setAttribute(a, wFrame.getAttribute(a));
    open.replaceChildren(...wOpen.childNodes);
    fillIconSlots(open);
    tools.hidden = wTools.hidden;
    const btns = [...tools.querySelectorAll(':scope > button')];
    [...wTools.children].forEach((w, i) => {
      if (!btns[i]) return;
      const wt = w.querySelector('.td-sr-only')?.textContent ?? '';
      const t = btns[i].querySelector('.td-sr-only');
      if (t && t.textContent !== wt) t.textContent = wt;
      if (btns[i].title !== w.title) btns[i].title = w.title;
      if (btns[i].hidden !== w.hidden) btns[i].hidden = w.hidden;
      // v0.144.0: the crop button's icon follows crop-mode (crosshair in focal, crop otherwise)
      const wi = w.querySelector('[data-td-icon]');
      const li = btns[i].querySelector('[data-td-icon]');
      if (wi && li && li.getAttribute('data-td-icon') !== wi.getAttribute('data-td-icon')) {
        li.setAttribute('data-td-icon', wi.getAttribute('data-td-icon'));
        fillIconSlots(btns[i]);
      }
    });
    const status = this._part('status');
    if (status && status.textContent !== this._cropStatus) status.textContent = this._cropStatus;
    const alt = this._part('alt');
    if (alt && alt.value !== this._alt) alt.value = this._alt;
    this._syncCropPreview();
    this._syncForm();
    this._thumbs.sync(); // v0.112.0: the old preview is released, the new one adopted
  }

  // --- v0.35 crop: button, preview ---

  /**
   * @private decision 28 / 28a: "Cắt ảnh" usable = a value of kind image + an un-cropped source: an adapter (→ get) or
   * `preview-src`. The SSR gate compares with `preview-src` only (PHP cannot know the adapter): `_syncCropBtn()` then
   * shows the button once an adapter resolves.
   */
  _cropBtnShown() {
    if (!this._value || this._kind !== 'image') return false;
    const adapter = !!this._resolveAdapter();
    // review R2 path 1: without an adapter only an explicit (attribute / programmatic) preview is a crop source
    return (!!this._previewSrc && (adapter || !this._previewProv)) || (!this._ssrRender && adapter);
  }

  /** @private the crop button's `hidden` follows the source (adapter appeared / removed) */
  _syncCropBtn() {
    const btn = this._part('crop');
    if (!btn) return;
    const hide = !this._cropBtnShown();
    if (btn.hidden !== hide) btn.hidden = hide;
  }

  /**
   * @private v0.77.0: square preview (default) unless `preview-shape` is "ratio". Matches the CSS selector
   * `[preview-shape="ratio" i]` exactly: no trim, case-insensitive (` ratio ` = square in both).
   */
  _square() {
    return (this.getAttribute('preview-shape') ?? '').toLowerCase() !== 'ratio';
  }

  /** @private drop the square-mode crop view wrapper (the <img> goes back to the opener) */
  _unwrapView() {
    const view = this._part('view');
    if (!view) return;
    const img = view.querySelector(':scope > img.td-media-field__img');
    if (img) view.replaceWith(img);
    else view.remove();
  }

  /** @private */
  _clearCropPreview() {
    this._unwrapView();
    const img = this._part('img');
    if (!img || !img.hasAttribute('style')) return;
    for (const v of CROP_VARS) img.style.removeProperty(v);
    if (!img.getAttribute('style')) img.removeAttribute('style');
  }

  /**
   * @private decision 30: croppable + a frame ratio + a crop whose pixel ratio is within 2 % of it → the `<img>` shows
   * exactly the cropped area (CSSOM custom properties, unitless); else plain `object-fit: cover` (vars removed). The
   * natural size = `asset.width/height`, else the decoded preview's (`load` → recomputed).
   * v0.77.0, square mode (default): croppable + an image + a valid crop + a known natural size → the `<img>` sits in
   * `span.td-media-field__view` (the cropped area, contained in the square: --_td-mf-view-w / -h) whatever the
   * `aspect-ratio` (free crops too); else the plain contained image.
   */
  _syncCropPreview() {
    const img = this._part('img');
    if (!img) return;
    const square = this._square();
    const frameRatio = !square && this._croppable() && this._kind === 'image' ? this._ratio() : null;
    const cropRaw = this._effCropRaw(); // v0.113.0: no crop CSS in focal mode
    const crop = square
      ? (this._croppable() && this._kind === 'image' && cropRaw ? parseCrop(cropRaw)?.crop : null)
      : (frameRatio && cropRaw ? parseCrop(cropRaw)?.crop : null);
    let vars = null;
    let viewRatio = 0;
    if (crop) {
      const a = this._asset;
      const known = !!(a && posInt(a.width) && posInt(a.height));
      const W = known ? a.width : img.naturalWidth;
      const H = known ? a.height : img.naturalHeight;
      if (square) {
        viewRatio = W > 0 && H > 0 && crop.width > 0 && crop.height > 0 ? (crop.width * W) / (crop.height * H) : 0;
        vars = viewRatio > 0 ? cropPreviewVars(crop, { W, H, frameRatio: viewRatio }) : null;
      } else {
        vars = cropPreviewVars(crop, { W, H, frameRatio: frameRatio.w / frameRatio.h });
      }
      if (!known && !(W > 0 && H > 0) && !LOAD_BOUND.has(img)) {
        LOAD_BOUND.add(img); // once per <img>: recompute when it has decoded
        img.addEventListener('load', () => { if (this._part('img') === img) this._syncCropPreview(); }, { once: true });
      }
    }
    if (!vars) { this._clearCropPreview(); return; }
    const vals = [vars.x, vars.y, vars.w, vars.h];
    if (square) {
      let view = this._part('view');
      if (!view) {
        view = document.createElement('span');
        view.className = 'td-media-field__view';
        img.replaceWith(view);
        view.appendChild(img);
      }
      view.style.setProperty('--_td-mf-view-w', String(Math.min(1, viewRatio)));
      view.style.setProperty('--_td-mf-view-h', String(Math.min(1, 1 / viewRatio)));
    } else {
      this._unwrapView();
    }
    CROP_VARS.forEach((v, i) => img.style.setProperty(v, String(vals[i])));
  }

  // --- Form ---

  /** @private FormData by hand (decision 24) + the restore state + validity */
  _syncForm() {
    const name = this.getAttribute('name');
    const usage = this.hasAttribute('usage');
    const entries = this._entries();
    if (!entries && usage && name && name.endsWith('[]')) {
      this._warnOnce('name[]', `td-media-field: usage + name "${name}" ending in [] would mis-group name[id] / name[alt] / name[crop] — not submitted.`);
    }
    let fd = null;
    if (entries) {
      fd = new FormData();
      for (const [k, v] of entries) fd.append(k, v);
    }
    // review SEC-1: the restore state carries no preview URL / server label (re-fetched with adapter.get on restore)
    this._setFormValue(fd, encodeState({ id: this._value, alt: this._alt, cropRaw: this._cropRaw, focalRaw: this._focalRaw }));
    // v0.113.0: the restore state keeps the stored crop (unused in focal mode, back on a switch to box); FormData uses _effCropRaw
    if (this.hasAttribute('required') && !this._value) {
      const kind = this._kinds()[0];
      this._setValidity({ valueMissing: true },
        this._label('required', { kind: this._label(`kinds.${kind}`) || kind }), this._part('open') || undefined);
    } else {
      this._setValidity({});
    }
  }

  /** @private the FormData entries (decision 24; v0.35 decision 29: + `name[focal]` with `focal-point`) */
  _entries() {
    return fieldEntries(this.getAttribute('name'), { id: this._value, alt: this._alt, cropRaw: this._effCropRaw(), focalRaw: this._focalRaw },
      this.hasAttribute('usage'), { focal: this._focalOn() });
  }

  _captureDefaults() {
    this._defaults = this._stateFromAttrs();
  }

  _restoreDefaults() {
    this._applyLive({ ...(this._defaults || this._stateFromAttrs()), asset: null }, { lazy: this.isConnected });
  }

  /**
   * @protected formStateRestoreCallback (review SEC-1): only a v1 state of id / alt / crop; the preview starts empty and
   * is fetched with adapter.get(id) under the current session (latest wins). No adapter yet → fetched once one appears
   * (field.adapter / pickerOptions / TdMediaPicker.configureDefaults).
   */
  _restoreState(state) {
    if (typeof state !== 'string') return;
    const s = decodeState(state);
    if (!s) return;
    this._applyLive({
      id: s.id, src: '', previewAlt: '', kind: this._kinds()[0], alt: s.alt, cropRaw: s.cropRaw, focalRaw: s.focalRaw, asset: null,
    }, { lazy: true });
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (this._helperAttr(name, oldVal, newVal)) return; // v0.54.0: helper-text in place (TdFormElement)
    if (oldVal === newVal || !this._initialized) {
      super.attributeChangedCallback(name, oldVal, newVal);
      return;
    }
    switch (name) {
      case 'name':
        this._syncForm();
        return;
      case 'value': {
        const s = this._stateFromAttrs();
        if (s.id === this._value) return;
        this._applyLive({ ...s, alt: this._alt }, { lazy: true });
        return;
      }
      case 'preview-src':
      case 'preview-alt':
      case 'kind': {
        const s = this._stateFromAttrs();
        this._applyLive({
          id: this._value, src: s.src, previewAlt: s.previewAlt, kind: s.kind, alt: this._alt, cropRaw: this._cropRaw, focalRaw: this._focalRaw, asset: null,
        });
        return;
      }
      case 'alt': {
        this._alt = cap(newVal ?? '');
        const alt = this._part('alt');
        if (alt && alt.value !== this._alt) alt.value = this._alt;
        this._syncForm();
        return;
      }
      case 'crop':
        this._cropRaw = this._cropFromAttr();
        this._syncCropPreview();
        this._syncForm();
        return;
      case 'focal':
        this._focalRaw = this._focalFromAttr();
        this._syncForm();
        return;
      case 'crop-mode':
        // v0.113.0: focal <-> box / pan changes the button label, the implied focal entry, the crop preview and FormData
        this._update();
        return;
      case 'crop-ratio':
      case 'crop-shape':
      case 'focal-optional': // v0.119.0
      case 'crop-presets':
      case 'focal-previews': // v0.144.0
      case 'crop-ratio-label':
      case 'crop-output':
      case 'required-ratio': // v0.161.0
        return; // read when the picker / crop dialog opens
      case 'preview-fit':
        return; // CSS only
      case 'preview-shape':
        this._syncCropPreview(); // CSS switches the shape; the crop view wrapper follows the mode
        return;
      default:
        super.attributeChangedCallback(name, oldVal, newVal);
    }
  }

  // --- Behaviour ---

  /** @private */
  _emit(type, derivedFrom = '') {
    const selection = this.selection;
    // v0.119.0 (QĐ4): provenance lives only in this event detail, never as field state
    if (derivedFrom && selection[0]) selection[0].usage.derivedFromAssetId = derivedFrom;
    this.emit(type, { value: this._value, selection });
  }

  /** @private decision 26: one picker at a time, result applied only while the field is still on the page */
  _openPicker(trigger) {
    if (this._picking || this._effectiveDisabled) return;
    // K-DCMS-15: the host may take over (cancel → its own picker → setSelection(result, { emit: true })): nothing below
    // runs (no adapter lookup / warning, no busy lock, no TdMediaPicker.open) when it calls preventDefault()
    if (!this._beforePickerOpen()) return;
    const adapter = this._resolveAdapter();
    if (!adapter) {
      this._warnOnce('adapter', 'td-media-field: no media adapter (field.adapter, field.pickerOptions.adapter or '
        + 'TdMediaPicker.configureDefaults({ adapter })) — the picker was not opened.');
      return;
    }
    const opts = {
      ...(isAdapter(this._adapterProp) ? { adapter: this._adapterProp } : {}),
      ...(this._pickerOptions || {}),
      selection: { mode: 'single', initialIds: this._value ? [this._value] : [], kinds: this._kinds(),
        ...(this._requiredRatio() ? { aspectRatio: this._requiredRatio() } : {}) }, // v0.161.0: required-ratio only
      // v0.35 decision 28 (review R2 #7): ALWAYS the highest priority — a site's pickerOptions.crop / configureDefaults
      // ({ crop }) never opens the crop step for a field that is not croppable
      crop: !this._croppable() ? { enabled: false }
        : this._focalMode()
          // v0.113.0 (QĐ4a / QĐ3b): the focal step, starting from the field's current focal point
          ? { enabled: true, mode: 'focal', allowFocalPoint: true, ...(this._focalPoint() ? { focalPoint: this._focalPoint() } : {}),
            ...(this._focalOptional() ? { focalPointOptional: true } : {}) } // v0.120.0 (QĐ7c)
          : {
            enabled: true, aspectRatio: this._cropRatio(), allowFocalPoint: this._focalOn(),
            // v0.75.0: only a non-default value is passed (absent attributes ⇒ the exact 0.74 `crop` object)
            ...(parseCropMode(this.getAttribute('crop-mode')) === 'pan' ? { mode: 'pan' } : {}),
            ...(parseCropShape(this.getAttribute('crop-shape')) === 'circle' ? { shape: 'circle' } : {}),
            // v0.129.0: `crop-always` keeps the crop step for an asset that already has the locked ratio
            ...(this.hasAttribute('crop-always') ? { skipWhenMatching: false } : {}),
            // v0.119.0 (QĐ1): the stored crop / focal of the current value (the picker seeds only that asset)
            ...this._storedCrop(),
            ...this._cropExtras(), // v0.119.0 (QĐ2 / QĐ3)
            ...(this._derivedOutput() ? { output: 'new-asset' } : {}), // v0.119.0 (QĐ4)
          },
    };
    // v0.146.0: `focal-previews` (focal field only) reaches the picker's focal step and always wins over
    // pickerOptions.focalPreviews — present but invalid / empty → [] (no strip); absent → pickerOptions untouched
    if (this._croppable() && this._focalMode() && this.hasAttribute('focal-previews')) opts.focalPreviews = this._focalPreviews() || [];
    if (this._croppable() && this._focalMode()) this._derivedOutput(); // v0.119.0: focal + new-asset → its one warning
    const label = this.getAttribute('label');
    if (label) opts.title = label;
    opts.themeRoot = this; // v0.42.0 (ADR 0020): the picker follows the field's theme scope
    this._picking = true;
    const gen = ++this._pickGen;
    const prov = this._prov(); // review R1 #2: the asset of the outcome comes from THIS source
    let p;
    const hosts = () => [...document.body.children].filter((n) => n.localName === 'td-media-picker');
    const before = new Set(hosts());
    try {
      p = Promise.resolve(TdMediaPicker.open(opts));
      // review R2 path 2: the picker host this open() mounted (so a source change can close it)
      const host = hosts().find((n) => !before.has(n)) || null;
      if (gen === this._pickGen && this._provMatches(prov) && this.isConnected) this._pickerHost = host;
      else {
        // review R3 #2: app code run synchronously inside open() (adapter list() / get() → configureDefaults, an
        // adapter swap, removal) already invalidated this picker before its host was known: close it now
        try { if (host && host.isConnected) host.close('programmatic'); } catch { /* ignore */ }
        if (gen === this._pickGen) { this._pickGen += 1; this._picking = false; }
      }
    } catch (err) {
      p = Promise.reject(err);
    }
    p.then((outcome) => {
      if (gen !== this._pickGen) return;
      this._picking = false;
      this._pickerHost = null;
      if (!this._provMatches(prov)) return; // review R2 path 2: a stale source never commits
      if (this.isConnected) this._onOutcome(outcome, trigger, prov);
    }, (err) => {
      if (gen !== this._pickGen) return;
      this._picking = false;
      // review SEC-2: never the raw error object (it may carry adapter data); the name only
      console.warn(`td-media-field: the media picker failed (${err && typeof err.name === 'string' ? err.name : 'error'})`);
    });
  }

  /**
   * @private K-DCMS-15: fire the cancelable `before-picker-open` (sync, bubbles, composed) with a frozen
   * `{ value, selection }` snapshot. @returns {boolean} false when a listener cancelled it
   */
  _beforePickerOpen() {
    const selection = this.selection.map((s) => Object.freeze({ ...s, usage: Object.freeze({ ...s.usage }) }));
    const ev = new CustomEvent('before-picker-open', {
      bubbles: true, composed: true, cancelable: true,
      detail: Object.freeze({ value: this._value, selection: Object.freeze(selection) }),
    });
    this.dispatchEvent(ev);
    return !ev.defaultPrevented;
  }

  /**
   * @private review R3 #1: the one way to drop the field's picker — bump the generation (its outcome is ignored), release
   * the double-open lock, close the host programmatically (no interactive picker of an old source / a removed field).
   */
  _cancelPicker() {
    this._pickGen += 1;
    this._picking = false;
    const host = this._pickerHost;
    this._pickerHost = null;
    try { if (host && host.isConnected && typeof host.close === 'function') host.close('programmatic'); } catch { /* ignore */ }
  }

  /** @private */
  _onOutcome(outcome, trigger, prov = null) {
    if (!outcome || outcome.status !== 'selected' || !Array.isArray(outcome.selection)) return;
    const sel = outcome.selection[0];
    if (!sel || typeof sel.assetId !== 'string' || !sel.assetId) return;
    const asset = normalizeAsset(sel.asset, { safeUrl: (u) => safeMediaUrl(u) });
    const preview = this._previewOf(asset);
    if (!asset) preview.kind = this._kind;
    const croppable = this._croppable();
    const focalOn = this._focalOn();
    const focalMode = this._focalMode();
    // table 28b: the crop step's result (croppable only); the UI path → serializeCrop / serializeFocal
    // v0.113.0 (QĐ4b): focal mode → a picker result never sets a crop
    const cropRaw = croppable && !focalMode ? serializeCrop(sel.usage?.crop?.normalized) : null;
    const focalRaw = croppable && focalOn ? serializeFocal(sel.usage?.focalPoint) : null;
    if (sel.assetId === this._value) {
      if (!croppable) {
        // v0.34: same asset → refresh what is shown, nothing changed for the form → no event
        this._applyLive({ id: this._value, ...preview, alt: this._alt, cropRaw: this._cropRaw, focalRaw: this._focalRaw, asset, assetProv: prov, previewProv: prov });
        return;
      }
      // croppable: refresh the asset / preview AND apply the crop step's crop + focal; numbers equal (± 1e-6) → the
      // original strings are kept byte-identical, no event
      const cropSame = focalMode || sameNums(cropForCompare(this._cropRaw ? parseCrop(this._cropRaw)?.crop : null),
        cropForCompare(cropRaw ? parseCrop(cropRaw).crop : null), CROP_KEYS);
      const focalSame = !focalOn
        || sameNums(this._focalRaw ? parseFocal(this._focalRaw)?.focal : null, focalRaw ? parseFocal(focalRaw).focal : null, ['x', 'y']);
      this._applyLive({
        id: this._value, ...preview, alt: this._alt,
        cropRaw: cropSame ? this._cropRaw : cropRaw,
        focalRaw: focalSame ? this._focalRaw : focalRaw,
        asset,
        assetProv: prov,
        previewProv: prov,
      });
      if (cropSame && focalSame) return;
      this._emit('input');
      this._emit('change');
      return;
    }
    // v0.119.0 (QĐ4): a crop derivative of the CURRENT value keeps the alt being edited
    const derivedFrom = typeof sel.usage?.derivedFromAssetId === 'string' ? sel.usage.derivedFromAssetId : '';
    const altText = derivedFrom && derivedFrom === this._value ? this._alt
      : typeof sel.usage?.altText === 'string' ? sel.usage.altText : (asset?.defaultAltText ?? '');
    this._applyLive({ id: sel.assetId, ...preview, alt: cap(altText), cropRaw, focalRaw, asset, assetProv: prov, previewProv: prov });
    this._emit('input', derivedFrom);
    this._emit('change', derivedFrom);
    if (trigger && (!trigger.isConnected || trigger.closest('[hidden]')) && this.contains(this.ownerDocument.activeElement) === false) {
      this._part('open')?.focus({ preventScroll: true });
    }
  }

  /** @private "Gỡ": empty value, alt and crop; focus back to the open button */
  _remove() {
    if (this._effectiveDisabled || !this._value) return;
    this._applyLive({ id: '', src: '', previewAlt: '', kind: this._kinds()[0], alt: '', cropRaw: null, focalRaw: null, asset: null });
    this._emit('input');
    this._emit('change');
    this._part('open')?.focus();
  }

  /** @private abort the running "Cắt ảnh" flow (source get / dialog) and release the double-open lock */
  _abortCrop() {
    if (!this._cropCtrl) return;
    const ctrl = this._cropCtrl;
    this._cropCtrl = null;
    this._cropReq.abort();
    ctrl.abort();
    this._pickGen += 1;
    this._picking = false;
    this._part('crop')?.removeAttribute('aria-busy');
  }

  /** @private the crop source error (text only: the adapter's `userMessage` or the label) in the status region */
  _setCropStatus(text) {
    this._cropStatus = text;
    const status = this._part('status');
    if (status && status.textContent !== text) status.textContent = text;
  }

  /**
   * @private decision 28a: the un-cropped source of the crop dialog. Adapter → `this._asset` with `width/height`, else
   * `adapter.get(value)` (latest wins, aborted by a value / source change or disconnect; `aria-busy` on the button) →
   * `urls.preview` + `width/height` (never `preview-src`); a failed get → no dialog, the error as text. No adapter →
   * `preview-src`, no natural size (no `pixels`).
   * @param {HTMLElement} btn
   * @param {number} gen
   * @returns {Promise<{ src: string, naturalWidth?: number, naturalHeight?: number } | null>} null → no dialog
   */
  async _cropSource(btn, gen) {
    const adapter = this._resolveAdapter();
    // review R2 path 1: no adapter → ONLY an attribute / programmatic preview-src, never one an adapter produced
    if (!adapter) return this._previewSrc && !this._previewProv ? { src: this._previewSrc } : null;
    const id = this._value;
    let asset = this._asset;
    if (!(asset && asset.id === id && posInt(asset.width) && posInt(asset.height) && this._provMatches(this._assetProv))) {
      const context = this._resolveContext();
      const srcGen = this._srcGen || 0;
      btn.setAttribute('aria-busy', 'true');
      const r = await this._cropReq.run((signal) => adapter.get(id, { context, signal }));
      if (gen !== this._pickGen) return null; // aborted (value / source change, disconnect): the lock is already released
      this._part('crop')?.removeAttribute('aria-busy');
      if (r.stale || id !== this._value || srcGen !== (this._srcGen || 0) || adapter !== this._resolveAdapter()
        || !Object.is(context, this._resolveContext())) return null;
      if (r.error) {
        const err = normalizeError(r.error, null, { operation: 'td-media-field crop get' }); // operation + code only
        if (err) this._setCropStatus(err.userMessage || this._label('cropError'));
        return null;
      }
      asset = normalizeAsset(r.value, { safeUrl: (u) => safeMediaUrl(u) });
      if (!asset || asset.id !== id) {
        this._setCropStatus(this._label('cropError'));
        return null;
      }
      // v0.119.0 review: in new-asset mode the fetched source stays local to the crop (nothing is installed until the
      // derivative is approved); otherwise the fresh asset is the field's too (preview, name), as before
      // (only when a derivative will really run: new-asset + box / pan + the adapter has createCropDerivative)
      if (!(this._derivedOutput() && typeof /** @type {any} */ (adapter).createCropDerivative === 'function')) {
      const p = this._previewOf(asset);
      Object.assign(this, { _previewSrc: p.src, _previewAlt: p.previewAlt, _kind: p.kind, _asset: asset,
        _assetProv: { adapter, context, gen: srcGen }, _previewProv: { adapter, context, gen: srcGen } });
      this._update();
      }
      if (asset.kind !== 'image') return null;
    }
    const src = safeSrc(asset.urls?.preview);
    if (!src) {
      this._setCropStatus(this._label('cropError'));
      return null;
    }
    const nw = posInt(asset.width);
    const nh = posInt(asset.height);
    return nw && nh ? { src, naturalWidth: nw, naturalHeight: nh } : { src };
  }

  /**
   * @private decision 28: "Cắt ảnh" → the crop dialog from the current crop / focal (shares the picker's double-open
   * lock). "Áp dụng" + changed → state FIRST (serializeCrop / serializeFocal; whole image → null), then input + change,
   * focus back to the button; unchanged / "Huỷ" → nothing (the original strings kept byte-identical).
   * @param {HTMLElement} btn
   */
  async _openCrop(btn) {
    if (this._picking || this._effectiveDisabled || !this._croppable() || !this._cropBtnShown()) return;
    this._picking = true;
    const gen = ++this._pickGen;
    const ctrl = new AbortController();
    this._cropCtrl = ctrl;
    this._setCropStatus('');
    const release = () => {
      if (gen !== this._pickGen) return false;
      this._picking = false;
      this._cropCtrl = null;
      return true;
    };
    let source;
    try {
      source = await this._cropSource(btn, gen);
    } catch {
      source = null;
    }
    if (gen !== this._pickGen) return;
    if (!source) { release(); return; }
    const focalOn = this._focalOn();
    const focalMode = this._focalMode();
    const opener = this._part('crop') || btn;
    // v0.119.0 (QĐ4): `crop-output="new-asset"` — the site cuts it (the field's adapter resolution); else metadata
    const sourceId = this._value;
    const prov = this._prov();
    let adapter = null;
    if (this._derivedOutput()) {
      const a = this._resolveAdapter();
      if (a && typeof /** @type {any} */ (a).createCropDerivative === 'function') adapter = a;
      else this._warnOnce('crop-output', "td-media-field: crop-output=\"new-asset\" needs adapter.createCropDerivative() — using metadata.");
    }
    /** @type {import('../utils/media-picker-core.js').MediaAsset|null} the derivative the whole gate approved */
    let derived = null;
    const onApply = (res, { signal }) => {
      // v0.128.0: the whole image with no focal point keeps the SOURCE (metadata path below) — no duplicate derivative
      if (!res.crop && !res.focalPoint) return { ok: true };
      const normalize = (raw) => normalizeAsset(raw, { safeUrl: (u) => safeMediaUrl(u) });
      return runCropDerivative(adapter, cropDerivativePayload(sourceId, res, signal),
        { normalize, error: this._label('cropDerivativeError') }).then((d) => {
        if (!d.ok) return d;
        if (signal.aborted) return { ok: false, aborted: true };
        const hookRaw = this._pickerOptions?.beforeApply ?? TdMediaPicker.defaults?.beforeApply;
        const hook = typeof hookRaw === 'function' ? hookRaw : null;
        const selection = [{ assetId: d.asset.id, asset: d.asset,
          usage: { altText: this._alt, crop: null, focalPoint: null, derivedFromAssetId: sourceId } }];
        const approve = () => { derived = d.asset; return { ok: true }; };
        if (!hook) return approve();
        const L = TdMediaPicker.labels;
        return runBeforeApply(hook, selection, signal, { rejected: String(L.applyRejected), failed: String(L.applyFailed) })
          .then((r) => (r.ok ? approve() : r));
      });
    };
    const common = { ...source, themeRoot: this /* v0.42.0 (ADR 0020) */, alt: this._alt || this._previewAlt, nested: false, signal: ctrl.signal, opener };
    let dialogOpts;
    if (focalMode) {
      // v0.113.0 (QĐ3b / QĐ4b): no frame, no ratio, no crop in; the current focal point is the start
      dialogOpts = {
        ...common, mode: 'focal', aspectRatio: null, shape: 'rect', crop: null, focalPoint: this._focalPoint(),
        allowFocalPoint: true, title: this._label('focalTitle'),
        ...(this._focalOptional() ? { focalPointOptional: true } : {}), // v0.120.0 (QĐ7d)
        ...(this._focalPreviews() ? { focalPreviews: this._focalPreviews() } : {}), // v0.144.0
      };
    } else {
      const crop = this._cropRaw ? parseCrop(this._cropRaw)?.crop ?? null : null;
      const focal = focalOn && this._focalRaw ? parseFocal(this._focalRaw)?.focal ?? null : null;
      dialogOpts = {
        ...common,
        aspectRatio: this._cropRatio(),
        mode: parseCropMode(this.getAttribute('crop-mode')), // v0.75.0: `pan` only reaches the cropper
        shape: parseCropShape(this.getAttribute('crop-shape')),
        crop: crop ? { ...crop } : null,
        focalPoint: focal ? { ...focal } : null,
        allowFocalPoint: focalOn,
        title: this._label('crop'), // the dialog appends " · {ratio}" itself when the ratio is locked
        ...this._cropExtras(), // v0.119.0 (QĐ2 / QĐ3)
        ...(adapter ? { onApply, busyMessage: this._label('cropDerivativeBusy') } : {}), // v0.119.0 (QĐ4)
      };
    }
    let res;
    try {
      res = await openCropDialog(dialogOpts);
    } catch (err) {
      if (release()) console.warn(`td-media-field: the crop dialog failed (${err && typeof err.name === 'string' ? err.name : 'error'})`);
      return;
    }
    if (!release() || !this.isConnected) return;
    if (derived) {
      // v0.119.0 (QĐ4): commit ONCE — the derived asset is the value, the crop / focal usage cleared, one input + change
      if (!res || res.status !== 'applied' || this._value !== sourceId || !this._provMatches(prov)) return;
      const asset = derived;
      this._applyLive({ id: asset.id, ...this._previewOf(asset), alt: this._alt, cropRaw: null, focalRaw: null, asset,
        assetProv: prov, previewProv: prov });
      this._emit('input', sourceId);
      this._emit('change', sourceId);
      this._part('crop')?.focus({ preventScroll: true });
      return;
    }
    if (!res || res.status !== 'applied' || !res.changed) return;
    // v0.113.0 (QĐ4b): a focal-mode result never sets the crop (the stored one stays, unused)
    const cropRaw = focalMode ? this._cropRaw : res.crop ? serializeCrop(res.crop.normalized) : null;
    const focalRaw = focalOn ? (res.focalPoint ? serializeFocal(res.focalPoint) : null) : this._focalRaw;
    this._cropRaw = cropRaw;
    this._focalRaw = focalRaw;
    this._syncCropPreview();
    this._syncForm();
    this._emit('input');
    this._emit('change');
    this._part('crop')?.focus({ preventScroll: true });
  }

  /** @private */
  _warnOnce(key, msg) {
    if (this._warned.has(key)) return;
    this._warned.add(key);
    console.warn(msg);
  }

  // --- SSR (ADR 0012, contract media-field@2) ---

  /**
   * Marker `media-field@2` + exactly render()'s tree (+ the no-JS hidden inputs / alt name agreeing with the state) →
   * adopt in place. Anything else → safe render now, keeping the alt being typed + the focused control.
   * @returns {boolean}
   */
  canHydrate() {
    this._initLive();
    const m = ssrMarker(this);
    if (!m || m.name !== 'media-field') return false;
    if (m.schema === 2 && this._ssrGate(true)) return true;
    const slots = this.querySelectorAll(':scope > div.td-media-field__usage > input.td-media-field__alt');
    const active = this.ownerDocument.activeElement;
    this._ssrRestore = {
      alt: slots.length === 1 && this.hasAttribute('usage') && !this._earlyProps?.has('alt') ? cap(slots[0].value) : null,
      role: active && active !== this && this.contains(active) ? this._roleOf(active) : null,
    };
    this._ssrFreshRender = true;
    return false;
  }

  /** Re-connect: re-bind in place while the markup is still render()'s of the live state (else safe render + restore). */
  canRebind() {
    if (this._ssrGate(false)) return true;
    this._ssrRestore = { alt: null, role: this._focusRole };
    this._ssrFreshRender = true;
    return false;
  }

  hydrateExisting() {
    const alt = this._part('alt');
    if (alt) {
      if (!this._earlyProps?.has('alt')) this._alt = cap(alt.value); // live native state > attribute
      alt.value = this._alt; // dirty: removing the value attribute below changes nothing
    }
    this._errorNote = [...this.children].find(ssrIsErrorNote) || null;
    this._syncForm(); // ElementInternals FIRST…
    for (const h of this._ssrHidden()) h.remove(); // …then the no-JS parts: FormData has ONE set of entries
    if (alt) {
      alt.removeAttribute('name');
      alt.removeAttribute('value');
    }
  }

  /** @protected after a refused / tampered markup was replaced: the alt being typed + the focus */
  _restoreSsrState(s) {
    if (s.alt != null) {
      this._alt = s.alt;
      const alt = this._part('alt');
      if (alt) alt.value = s.alt;
      this._syncForm();
    }
    if (s.role) this._part(s.role)?.focus({ preventScroll: true });
  }

  /** @private the no-JS hidden inputs (direct children) */
  _ssrHidden() {
    return [...this.children].filter((n) => n.localName === 'input' && (n.getAttribute('type') || '').toLowerCase() === 'hidden');
  }

  /**
   * @private The strict gate shared by adoption (`first`) and re-bind: host children = render()'s (each part compared
   * attribute by attribute, text exactly; icon slots by their attributes), plus — first only — the no-JS hidden inputs
   * and the alt `name` / `value` matching the form shape of the state.
   * @param {boolean} first
   */
  _ssrGate(first) {
    const nodes = ssrContentNodes(this);
    if (nodes.some((n) => n.nodeType !== 1)) return false;
    const hidden = first ? this._ssrHidden() : [];
    const rest = nodes.filter((n) => !hidden.includes(n));
    const entries = this._entries();
    if (first && !this._ssrHiddenOk(hidden, entries)) return false;
    const tpl = document.createElement('template');
    // first: render() as PHP prints it ("Cắt ảnh" shown from preview-src only — the adapter is applied after adoption)
    this._ssrRender = first;
    try {
      tpl.innerHTML = this.render();
    } finally {
      this._ssrRender = false;
    }
    const want = [...tpl.content.children];
    if (rest.length !== want.length) return false;
    return want.every((w, i) => {
      const live = rest[i];
      if (live.localName !== w.localName || live.namespaceURI !== w.namespaceURI) return false;
      if (w.classList.contains('td-media-field__usage')) return this._ssrUsageOk(live, w, first, entries);
      return ssrSamePart(live, w);
    });
  }

  /**
   * @private reference: one value input; usage: value (`name[id]`) + crop (`name[crop]`) + v0.35 focal (`name[focal]`,
   * with `focal-point`); none when not submitted
   */
  _ssrHiddenOk(hidden, entries) {
    const expect = (entries || []).filter(([k]) => !(this.hasAttribute('usage') && k.endsWith('[alt]')));
    if (hidden.length !== expect.length) return false;
    return hidden.every((h, i) => ssrClassKey(h) === HIDDEN_CLASSES[i]
      && [...h.attributes].every((a) => HIDDEN_ATTRS.includes(a.name))
      && h.getAttribute('name') === expect[i][0] && (h.getAttribute('value') ?? '') === expect[i][1]
      && h.hasAttribute('disabled') === this.hasAttribute('disabled'));
  }

  /** @private the alt block: label exact, the input = render()'s attributes (+ first: the no-JS name / value) */
  _ssrUsageOk(live, want, first, entries) {
    if (!ssrSameAttrs(live, want)) return false;
    const have = ssrContentNodes(live);
    const need = [...want.children];
    if (have.length !== 2 || have.some((n) => n.nodeType !== 1) || !ssrSamePart(have[0], need[0])) return false;
    const input = have[1];
    const w = need[1];
    if (input.localName !== 'input') return false;
    for (const a of input.attributes) {
      if (w.hasAttribute(a.name)) {
        if (a.name === 'class' ? ssrClassKey(input) !== ssrClassKey(w) : a.value !== w.getAttribute(a.name)) return false;
      } else if (!(first && (a.name === 'name' || a.name === 'value'))) {
        return false;
      }
    }
    if ([...w.attributes].some((a) => !input.hasAttribute(a.name))) return false;
    if (!first) return true;
    const altName = entries ? entries.find(([k]) => k.endsWith('[alt]'))?.[0] : undefined;
    return altName ? input.getAttribute('name') === altName : !input.hasAttribute('name');
  }
}

if (!customElements.get('td-media-field')) {
  customElements.define('td-media-field', TdMediaField);
}
