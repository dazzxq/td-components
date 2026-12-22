/**
 * Image editor dialog — v0.161.0 (media picker "Sửa ảnh", plan decisions 2 / 6 / 7 / 8, ADR 0060). INTERNAL: not a
 * custom element, not exported from the package entry; td-media-picker opens it (nested) from the detail panel.
 *
 * It never makes pixels (ADR 0015 kept; static guard in src/utils/image-edit-geometry.test.js): the stage is the shared
 * `<td-cropper>` with its INTERNAL orientation hook (`_setOrientation`: the source image turned / mirrored by one CSS
 * transform, the crop kept in source space) and the adjustments are a CSS `filter` (brightness / contrast / saturate)
 * driven by CSSOM custom properties on the root — visual guidance only. "Lưu thành ảnh mới" hands the normalised recipe
 * (`normalizeEdits`: rotate → flip → crop in the oriented image → adjustments) to `onSave`; the server makes the image.
 *
 * Shell = the crop dialog's (`openDialogLayer` + the td-modal DOM / cropper.css `.td-crop-dialog` sizing: lg box from
 * 720 px, full viewport below 720 and when short), nested over the picker. One dialog at a time (it also refuses while a
 * crop dialog is open — `cropDialogOpen()`). Escape / × / "Huỷ" = cancel; with unsaved edits (or a save running) the
 * caller's `confirmDiscard()` decides first. `signal` abort = owner teardown (closed + removed at once, no confirm).
 *
 * DOM:
 *   <div class="td-modal td-modal--lg td-crop-dialog td-crop-dialog--nested td-image-edit" data-state data-tool="crop|orient|adjust" [data-compare]>
 *     <div class="td-modal__backdrop" aria-hidden="true"></div>
 *     <div class="td-modal__dialog td-glass-surface … td-crop-dialog__dialog td-image-edit__dialog" role="dialog" aria-modal="true" aria-labelledby tabindex="-1">
 *       <div class="td-modal__header"><h2 class="td-modal__title">Sửa ảnh</h2><button class="td-modal__close"></div>
 *       <div class="td-modal__body td-crop-dialog__body td-image-edit__body">
 *         <div class="td-image-edit__bar"><div class="td-image-edit__tools" role="group">button.td-image-edit__tool[aria-pressed][data-tool] ×3</div>
 *           button.td-image-edit__compare[aria-pressed]</div>
 *         <td-cropper class="td-crop-dialog__cropper td-image-edit__cropper">   (its toolbar shown in the crop tool only)
 *         <div class="td-image-edit__panel" data-panel="orient" role="group" hidden> button.td-image-edit__rotate-left / __rotate-right / __flip-h[aria-pressed] / __flip-v[aria-pressed]
 *         <div class="td-image-edit__panel" data-panel="adjust" role="group" hidden> div.td-image-edit__adjust[data-key] (label + td-slider.td-image-edit__slider + button.td-image-edit__reset) ×3 · button.td-image-edit__reset-all
 *       </div>
 *       <div class="td-modal__footer td-crop-dialog__footer">[p.td-crop-dialog__message] button.td-crop-dialog__cancel · button.td-crop-dialog__confirm.td-image-edit__save</div>
 *     </div>
 *   </div>
 *
 * @module feedback/image-edit-dialog
 */
import { openDialogLayer } from './dialog-layer.js';
import { LAYERS } from '../utils/layers.js';
import { mqBelow, MQ_SHORT, matches } from '../utils/breakpoints-internal.js';
import { fillIconSlots } from '../icons/icon-runtime.js';
import '../icons/uses/image-edit-dialog.js';
import { TdCropper } from '../form/td-cropper.js';
import '../form/td-slider.js';
import { cropChanged } from '../utils/crop-geometry.js';
import { cropRatioInRange } from '../utils/media-field-model.js';
import { setButtonBusy } from '../form/button-busy.js';
import { ratioLabel, cropDialogOpen } from './crop-dialog.js';
import {
  normalizeEdits, isNeutralEdits, editOutputSize, sourceToOriented, sliderToFactor, SLIDER_MIN, SLIDER_MAX,
} from '../utils/image-edit-geometry.js';

/** = cropper.css `@media (max-width: 719.98px), (max-height: 500px)`: the dialog is full viewport */
const FULL_MQ = `${mqBelow('md')}, ${MQ_SHORT}`;
/** decision 6: the editor's crop presets after the caller's ratio (Tự do first) */
const RATIOS = [1, 4 / 3, 3 / 2, 16 / 9];
const ADJUST = /** @type {const} */ (['brightness', 'contrast', 'saturation']);
const TOOLS = /** @type {const} */ (['crop', 'orient', 'adjust']);

/** Default texts — the picker passes its own (`TdMediaPicker.labels` / `messages`) for every key. */
export const IMAGE_EDIT_LABELS = Object.freeze({
  editImage: 'Sửa ảnh',
  editSave: 'Lưu thành ảnh mới',
  editCancel: 'Huỷ',
  editTools: 'Công cụ sửa ảnh',
  editCrop: 'Cắt',
  editOrient: 'Xoay/Lật',
  editAdjust: 'Điều chỉnh',
  rotateLeft: 'Xoay trái 90°',
  rotateRight: 'Xoay phải 90°',
  flipH: 'Lật ngang',
  flipV: 'Lật dọc',
  brightness: 'Độ sáng',
  contrast: 'Tương phản',
  saturation: 'Độ bão hoà',
  reset: 'Đặt lại',
  resetAll: 'Đặt lại tất cả',
  compare: 'Ảnh gốc',
  busy: 'Đang tạo ảnh mới…',
});

/** @type {{ root: HTMLElement }|null} the open editor (one at a time) */
let current = null;
let seq = 0;

/** v0.161.0: is an image editor open? (td-media-picker's guard) */
export const imageEditOpen = () => !!current;

const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const sizeAttr = (v) => (fin(v) && v >= 1 && v <= 100000 && Number.isInteger(v) ? String(v) : null);

/**
 * @typedef {{ status: 'created', asset: object, edits: import('../utils/image-edit-geometry.js').ImageEdits }
 *   | { status: 'cancelled' }} ImageEditResult
 */

/**
 * Open the image editor.
 * @param {object} o
 * @param {string} o.src the WHOLE image (safeMediaUrl inside td-cropper; refused ⇒ error state, save disabled)
 * @param {string} [o.alt]
 * @param {number} [o.naturalWidth] source size (integers 1–100000, both or neither): output size + `minSize` live check
 * @param {number} [o.naturalHeight]
 * @param {number|null} [o.ratio] the caller's ratio (`selection.aspectRatio`, [0.01, 100]): first crop preset
 * @param {boolean} [o.startWithRatio] open with that preset selected ("Cắt thành {ratio}")
 * @param {{ width?: number, height?: number }|null} [o.minSize] output below it ⇒ save disabled + `minSizeMessage`
 * @param {string} [o.minSizeMessage]
 * @param {string} [o.minSizeUnknownMessage] with `minSize` and no known source size: save stays disabled with this text
 * @param {Partial<typeof IMAGE_EDIT_LABELS>} [o.labels]
 * @param {(edits: import('../utils/image-edit-geometry.js').ImageEdits, ctx: { signal: AbortSignal }) =>
 *   Promise<{ ok: true, asset: object } | { ok: false, aborted?: boolean, message?: string }>} o.onSave
 * @param {() => Promise<boolean>} [o.confirmDiscard] unsaved edits on cancel → true = discard (absent ⇒ discard)
 * @param {AbortSignal} [o.signal]
 * @param {HTMLElement|null} [o.opener]
 * @param {Element|null} [o.themeRoot]
 * @returns {Promise<ImageEditResult>} rejects only when an editor / crop dialog is already open
 */
export function openImageEditDialog(o) {
  if (current || cropDialogOpen()) return Promise.reject(new Error('td-image-edit: a dialog is already open'));
  const opts = o && typeof o === 'object' ? o : /** @type {any} */ ({});
  const signal = opts.signal;
  if (signal && signal.aborted) return Promise.resolve({ status: 'cancelled' });
  const L = { ...IMAGE_EDIT_LABELS };
  if (opts.labels && typeof opts.labels === 'object') {
    for (const k of Object.keys(IMAGE_EDIT_LABELS)) {
      const v = /** @type {any} */ (opts.labels)[k];
      if (typeof v === 'string' && v.trim()) /** @type {any} */ (L)[k] = v;
    }
  }
  const onSave = typeof opts.onSave === 'function' ? opts.onSave : null;
  const confirmDiscard = typeof opts.confirmDiscard === 'function' ? opts.confirmDiscard : null;
  const minSize = opts.minSize && typeof opts.minSize === 'object' ? opts.minSize : null;
  const nw = sizeAttr(opts.naturalWidth);
  const nh = sizeAttr(opts.naturalHeight);
  const known = !!(nw && nh);
  const callerRatio = cropRatioInRange(opts.ratio) ? /** @type {number} */ (opts.ratio) : null;
  const id = `td-image-edit-${++seq}`;

  /** @type {(r: ImageEditResult) => void} */
  let resolve = () => {};
  const promise = new Promise((r) => { resolve = r; });
  let done = false;
  let busy = false;
  let asking = false;
  let ready = false;
  /** @type {AbortController|null} */
  let gateCtrl = null;
  /** @type {ReturnType<typeof openDialogLayer>|null} */
  let handle = null;
  let size = { W: 0, H: 0 };
  const state = { tool: /** @type {typeof TOOLS[number]} */ ('crop'), rotate: 0, flipH: false, flipV: false,
    adj: { brightness: 0, contrast: 0, saturation: 0 }, compare: false };
  /** the edits when the image became ready (dirty = anything differs from it) */
  let initial = '';

  // --- shell (static markup only; every text through the DOM) ---
  const root = document.createElement('div');
  root.className = 'td-modal td-modal--lg td-crop-dialog td-crop-dialog--nested td-image-edit';
  root.setAttribute('data-state', 'opening');
  root.setAttribute('data-tool', 'crop');
  root.innerHTML = '<div class="td-modal__backdrop" aria-hidden="true"></div>'
    + '<div class="td-modal__dialog td-glass-surface td-glass-surface--strong td-glass-surface--lg td-crop-dialog__dialog td-image-edit__dialog"'
    + ' role="dialog" aria-modal="true" tabindex="-1">'
    + '<div class="td-modal__header"><h2 class="td-modal__title"></h2>'
    + '<button type="button" class="td-modal__close"><span class="td-modal__close-icon" data-td-icon="close" aria-hidden="true"></span></button></div>'
    + '<div class="td-modal__body td-crop-dialog__body td-image-edit__body">'
    + '<div class="td-image-edit__bar"><div class="td-image-edit__tools" role="group">'
    + TOOLS.map((t) => `<button type="button" class="td-image-edit__tool" data-tool="${t}" aria-pressed="false"></button>`).join('')
    + '</div><button type="button" class="td-btn td-btn--secondary td-btn--sm td-image-edit__compare" aria-pressed="false">'
    + '<span class="td-btn__icon" data-td-icon="eye" aria-hidden="true"></span><span class="td-btn__label"></span></button></div>'
    + '<div class="td-image-edit__panel" data-panel="orient" role="group" hidden>'
    + '<button type="button" class="td-btn td-btn--secondary td-btn--sm td-image-edit__rotate-left"><span class="td-btn__icon" data-td-icon="rotate-ccw" aria-hidden="true"></span><span class="td-btn__label"></span></button>'
    + '<button type="button" class="td-btn td-btn--secondary td-btn--sm td-image-edit__rotate-right"><span class="td-btn__icon" data-td-icon="rotate-cw" aria-hidden="true"></span><span class="td-btn__label"></span></button>'
    + '<button type="button" class="td-btn td-btn--secondary td-btn--sm td-image-edit__flip-h" aria-pressed="false"><span class="td-btn__icon" data-td-icon="move-horizontal" aria-hidden="true"></span><span class="td-btn__label"></span></button>'
    + '<button type="button" class="td-btn td-btn--secondary td-btn--sm td-image-edit__flip-v" aria-pressed="false"><span class="td-btn__icon td-image-edit__icon-v" data-td-icon="move-horizontal" aria-hidden="true"></span><span class="td-btn__label"></span></button>'
    + '</div>'
    + '<div class="td-image-edit__panel" data-panel="adjust" role="group" hidden>'
    + ADJUST.map((k) => `<div class="td-image-edit__adjust" data-key="${k}"><span class="td-image-edit__adjust-label"></span>`
      + `<td-slider class="td-image-edit__slider" size="sm" min="${SLIDER_MIN}" max="${SLIDER_MAX}" step="1" value="0" show-label></td-slider>`
      + '<button type="button" class="td-btn td-btn--plain td-btn--sm td-image-edit__reset"><span class="td-btn__label"></span></button></div>').join('')
    + '<button type="button" class="td-btn td-btn--secondary td-btn--sm td-image-edit__reset-all"><span class="td-btn__label"></span></button>'
    + '</div>'
    + '</div>'
    + '<div class="td-modal__footer td-crop-dialog__footer">'
    + '<button type="button" class="td-btn td-btn--secondary td-crop-dialog__cancel"><span class="td-btn__label"></span></button>'
    + '<button type="button" class="td-btn td-btn--primary td-crop-dialog__confirm td-image-edit__save" disabled><span class="td-btn__label"></span></button>'
    + '</div></div>';
  const q = (sel) => /** @type {HTMLElement} */ (root.querySelector(sel));
  const label = (el, text) => {
    const l = el.querySelector('.td-btn__label');
    if (l) l.textContent = text;
    else el.textContent = text;
  };
  const dialog = q('.td-image-edit__dialog');
  const title = q('.td-modal__title');
  title.id = `${id}-title`;
  title.textContent = L.editImage;
  dialog.setAttribute('aria-labelledby', title.id);
  const x = q('.td-modal__close');
  x.setAttribute('aria-label', L.editCancel);
  root.querySelector('.td-modal__backdrop').addEventListener('mousedown', (e) => e.preventDefault());
  const tools = q('.td-image-edit__tools');
  tools.setAttribute('aria-label', L.editTools);
  const toolBtns = /** @type {HTMLButtonElement[]} */ ([...tools.querySelectorAll('.td-image-edit__tool')]);
  for (const b of toolBtns) {
    b.textContent = { crop: L.editCrop, orient: L.editOrient, adjust: L.editAdjust }[/** @type {string} */ (b.getAttribute('data-tool'))];
  }
  const compareBtn = /** @type {HTMLButtonElement} */ (q('.td-image-edit__compare'));
  label(compareBtn, L.compare);
  const orientPanel = q('[data-panel="orient"]');
  orientPanel.setAttribute('aria-label', L.editOrient);
  const adjustPanel = q('[data-panel="adjust"]');
  adjustPanel.setAttribute('aria-label', L.editAdjust);
  const rotL = /** @type {HTMLButtonElement} */ (q('.td-image-edit__rotate-left'));
  const rotR = /** @type {HTMLButtonElement} */ (q('.td-image-edit__rotate-right'));
  const flipHBtn = /** @type {HTMLButtonElement} */ (q('.td-image-edit__flip-h'));
  const flipVBtn = /** @type {HTMLButtonElement} */ (q('.td-image-edit__flip-v'));
  label(rotL, L.rotateLeft);
  label(rotR, L.rotateRight);
  label(flipHBtn, L.flipH);
  label(flipVBtn, L.flipV);
  /** @type {Record<string, { slider: any, reset: HTMLButtonElement }>} */
  const adj = {};
  for (const row of /** @type {HTMLElement[]} */ ([...adjustPanel.querySelectorAll('.td-image-edit__adjust')])) {
    const k = /** @type {string} */ (row.getAttribute('data-key'));
    const lab = /** @type {HTMLElement} */ (row.querySelector('.td-image-edit__adjust-label'));
    lab.id = `${id}-${k}`;
    lab.textContent = /** @type {any} */ (L)[k];
    const slider = /** @type {any} */ (row.querySelector('td-slider'));
    slider.setAttribute('aria-label', /** @type {any} */ (L)[k]);
    const reset = /** @type {HTMLButtonElement} */ (row.querySelector('.td-image-edit__reset'));
    label(reset, L.reset);
    reset.setAttribute('aria-label', `${L.reset} ${/** @type {any} */ (L)[k]}`);
    adj[k] = { slider, reset };
  }
  const resetAll = /** @type {HTMLButtonElement} */ (q('.td-image-edit__reset-all'));
  label(resetAll, L.resetAll);
  const cancelBtn = /** @type {HTMLButtonElement} */ (q('.td-crop-dialog__cancel'));
  label(cancelBtn, L.editCancel);
  const saveBtn = /** @type {HTMLButtonElement} */ (q('.td-image-edit__save'));
  label(saveBtn, L.editSave);
  fillIconSlots(root);

  // --- the stage: td-cropper (box mode) with the caller's ratio first in its presets ---
  const cropper = /** @type {any} */ (document.createElement('td-cropper'));
  cropper.className = 'td-crop-dialog__cropper td-image-edit__cropper';
  if (known) {
    cropper.setAttribute('natural-width', nw);
    cropper.setAttribute('natural-height', nh);
  }
  if (typeof opts.alt === 'string' && opts.alt) cropper.setAttribute('alt', opts.alt);
  const freeLabel = (Array.isArray(TdCropper.presets) ? TdCropper.presets : []).find((p) => p && p.ratio == null && typeof p.label === 'string');
  const presets = [{ label: freeLabel ? freeLabel.label : 'Tự do', ratio: null }, ...RATIOS.map((r) => ({ label: ratioLabel(r), ratio: r }))];
  if (callerRatio) {
    const hit = presets.findIndex((p) => p.ratio && Math.abs(p.ratio - callerRatio) < 1e-4);
    const own = hit >= 0 ? presets.splice(hit, 1)[0] : { label: ratioLabel(callerRatio), ratio: callerRatio };
    presets.unshift(own);
  }
  cropper.presets = presets;
  cropper.setAttribute('src', typeof opts.src === 'string' ? opts.src : '');
  q('.td-image-edit__bar').after(cropper);

  // --- footer message (min size / failure / busy), created on first use ---
  /** @type {HTMLElement|null} */
  let msgEl = null;
  const say = (text, tone = '') => {
    if (!text && !msgEl) return;
    if (!msgEl) {
      msgEl = document.createElement('p');
      msgEl.className = 'td-crop-dialog__message';
      msgEl.id = `${id}-message`;
      msgEl.setAttribute('role', 'status');
      q('.td-crop-dialog__footer').prepend(msgEl);
    }
    msgEl.textContent = text || '';
    msgEl.hidden = !text;
    msgEl.classList.toggle('td-crop-dialog__message--busy', !!text && tone === 'busy');
    if (text) saveBtn.setAttribute('aria-describedby', msgEl.id);
    else saveBtn.removeAttribute('aria-describedby');
  };

  /** the current recipe (normalised); the crop is mapped from the cropper's source space into the oriented image */
  const edits = () => {
    const r = ready ? cropper.getResult() : { crop: null };
    const o = { rotate: state.rotate, flipH: state.flipH, flipV: state.flipV };
    let box = null;
    if (r.crop && cropChanged(null, r.crop.normalized, size.W, size.H)) box = sourceToOriented(r.crop.normalized, /** @type {any} */ (o));
    return normalizeEdits({
      rotate: state.rotate,
      flip: { horizontal: state.flipH, vertical: state.flipV },
      crop: box ? { normalized: box } : null,
      adjustments: {
        brightness: sliderToFactor(state.adj.brightness),
        contrast: sliderToFactor(state.adj.contrast),
        saturation: sliderToFactor(state.adj.saturation),
      },
    });
  };
  const dirty = () => ready && JSON.stringify(edits()) !== initial;
  const meetsMin = (e) => {
    if (!minSize) return true;
    if (!known) return false; // review R1 #2: fail closed — an unknown source size cannot prove the output is big enough
    const out = editOutputSize(Number(nw), Number(nh), e);
    if (!out) return false;
    if (minSize.width !== undefined && !(out.width >= minSize.width)) return false;
    if (minSize.height !== undefined && !(out.height >= minSize.height)) return false;
    return true;
  };
  /** save enabled: ready, not busy, the recipe changes something, the output meets `minSize` */
  const sync = () => {
    if (done || busy) return;
    const e = edits();
    const small = ready && !meetsMin(e);
    saveBtn.disabled = !ready || small || isNeutralEdits(e);
    const why = known ? opts.minSizeMessage : opts.minSizeUnknownMessage;
    say(small ? (typeof why === 'string' ? why : '') : '');
  };

  // --- tools ---
  const setTool = (t) => {
    state.tool = t;
    root.setAttribute('data-tool', t);
    for (const b of toolBtns) b.setAttribute('aria-pressed', b.getAttribute('data-tool') === t ? 'true' : 'false');
    orientPanel.hidden = t !== 'orient';
    adjustPanel.hidden = t !== 'adjust';
    // the stage stays (it shows the result in every tool); only the crop tool edits the box
    cropper.toggleAttribute('disabled', t !== 'crop' || busy);
  };
  const applyOrient = () => {
    cropper._setOrientation({ rotate: state.rotate, flipH: state.flipH, flipV: state.flipV });
    flipHBtn.setAttribute('aria-pressed', state.flipH ? 'true' : 'false');
    flipVBtn.setAttribute('aria-pressed', state.flipV ? 'true' : 'false');
    sync();
  };
  const applyAdjust = () => {
    // CSSOM custom properties only (strict CSP): cropper.css `.td-image-edit .td-cropper__img { filter: … }`
    root.style.setProperty('--_tdie-brightness', String(sliderToFactor(state.adj.brightness)));
    root.style.setProperty('--_tdie-contrast', String(sliderToFactor(state.adj.contrast)));
    root.style.setProperty('--_tdie-saturate', String(sliderToFactor(state.adj.saturation)));
    for (const k of ADJUST) adj[k].reset.disabled = busy || state.adj[k] === 0;
    resetAll.disabled = busy || ADJUST.every((k) => state.adj[k] === 0);
    sync();
  };
  const setAdj = (k, v, push = true) => {
    state.adj[k] = Math.max(SLIDER_MIN, Math.min(SLIDER_MAX, Math.round(fin(v) ? v : 0)));
    if (push && String(adj[k].slider.getAttribute('value')) !== String(state.adj[k])) {
      adj[k].slider.setAttribute('value', String(state.adj[k]));
    }
    applyAdjust();
  };
  tools.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('.td-image-edit__tool') : null;
    if (!b || busy) return;
    setTool(/** @type {any} */ (b.getAttribute('data-tool')));
  });
  compareBtn.addEventListener('click', () => {
    if (busy) return;
    state.compare = !state.compare;
    root.toggleAttribute('data-compare', state.compare);
    compareBtn.setAttribute('aria-pressed', state.compare ? 'true' : 'false');
  });
  rotL.addEventListener('click', () => { if (!busy) { state.rotate = (state.rotate + 270) % 360; applyOrient(); } });
  rotR.addEventListener('click', () => { if (!busy) { state.rotate = (state.rotate + 90) % 360; applyOrient(); } });
  flipHBtn.addEventListener('click', () => { if (!busy) { state.flipH = !state.flipH; applyOrient(); } });
  flipVBtn.addEventListener('click', () => { if (!busy) { state.flipV = !state.flipV; applyOrient(); } });
  for (const k of ADJUST) {
    const { slider, reset } = adj[k];
    const read = (e) => {
      e.stopPropagation();
      const v = e.detail && fin(e.detail.value) ? e.detail.value : Number(slider.getAttribute('value'));
      if (!busy) setAdj(k, v, false);
    };
    slider.addEventListener('input', read);
    slider.addEventListener('change', read);
    reset.addEventListener('click', () => { if (!busy) setAdj(k, 0); });
  }
  resetAll.addEventListener('click', () => {
    if (busy) return;
    for (const k of ADJUST) setAdj(k, 0);
  });
  cropper.addEventListener('crop-input', sync);
  cropper.addEventListener('crop-change', sync);

  const focusStart = () => {
    const box = /** @type {HTMLElement|null} */ (cropper.querySelector('.td-cropper__box'));
    const to = state.tool === 'crop' && box && box.tabIndex >= 0 ? box : toolBtns.find((b) => b.getAttribute('aria-pressed') === 'true');
    if (to) { try { to.focus({ preventScroll: true }); } catch { /* ignore */ } }
  };
  const onTop = () => !!handle && root.getAttribute('data-state') === 'open' && handle.layer.isTop();
  const idle = () => {
    const a = document.activeElement;
    return !a || a === dialog || a === document.body || !root.contains(a);
  };
  cropper.addEventListener('image-ready', (e) => {
    size = { W: e.detail.naturalWidth, H: e.detail.naturalHeight };
    ready = true;
    initial = JSON.stringify(edits());
    sync();
    if (onTop() && idle()) focusStart();
  });
  cropper.addEventListener('image-error', () => {
    ready = false;
    saveBtn.disabled = true;
    if (onTop() && idle()) { try { cancelBtn.focus({ preventScroll: true }); } catch { /* ignore */ } }
  });

  // --- close / save ---
  /** @param {ImageEditResult} result @param {boolean} [immediate] */
  const finish = (result, immediate = false) => {
    if (done) return;
    done = true;
    if (gateCtrl) { gateCtrl.abort(); gateCtrl = null; }
    if (current && current.root === root) current = null;
    if (signal) signal.removeEventListener('abort', onAbort);
    if (handle) {
      handle.close(result.status);
      if (immediate) handle.release();
    }
    resolve(result);
  };
  /** × / Huỷ / Escape: unsaved edits (or a save running) ask first */
  const requestCancel = () => {
    if (done || asking) return;
    if (!(busy || dirty()) || !confirmDiscard) { finish({ status: 'cancelled' }); return; }
    asking = true;
    Promise.resolve().then(() => confirmDiscard()).then((ok) => ok === true, () => false).then((ok) => {
      asking = false;
      if (done) return;
      if (ok) finish({ status: 'cancelled' });
      else if (onTop()) { try { cancelBtn.focus({ preventScroll: true }); } catch { /* ignore */ } }
    });
  };
  const lock = (on) => {
    busy = on;
    setButtonBusy(saveBtn, on);
    for (const b of [...toolBtns, rotL, rotR, flipHBtn, flipVBtn]) b.disabled = on;
    compareBtn.disabled = on;
    for (const k of ADJUST) adj[k].slider.toggleAttribute('disabled', on);
    if (on) dialog.setAttribute('aria-busy', 'true');
    else dialog.removeAttribute('aria-busy');
    cropper.toggleAttribute('disabled', on || state.tool !== 'crop');
    applyAdjust();
  };
  const save = () => {
    if (done || busy || saveBtn.disabled || !ready || !onSave) return;
    const e = edits();
    if (isNeutralEdits(e) || !meetsMin(e)) { sync(); return; }
    const ctrl = new AbortController();
    gateCtrl = ctrl;
    lock(true);
    say(L.busy, 'busy');
    let p;
    try { p = Promise.resolve(onSave(e, { signal: ctrl.signal })); } catch (err) { p = Promise.reject(err); }
    p.then((v) => v, () => ({ ok: false })).then((v) => {
      if (done || gateCtrl !== ctrl || ctrl.signal.aborted) return;
      gateCtrl = null;
      if (v && v.ok === true && v.asset) { finish({ status: 'created', asset: v.asset, edits: e }); return; }
      lock(false);
      sync(); // (min size message) — then the failure text wins: the user message only, never a raw error
      say(v && typeof v.message === 'string' ? v.message : '');
    });
  };
  const onAbort = () => finish({ status: 'cancelled' }, true);

  x.addEventListener('click', requestCancel);
  cancelBtn.addEventListener('click', requestCancel);
  saveBtn.addEventListener('click', save);

  handle = openDialogLayer({
    root,
    dialog,
    layer: LAYERS.modal,
    scrollLock: false, // always nested over the picker (its scroll lease)
    scrim: () => (matches(FULL_MQ) ? dialog : root.querySelector('.td-modal__backdrop')),
    scrimQuery: FULL_MQ,
    opener: opts.opener instanceof HTMLElement ? opts.opener : undefined,
    themeFrom: typeof Element !== 'undefined' && opts.themeRoot instanceof Element ? opts.themeRoot : null,
    backdrop: root.querySelector('.td-modal__backdrop'),
    onEscape: () => {
      if (cropper.hasAttribute('data-dragging')) return true;
      requestCancel();
      return true;
    },
    onOpened: () => {
      if (done) return;
      root.setAttribute('data-state', 'open');
      if (onTop() && idle() && cropper.getAttribute('data-state') === 'ready') focusStart();
    },
  });
  current = { root };
  // connected now: the caller's ratio preset can be selected (INTERNAL cropper method; before the image is ready it only
  // sets the index the first box is fitted to)
  if (callerRatio && opts.startWithRatio === true) cropper._selectPreset(0, false);
  setTool('crop');
  applyAdjust();
  if (signal) signal.addEventListener('abort', onAbort, { once: true });
  return promise;
}
