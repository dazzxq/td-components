/**
 * Image edit geometry + recipe helpers — v0.161.0 (media picker "Sửa ảnh", ADR 0060). Pure: no DOM, no pixels.
 *
 * Spaces: SOURCE = the stored image (EXIF already normalised by the server); ORIENTED = the source after the absolute
 * clockwise `rotate` (0 | 90 | 180 | 270) and then the flips (`flipH` mirrors left ↔ right, `flipV` top ↔ bottom, both in
 * the rotated frame) — the canonical op order rotate → flip → crop → adjustments (decision 3). Every box here is
 * normalised 0..1 (`{ x, y, width, height }`). td-cropper keeps its crop in SOURCE space (its private orientation hook);
 * the recipe's `crop.normalized` is in ORIENTED space — the editor converts with `sourceToOriented` / `orientedToSource`.
 *
 * @module utils/image-edit-geometry
 */

/** @typedef {{ x: number, y: number, width: number, height: number }} NBox */
/** @typedef {{ rotate: 0|90|180|270, flipH: boolean, flipV: boolean }} Orientation */
/**
 * @typedef {{ v: 1, rotate: 0|90|180|270, flip: { horizontal: boolean, vertical: boolean },
 *   crop: { normalized: NBox } | null, adjustments: { brightness: number, contrast: number, saturation: number } }} ImageEdits
 */

const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** 6 decimals (the crop output's quantum, crop-geometry `q`) */
const q = (v) => Math.round(v * 1e6) / 1e6;

/** Adjustment factor range (CSS Filter Effects / server formulas: 1 = neutral). */
export const ADJUST_MIN = 0;
export const ADJUST_MAX = 2;
/** Slider range of the editor (−100..+100 → factor 1 + v / 100). */
export const SLIDER_MIN = -100;
export const SLIDER_MAX = 100;
/** Ratio tolerance of `selection.aspectRatio` (= td-cropper ratioMismatch, 1 %). */
export const RATIO_TOL = 0.01;

/**
 * Any number → 0 | 90 | 180 | 270 (a multiple of 90, negative ones wrapped); anything else → 0.
 * @param {unknown} r @returns {0|90|180|270}
 */
export function normRotate(r) {
  if (!fin(r) || /** @type {number} */ (r) % 90 !== 0) return 0;
  return /** @type {0|90|180|270} */ (((/** @type {number} */ (r) % 360) + 360) % 360);
}

/** @param {unknown} o @returns {Orientation} */
export function normOrientation(o) {
  const v = o && typeof o === 'object' ? /** @type {any} */ (o) : {};
  return { rotate: normRotate(v.rotate), flipH: v.flipH === true, flipV: v.flipV === true };
}

/** Does the orientation swap the axes (90 / 270)? @param {number} rotate */
export const swapsAxes = (rotate) => normRotate(rotate) % 180 === 90;

/**
 * The size of the oriented image. @param {number} W @param {number} H @param {number} rotate
 * @returns {{ w: number, h: number }}
 */
export function orientedSize(W, H, rotate) {
  return swapsAxes(rotate) ? { w: H, h: W } : { w: W, h: H };
}

/**
 * A ratio (w / h) seen in ORIENTED space → the same frame in SOURCE space (inverted at 90 / 270; null stays null).
 * @param {number|null} ratio @param {number} rotate @returns {number|null}
 */
export function sourceRatio(ratio, rotate) {
  if (!fin(ratio) || !(/** @type {number} */ (ratio) > 0)) return null;
  return swapsAxes(rotate) ? 1 / /** @type {number} */ (ratio) : /** @type {number} */ (ratio);
}

/**
 * A normalised point source → oriented. @param {number} u @param {number} v @param {Orientation} o
 * @returns {[number, number]}
 */
function pointToOriented(u, v, o) {
  let x;
  let y;
  switch (normRotate(o.rotate)) {
    case 90: x = 1 - v; y = u; break;
    case 180: x = 1 - u; y = 1 - v; break;
    case 270: x = v; y = 1 - u; break;
    default: x = u; y = v;
  }
  if (o.flipH) x = 1 - x;
  if (o.flipV) y = 1 - y;
  return [x, y];
}

/** A normalised point oriented → source (flips undone first, then the rotation). @returns {[number, number]} */
function pointToSource(x, y, o) {
  let a = o.flipH ? 1 - x : x;
  let b = o.flipV ? 1 - y : y;
  switch (normRotate(o.rotate)) {
    case 90: return [b, 1 - a];
    case 180: return [1 - a, 1 - b];
    case 270: return [1 - b, a];
    default: return [a, b];
  }
}

/** @param {[number, number]} p @param {[number, number]} r @returns {NBox} */
function boxOf2(p, r) {
  const x0 = clamp(Math.min(p[0], r[0]), 0, 1);
  const y0 = clamp(Math.min(p[1], r[1]), 0, 1);
  const x1 = clamp(Math.max(p[0], r[0]), 0, 1);
  const y1 = clamp(Math.max(p[1], r[1]), 0, 1);
  return { x: q(x0), y: q(y0), width: q(x1 - x0), height: q(y1 - y0) };
}

/**
 * A normalised box in SOURCE space → ORIENTED space. @param {NBox} b @param {Orientation} o @returns {NBox}
 */
export function sourceToOriented(b, o) {
  return boxOf2(pointToOriented(b.x, b.y, o), pointToOriented(b.x + b.width, b.y + b.height, o));
}

/**
 * A normalised box in ORIENTED space → SOURCE space. @param {NBox} b @param {Orientation} o @returns {NBox}
 */
export function orientedToSource(b, o) {
  return boxOf2(pointToSource(b.x, b.y, o), pointToSource(b.x + b.width, b.y + b.height, o));
}

/**
 * A direction (unit screen vector, y down) seen on the oriented image → the same direction in source space (the inverse
 * of "rotate clockwise, then flip"). Used for arrow keys and pointer deltas over a rotated stage.
 * @param {number} dx @param {number} dy @param {Orientation} o @returns {{ x: number, y: number }}
 */
export function deltaToSource(dx, dy, o) {
  const fx = o.flipH ? -dx : dx;
  const fy = o.flipV ? -dy : dy;
  switch (normRotate(o.rotate)) {
    case 90: return { x: fy, y: -fx };
    case 180: return { x: -fx, y: -fy };
    case 270: return { x: -fy, y: fx };
    default: return { x: fx, y: fy };
  }
}

/** a normalised box: finite, inside [0, 1] (± 1e-6), positive size → a fresh clamped copy, else null */
export function cleanBox(v) {
  const n = v && typeof v === 'object' && /** @type {any} */ (v).normalized && typeof /** @type {any} */ (v).normalized === 'object'
    ? /** @type {any} */ (v).normalized : v;
  if (!n || typeof n !== 'object') return null;
  const b = { x: n.x, y: n.y, width: n.width, height: n.height };
  if (![b.x, b.y, b.width, b.height].every(fin) || !(b.width > 0) || !(b.height > 0)) return null;
  const e = 1e-6;
  if (b.x < -e || b.y < -e || b.x + b.width > 1 + e || b.y + b.height > 1 + e) return null;
  const x = clamp(q(b.x), 0, 1);
  const y = clamp(q(b.y), 0, 1);
  return { x, y, width: q(Math.min(b.width, 1 - x)), height: q(Math.min(b.height, 1 - y)) };
}

/** a box covering the whole image (within 1e-6) */
export const isWholeBox = (b) => !!b && b.x <= 1e-6 && b.y <= 1e-6 && b.width >= 1 - 1e-6 && b.height >= 1 - 1e-6;

/** An adjustment factor clamped to [0, 2], quantised to 0.01; non-finite → 1 (neutral). @param {unknown} v */
export function normFactor(v) {
  if (!fin(v)) return 1;
  return Math.round(clamp(/** @type {number} */ (v), ADJUST_MIN, ADJUST_MAX) * 100) / 100;
}

/** Slider value (−100..+100) → factor (1 + v / 100). @param {number} v */
export const sliderToFactor = (v) => normFactor(1 + clamp(Math.round(fin(v) ? v : 0), SLIDER_MIN, SLIDER_MAX) / 100);
/** Factor → slider value (rounded). @param {number} f */
export const factorToSlider = (f) => clamp(Math.round((normFactor(f) - 1) * 100), SLIDER_MIN, SLIDER_MAX);

/**
 * The recipe handed to `adapter.createDerivative` (decision 3), normalised and clamped: `rotate` 0|90|180|270, both flip
 * booleans, `crop` a valid oriented box (a whole-image box ⇒ null) or null, each adjustment a factor in [0, 2] (neutral 1).
 * Accepts `flip` as `{ horizontal, vertical }` (the schema) or `flipH` / `flipV`. Always a fresh object.
 * @param {unknown} raw @returns {ImageEdits}
 */
export function normalizeEdits(raw) {
  const r = raw && typeof raw === 'object' ? /** @type {any} */ (raw) : {};
  const f = r.flip && typeof r.flip === 'object' ? r.flip : {};
  const adj = r.adjustments && typeof r.adjustments === 'object' ? r.adjustments : {};
  const box = r.crop === null || r.crop === undefined ? null : cleanBox(r.crop);
  return {
    v: 1,
    rotate: normRotate(r.rotate),
    flip: { horizontal: f.horizontal === true || r.flipH === true, vertical: f.vertical === true || r.flipV === true },
    crop: box && !isWholeBox(box) ? { normalized: box } : null,
    adjustments: { brightness: normFactor(adj.brightness), contrast: normFactor(adj.contrast), saturation: normFactor(adj.saturation) },
  };
}

/** Does a (normalised) recipe change nothing at all? @param {ImageEdits} e */
export function isNeutralEdits(e) {
  const a = e.adjustments;
  return e.rotate === 0 && !e.flip.horizontal && !e.flip.vertical && !e.crop
    && a.brightness === 1 && a.contrast === 1 && a.saturation === 1;
}

/**
 * Output pixel size of a recipe on a `W × H` source (oriented size × the oriented crop, rounded, ≥ 1). Unknown / bad
 * source size → null.
 * @param {number} W @param {number} H @param {ImageEdits} e @returns {{ width: number, height: number }|null}
 */
export function editOutputSize(W, H, e) {
  if (!(fin(W) && W > 0 && fin(H) && H > 0)) return null;
  const s = orientedSize(W, H, e.rotate);
  const c = e.crop ? e.crop.normalized : { width: 1, height: 1 };
  return { width: Math.max(1, Math.round(s.w * c.width)), height: Math.max(1, Math.round(s.h * c.height)) };
}

/**
 * Does `W × H` miss the ratio `r` by more than 1 % (symmetric, as td-cropper)? Unknown size → null (cannot tell).
 * @param {unknown} W @param {unknown} H @param {number} r @returns {boolean|null}
 */
export function ratioOff(W, H, r) {
  if (!(fin(W) && /** @type {number} */ (W) > 0 && fin(H) && /** @type {number} */ (H) > 0)) return null;
  const k = (/** @type {number} */ (W) / /** @type {number} */ (H)) / r;
  return Math.max(k, 1 / k) - 1 > RATIO_TOL;
}

const NO_EDIT_MIME = ['image/svg+xml', 'image/gif'];

/**
 * Can the kit offer "Sửa ảnh" for this asset by its data (decision 5)? Images only; not SVG / GIF when the mime is known.
 * (The capability flags are checked separately — `canDo('editImage', …)`.)
 * @param {{ kind?: string, mimeType?: string }|null|undefined} asset
 */
export function editableKind(asset) {
  if (!asset || asset.kind !== 'image') return false;
  const m = typeof asset.mimeType === 'string' ? asset.mimeType.trim().toLowerCase().split(';')[0].trim() : '';
  return !NO_EDIT_MIME.includes(m);
}

/**
 * Check an `adapter.createDerivative` result AFTER it was normalised like a list asset (decision 3 + R1-2): a NEW image
 * (`id !== sourceAssetId`) with positive INTEGER `width` / `height`. Returns null when valid, else a short reason.
 * @param {{ id?: string, kind?: string, width?: number, height?: number }|null} asset @param {string} sourceAssetId
 * @returns {null|'invalid'|'same-id'|'not-image'|'size'}
 */
export function derivativeProblem(asset, sourceAssetId) {
  if (!asset || typeof asset.id !== 'string' || !asset.id) return 'invalid';
  if (asset.id === sourceAssetId) return 'same-id';
  if (asset.kind !== 'image') return 'not-image';
  const ok = (v) => Number.isInteger(v) && v >= 1;
  if (!ok(asset.width) || !ok(asset.height)) return 'size';
  return null;
}
