// Contract test for ImageEditsV1 (docs/guides/media-picker-image-edit.md, ADR 0060).
// test/fixtures/image-edits-v1.json is the file server implementations (sharp, Imagick...) check themselves against.
// This test holds an independent reference implementation of the Filter Effects Level 1 maths (worked in the 0..255
// domain, a different formulation from the one that produced the fixtures) and a schema validator, and asserts both.
// No pixels are produced by the kit: this is test-only code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fixtures = JSON.parse(
  readFileSync(new URL('../../test/fixtures/image-edits-v1.json', import.meta.url), 'utf8'),
);

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const sameKeys = (o, keys) => {
  const k = Object.keys(o).sort();
  return k.length === keys.length && k.every((key, i) => key === [...keys].sort()[i]);
};

/** @returns {string[]} reasons the edits are not a valid ImageEditsV1 (empty = valid). */
function validateEdits(e) {
  const err = [];
  if (!isObj(e)) return ['edits is not an object'];
  if (!sameKeys(e, ['v', 'rotate', 'flip', 'crop', 'adjustments'])) err.push('keys');
  if (e.v !== 1) err.push('v');
  if (![0, 90, 180, 270].includes(e.rotate)) err.push('rotate');
  if (!isObj(e.flip) || !sameKeys(e.flip, ['horizontal', 'vertical'])
    || typeof e.flip.horizontal !== 'boolean' || typeof e.flip.vertical !== 'boolean') err.push('flip');
  if (e.crop !== null) {
    const n = isObj(e.crop) && sameKeys(e.crop, ['normalized']) ? e.crop.normalized : null;
    if (!isObj(n) || !sameKeys(n, ['x', 'y', 'width', 'height'])
      || ![n.x, n.y, n.width, n.height].every(isNum)) {
      err.push('crop shape');
    } else {
      const eps = 1e-6;
      if (n.x < 0 || n.y < 0 || n.width <= 0 || n.height <= 0
        || n.x + n.width > 1 + eps || n.y + n.height > 1 + eps) err.push('crop range');
    }
  }
  const a = e.adjustments;
  if (!isObj(a) || !sameKeys(a, ['brightness', 'contrast', 'saturation'])) {
    err.push('adjustments shape');
  } else {
    for (const k of ['brightness', 'contrast', 'saturation']) {
      if (!isNum(a[k]) || a[k] < 0 || a[k] > 2) err.push('adjustments.' + k);
    }
  }
  return err;
}

/** Reference: brightness -> contrast -> saturate on one sRGB pixel, 0..255 domain, clamp per step, round at the end. */
function referencePixel([r, g, b], { brightness, contrast, saturation }) {
  const clamp = (v) => Math.min(255, Math.max(0, v));
  let px = [r, g, b].map((v) => clamp(v * brightness));
  px = px.map((v) => clamp(v * contrast + 255 * (0.5 - 0.5 * contrast)));
  const s = saturation;
  const [R, G, B] = px;
  px = [
    (0.213 + 0.787 * s) * R + (0.715 - 0.715 * s) * G + (0.072 - 0.072 * s) * B,
    (0.213 - 0.213 * s) * R + (0.715 + 0.285 * s) * G + (0.072 - 0.072 * s) * B,
    (0.213 - 0.213 * s) * R + (0.715 - 0.715 * s) * G + (0.072 + 0.928 * s) * B,
  ].map(clamp);
  return px.map((v) => Math.round(v));
}

test('fixtures file declares the contract it checks', () => {
  assert.equal(fixtures.schema, 'ImageEditsV1');
  assert.equal(fixtures.version, 1);
  assert.ok(fixtures.cases.length >= 10);
});

test('every fixture case is a valid ImageEditsV1 and its pixels match the reference', () => {
  for (const c of fixtures.cases) {
    assert.deepEqual(validateEdits(c.edits), [], c.name);
    assert.ok(c.pixels.length > 0, c.name);
    for (const { input, expected } of c.pixels) {
      assert.equal(input.length, 3);
      assert.ok([...input, ...expected].every((v) => Number.isInteger(v) && v >= 0 && v <= 255), c.name);
      assert.deepEqual(referencePixel(input, c.edits.adjustments), expected, c.name + ' ' + input.join(','));
    }
  }
});

test('schema-only examples are valid, invalid examples are each rejected', () => {
  for (const c of fixtures.schemaOnly) assert.deepEqual(validateEdits(c.edits), [], c.name);
  assert.ok(fixtures.invalid.length >= 10);
  for (const c of fixtures.invalid) assert.notDeepEqual(validateEdits(c.edits), [], c.name);
});

test('hand-checkable anchors of the formulas (independent of the fixture file)', () => {
  const neutral = { brightness: 1, contrast: 1, saturation: 1 };
  assert.deepEqual(referencePixel([17, 130, 243], neutral), [17, 130, 243]);
  assert.deepEqual(referencePixel([200, 100, 50], { ...neutral, brightness: 0 }), [0, 0, 0]);
  assert.deepEqual(referencePixel([200, 100, 50], { ...neutral, brightness: 0.5 }), [100, 50, 25]);
  // contrast 0 pivots everything to 127.5 -> rounds half up to 128.
  assert.deepEqual(referencePixel([0, 255, 3], { ...neutral, contrast: 0 }), [128, 128, 128]);
  // saturation 0 = Rec.601-ish luma weights 0.213 / 0.715 / 0.072, equal on all channels.
  const grey = referencePixel([255, 0, 0], { ...neutral, saturation: 0 });
  assert.equal(grey[0], 54);
  assert.ok(grey.every((v) => v === grey[0]));
  // order matters: the red channel of brightness 2 clamps to 255 BEFORE contrast 0.5 (255 -> 191, not 200 -> 164).
  assert.deepEqual(referencePixel([200, 100, 50], { brightness: 2, contrast: 0.5, saturation: 1 }), [191, 164, 114]);
});
