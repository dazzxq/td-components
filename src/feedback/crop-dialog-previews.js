/**
 * Focal previews of the crop dialog — v0.144.0 (dcms2 KG-1). INTERNAL: used by `openCropDialog` (src/feedback/crop-dialog.js)
 * for `mode: 'focal'` + `focalPreviews` only. Kept apart from crop-dialog.js on purpose: that file (like td-cropper.js) is
 * under the "coordinates only — no pixels" static guard of src/utils/crop-geometry.test.js; THIS module paints a few
 * on-screen preview frames from the cropper's already-loaded <img> (never reads pixels back, never fetches, never produces
 * the crop output), and has its own guard there (no getImageData / toBlob / toDataURL / fetch).
 *
 * @module feedback/crop-dialog-previews
 */

/** v0.144.0: at most this many ratio previews under a focal-mode cropper */
export const MAX_FOCAL_PREVIEWS = 4;
const fin = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * v0.144.0 (pure): normalise the `focalPreviews` option. Valid item = `{ label: non-empty string, ratio: finite > 0 }`;
 * invalid items are dropped, more than 4 ⇒ the first 4; not an array ⇒ no previews.
 * @param {unknown} v
 * @returns {{ items: { label: string, ratio: number }[], dropped: number, extra: number, notArray: boolean }}
 */
export function normalizeFocalPreviews(v) {
  if (!Array.isArray(v)) return { items: [], dropped: 0, extra: 0, notArray: v != null };
  const ok = [];
  let dropped = 0;
  for (const it of v) {
    const label = it && typeof it === 'object' && typeof it.label === 'string' ? it.label.trim() : '';
    const ratio = it && typeof it === 'object' ? it.ratio : NaN;
    if (label && fin(ratio) && ratio > 0) ok.push({ label, ratio });
    else dropped++;
  }
  return { items: ok.slice(0, MAX_FOCAL_PREVIEWS), dropped, extra: Math.max(0, ok.length - MAX_FOCAL_PREVIEWS), notArray: false };
}

/**
 * v0.144.0 (pure): the source rectangle of `object-fit: cover; object-position: x y` for a frame of `ratio` (w / h) over a
 * W × H image — the largest ratio-shaped rectangle, placed by the focal point (x, y ∈ [0, 1]; null ⇒ the centre).
 * @param {number} W @param {number} H @param {number} ratio @param {{x:number,y:number}|null} point
 * @returns {{ sx: number, sy: number, sw: number, sh: number }}
 */
export function coverSource(W, H, ratio, point) {
  const x = point ? Math.min(1, Math.max(0, point.x)) : 0.5;
  const y = point ? Math.min(1, Math.max(0, point.y)) : 0.5;
  let sw = W;
  let sh = W / ratio;
  if (sh > H) { sh = H; sw = H * ratio; }
  return { sx: (W - sw) * x, sy: (H - sh) * y, sw, sh };
}

/**
 * v0.144.0: build the previews strip after `cropper` and keep it painted. Frames are <canvas> (drawImage from the cropper's
 * own loaded <img>, in its natural pixel space; the focal point is normalised so it applies as is). Repaints
 * synchronously on `focal-input` / `focal-change` / `image-ready` (same frame as the point) and on resize.
 * @param {HTMLElement} cropper @param {{ label: string, ratio: number }[]} items @param {string} groupLabel
 * @returns {ResizeObserver|null}
 */
export function mountPreviews(cropper, items, groupLabel) {
  const strip = document.createElement('div');
  strip.className = 'td-crop-dialog__previews';
  strip.setAttribute('role', 'group');
  if (groupLabel) strip.setAttribute('aria-label', groupLabel);
  const frames = items.map((it) => {
    const fig = document.createElement('figure');
    fig.className = 'td-crop-dialog__preview';
    const canvas = document.createElement('canvas');
    canvas.className = 'td-crop-dialog__preview-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.setProperty('--_tdp-ratio', String(it.ratio)); // CSSOM (CSP): the frame's width / height
    const cap = document.createElement('figcaption');
    cap.className = 'td-crop-dialog__preview-caption';
    cap.textContent = it.label;
    fig.append(canvas, cap);
    strip.appendChild(fig);
    return { canvas, ratio: it.ratio };
  });
  cropper.after(strip);

  /** @type {{x:number,y:number}|null} */
  let point = /** @type {any} */ (cropper).focalPoint;
  const paint = () => {
    const img = /** @type {HTMLImageElement|null} */ (cropper.querySelector('.td-cropper__img'));
    if (!img || !img.complete || !(img.naturalWidth > 0) || !(img.naturalHeight > 0)) return;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    for (const f of frames) {
      const cw = f.canvas.clientWidth;
      const ch = f.canvas.clientHeight;
      if (!(cw > 0) || !(ch > 0)) continue;
      const bw = Math.round(cw * dpr);
      const bh = Math.round(ch * dpr);
      if (f.canvas.width !== bw) f.canvas.width = bw;
      if (f.canvas.height !== bh) f.canvas.height = bh;
      const ctx = f.canvas.getContext('2d');
      if (!ctx) continue;
      const s = coverSource(img.naturalWidth, img.naturalHeight, f.ratio, point);
      ctx.clearRect(0, 0, bw, bh);
      try { ctx.drawImage(img, s.sx, s.sy, s.sw, s.sh, 0, 0, bw, bh); } catch { /* image not drawable (yet) */ }
    }
  };
  const onPoint = (e) => {
    point = e.detail && e.detail.focalPoint ? e.detail.focalPoint : null;
    paint();
  };
  cropper.addEventListener('focal-input', onPoint);
  cropper.addEventListener('focal-change', onPoint);
  cropper.addEventListener('image-ready', () => {
    point = /** @type {any} */ (cropper).focalPoint;
    paint();
  });
  if (typeof ResizeObserver === 'undefined') return null;
  const ro = new ResizeObserver(() => paint());
  ro.observe(strip);
  return ro;
}
