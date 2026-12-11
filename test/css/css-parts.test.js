// v0.149.0 (K2, ADR 0055): dist/css/ (scripts/build-css-parts.mjs) — fresh, nothing stray, every manifest path exists,
// equivalent to dist/td.css, and inside its size budget.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { buildCssParts, equivalence } from '../../scripts/build-css-parts.mjs';
import { readCssDeps } from '../../scripts/css-deps.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const DIR = join(ROOT, 'dist/css');
const { files, manifest } = await buildCssParts();
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

/**
 * Size budget, gzip -9 (recorded after the first build, v0.149.0: base.css 2 300, profiles/frontsite.css 20 336, every
 * part (base + atomics) 118 928 vs dist/td.css 77 543 bytes; +10 % headroom). Per-file gzip loses the cross-file
 * dictionary: the sum is ~1.55 × td.css, which is why a page with many components should use one profile / td.css.
 * Raising it is a reviewed change (docs/guides/css-per-component.md, CHANGELOG).
 */
const BUDGET = { base: 2_600, frontsite: 22_500, all: 132_000 };

const onDisk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? onDisk(p) : [relative(DIR, p).split('\\').join('/')];
});

test('every output is committed and fresh; dist/css/ holds nothing else', () => {
  for (const [rel, content] of files) assert.equal(readFileSync(join(DIR, rel), 'utf8'), content, rel);
  assert.deepEqual(onDisk(DIR).sort(), [...files.keys()].sort());
});

test('manifest.json: schema, version, every path exists, every closure starts with base.css in order', () => {
  assert.equal(manifest.schema, 1);
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.order[0], 'base.css');
  const deps = readCssDeps();
  assert.deepEqual(Object.keys(manifest.components).sort(), Object.keys(deps.nodes).sort());
  for (const [k, list] of Object.entries(manifest.components)) {
    assert.equal(list[0], 'base.css', k);
    const idx = list.map((p) => manifest.order.indexOf(p));
    assert.ok(idx.every((i, j) => i >= 0 && (j === 0 || i > idx[j - 1])), `${k}: in manifest order, no duplicate`);
    for (const p of list) assert.ok(existsSync(join(DIR, p)), p);
  }
  for (const p of Object.values(manifest.profiles)) assert.ok(existsSync(join(DIR, p)), p);
});

test('only base.css declares the layer order; a profile = the bytes of its closure concatenated', () => {
  for (const [rel, css] of files) {
    if (!rel.endsWith('.css') || rel.startsWith('profiles/')) continue;
    assert.equal(/@layer td\.tokens,\s*td\.component,\s*td\.utilities\s*;/.test(css), rel === 'base.css', rel);
  }
  const deps = readCssDeps();
  const keys = deps.profiles.frontsite;
  const closure = [...new Set(keys.flatMap((k) => manifest.components[k]))].sort((a, b) => manifest.order.indexOf(a) - manifest.order.indexOf(b));
  assert.equal(files.get('profiles/frontsite.css'), closure.map((p) => files.get(p)).join(''));
});

test('equivalence: base.css + every part in order declares, per layer and in order, what dist/td.css declares', () => {
  assert.deepEqual(equivalence(files, readFileSync(join(ROOT, 'dist/td.css'), 'utf8')), []);
});

test('equivalence catches a dropped or reordered declaration', () => {
  const bad = new Map(files);
  const btn = bad.get('components/button.css');
  bad.set('components/button.css', btn.replace(/\{([^{};]+);/, '{')); // drop one declaration
  assert.notEqual(bad.get('components/button.css'), btn);
  assert.ok(equivalence(bad, readFileSync(join(ROOT, 'dist/td.css'), 'utf8')).length > 0);
});

test('size budget (gzip -9)', () => {
  const gz = (s) => gzipSync(s, { level: 9 }).length;
  const base = gz(files.get('base.css'));
  const frontsite = gz(files.get('profiles/frontsite.css'));
  const all = manifest.order.reduce((n, p) => n + gz(files.get(p)), 0);
  const td = gz(readFileSync(join(ROOT, 'dist/td.css')));
  console.log(`dist/css gzip: base.css ${base}, profiles/frontsite.css ${frontsite} (${manifest.components.lightbox.length} files for lightbox alone), `
    + `all ${manifest.order.length} parts ${all} — dist/td.css ${td}`);
  assert.ok(base <= BUDGET.base, `base ${base} > ${BUDGET.base}`);
  assert.ok(frontsite <= BUDGET.frontsite, `frontsite ${frontsite} > ${BUDGET.frontsite}`);
  assert.ok(all <= BUDGET.all, `all ${all} > ${BUDGET.all}`);
});
