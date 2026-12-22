import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  normRotate, orientedSize, sourceRatio, sourceToOriented, orientedToSource, deltaToSource, normalizeEdits,
  isNeutralEdits, editOutputSize, ratioOff, editableKind, derivativeProblem, sliderToFactor, factorToSlider, normFactor,
  cleanBox,
} from './image-edit-geometry.js';

// v0.161.0 (plan R1-4): the pure geometry of the media picker's image editor — every rotate × flip combination.
const ROT = [0, 90, 180, 270];
const FLIPS = [[false, false], [true, false], [false, true], [true, true]];
const near = (a, b, eps = 2e-6) => ['x', 'y', 'width', 'height'].every((k) => Math.abs(a[k] - b[k]) <= eps);

/** brute-force reference: map each source pixel corner through "rotate CW, then flip" on a W × H grid */
function refOriented(b, W, H, rot, fh, fv) {
  const pts = [[b.x * W, b.y * H], [(b.x + b.width) * W, (b.y + b.height) * H]].map(([px, py]) => {
    let x; let y; let w; let h;
    if (rot === 90) { x = H - py; y = px; w = H; h = W; }
    else if (rot === 180) { x = W - px; y = H - py; w = W; h = H; }
    else if (rot === 270) { x = py; y = W - px; w = H; h = W; }
    else { x = px; y = py; w = W; h = H; }
    if (fh) x = w - x;
    if (fv) y = h - y;
    return [x / w, y / h];
  });
  const [a, c] = pts;
  return { x: Math.min(a[0], c[0]), y: Math.min(a[1], c[1]), width: Math.abs(a[0] - c[0]), height: Math.abs(a[1] - c[1]) };
}

describe('image-edit-geometry: orientation', () => {
  it('normRotate: multiples of 90 wrapped, anything else 0', () => {
    assert.deepEqual([0, 90, 180, 270, 360, -90, 450, 45, NaN, '90', null].map(normRotate), [0, 90, 180, 270, 0, 270, 90, 0, 0, 0, 0]);
  });
  it('orientedSize / sourceRatio: axes swap at 90 / 270 only', () => {
    for (const r of ROT) {
      const s = orientedSize(1200, 800, r);
      assert.deepEqual(s, r % 180 ? { w: 800, h: 1200 } : { w: 1200, h: 800 });
      assert.equal(sourceRatio(16 / 9, r), r % 180 ? 9 / 16 : 16 / 9);
      assert.equal(sourceRatio(1, r), 1);
      assert.equal(sourceRatio(null, r), null);
    }
  });
  const boxes = [{ x: 0.1, y: 0.2, width: 0.3, height: 0.5 }, { x: 0, y: 0, width: 1, height: 1 }, { x: 0.5, y: 0, width: 0.5, height: 0.25 }];
  for (const r of ROT) {
    for (const [fh, fv] of FLIPS) {
      const o = { rotate: r, flipH: fh, flipV: fv };
      it(`source ↔ oriented round trip + reference, rotate ${r} flipH ${fh} flipV ${fv}`, () => {
        for (const b of boxes) {
          const ob = sourceToOriented(b, o);
          assert.ok(near(ob, refOriented(b, 1200, 800, r, fh, fv)), `${JSON.stringify(b)} → ${JSON.stringify(ob)}`);
          assert.ok(near(orientedToSource(ob, o), b));
        }
      });
      it(`deltaToSource inverts the visual direction, rotate ${r} flipH ${fh} flipV ${fv}`, () => {
        // a source move by d, seen on screen, must come back as d
        for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const s = deltaToSource(dx, dy, o);
          const b = { x: 0.4, y: 0.4, width: 0.1, height: 0.1 };
          const moved = { ...b, x: b.x + s.x * 0.05, y: b.y + s.y * 0.05 };
          const a = sourceToOriented(b, o);
          const c = sourceToOriented(moved, o);
          assert.ok(Math.sign(Math.round((c.x - a.x) * 1e6)) === Math.sign(dx));
          assert.ok(Math.sign(Math.round((c.y - a.y) * 1e6)) === Math.sign(dy));
        }
      });
    }
  }
  it('ratio of an oriented crop maps to the inverse ratio in source space at 90°', () => {
    const o = { rotate: 90, flipH: false, flipV: false };
    // a 1:1 oriented crop of a 1200 × 800 source (oriented 800 × 1200): 800 × 800 px
    const ob = { x: 0, y: 1 / 6, width: 1, height: 800 / 1200 };
    const sb = orientedToSource(ob, o);
    assert.ok(Math.abs((sb.width * 1200) / (sb.height * 800) - 1) < 1e-4);
  });
});

describe('image-edit-geometry: recipe', () => {
  it('normalizeEdits: defaults, clamping, whole crop → null, flipH/flipV aliases', () => {
    assert.deepEqual(normalizeEdits(undefined), {
      v: 1, rotate: 0, flip: { horizontal: false, vertical: false }, crop: null,
      adjustments: { brightness: 1, contrast: 1, saturation: 1 },
    });
    const e = normalizeEdits({ rotate: -90, flipH: true, flip: { vertical: 1 }, crop: { normalized: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 } },
      adjustments: { brightness: 3, contrast: -1, saturation: 1.234 } });
    assert.equal(e.rotate, 270);
    assert.deepEqual(e.flip, { horizontal: true, vertical: false });
    assert.deepEqual(e.crop, { normalized: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 } });
    assert.deepEqual(e.adjustments, { brightness: 2, contrast: 0, saturation: 1.23 });
    assert.equal(normalizeEdits({ crop: { x: 0, y: 0, width: 1, height: 1 } }).crop, null);
    assert.equal(normalizeEdits({ crop: { x: 0.5, y: 0, width: 0.8, height: 1 } }).crop, null, 'outside the image → null');
    assert.equal(normalizeEdits({ crop: { x: NaN, y: 0, width: 1, height: 1 } }).crop, null);
    assert.equal(isNeutralEdits(normalizeEdits({})), true);
    assert.equal(isNeutralEdits(normalizeEdits({ adjustments: { brightness: 1.01 } })), false);
    assert.equal(isNeutralEdits(normalizeEdits({ rotate: 180 })), false);
  });
  it('cleanBox: tolerates 1e-6 overshoot, rejects zero size', () => {
    assert.deepEqual(cleanBox({ x: 0.5, y: 0, width: 0.5000005, height: 1 }), { x: 0.5, y: 0, width: 0.5, height: 1 });
    assert.equal(cleanBox({ x: 0, y: 0, width: 0, height: 1 }), null);
  });
  it('sliders ↔ factors', () => {
    assert.equal(sliderToFactor(0), 1);
    assert.equal(sliderToFactor(-100), 0);
    assert.equal(sliderToFactor(100), 2);
    assert.equal(sliderToFactor(37), 1.37);
    assert.equal(sliderToFactor(500), 2);
    assert.equal(factorToSlider(0.5), -50);
    assert.equal(normFactor('1.5'), 1);
  });
  it('editOutputSize: oriented size × crop', () => {
    for (const r of ROT) {
      const e = normalizeEdits({ rotate: r, crop: { x: 0, y: 0, width: 0.5, height: 0.5 } });
      assert.deepEqual(editOutputSize(1200, 800, e), r % 180 ? { width: 400, height: 600 } : { width: 600, height: 400 });
    }
    assert.deepEqual(editOutputSize(1200, 800, normalizeEdits({ rotate: 90 })), { width: 800, height: 1200 });
    assert.equal(editOutputSize(0, 800, normalizeEdits({})), null);
  });
  it('ratioOff: 1 % symmetric tolerance, unknown → null', () => {
    assert.equal(ratioOff(1000, 1000, 1), false);
    assert.equal(ratioOff(1009, 1000, 1), false);
    assert.equal(ratioOff(1011, 1000, 1), true);
    assert.equal(ratioOff(1920, 1080, 16 / 9), false);
    assert.equal(ratioOff(undefined, 1000, 1), null);
  });
  it('editableKind: images only, never SVG / GIF', () => {
    assert.equal(editableKind({ kind: 'image', mimeType: 'image/jpeg' }), true);
    assert.equal(editableKind({ kind: 'image', mimeType: '' }), true);
    assert.equal(editableKind({ kind: 'image', mimeType: 'image/SVG+xml' }), false);
    assert.equal(editableKind({ kind: 'image', mimeType: 'image/gif' }), false);
    assert.equal(editableKind({ kind: 'video', mimeType: 'video/mp4' }), false);
    assert.equal(editableKind(null), false);
  });
  it('derivativeProblem: a NEW image with integer size', () => {
    const ok = { id: 'n1', kind: 'image', width: 512, height: 512 };
    assert.equal(derivativeProblem(ok, 'm1'), null);
    assert.equal(derivativeProblem(null, 'm1'), 'invalid');
    assert.equal(derivativeProblem({ ...ok, id: 'm1' }, 'm1'), 'same-id');
    assert.equal(derivativeProblem({ ...ok, kind: 'file' }, 'm1'), 'not-image');
    assert.equal(derivativeProblem({ ...ok, width: 511.5 }, 'm1'), 'size');
    assert.equal(derivativeProblem({ ...ok, height: undefined }, 'm1'), 'size');
  });
});

// v0.161.0 (decision 2, ADR 0015 kept): the editor never makes pixels — same banned list as the cropper / crop dialog.
describe('static guard (v0.161.0): image editor files — no pixels, no network', () => {
  const files = ['./image-edit-geometry.js', '../feedback/image-edit-dialog.js'];
  const banned = [/canvas/i, /toBlob/, /toDataURL/, /getImageData/, /\bfetch\s*\(/, /createObjectURL/, /crossorigin/i,
    /XMLHttpRequest/, /sendBeacon/, /new Image\b/];
  for (const f of files) {
    it(f, () => {
      const path = fileURLToPath(new URL(f, import.meta.url));
      assert.ok(existsSync(path), `${f} must exist`);
      const code = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
      for (const re of banned) assert.equal(re.test(code), false, `${f} must not use ${re}`);
    });
  }
});
