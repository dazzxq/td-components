// v0.148.0 (K1, ADR 0054): the static import closure of each frontsite entry, measured on dist/ through module-graph.json
// (the static graph: dynamic import() stays lazy, so the lazy full registry is never counted). Prints a size table
// (gzip -9 of the concatenated dist/ files) and holds the size budgets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const graph = JSON.parse(readFileSync(join(ROOT, 'module-graph.json'), 'utf8')).modules;
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const uses = JSON.parse(readFileSync(join(ROOT, 'src', 'icons', 'icon-uses.json'), 'utf8'));
const REGISTRY = 'src/icons/registry.js';

/** Static closure of a package-relative module (itself included), sorted. */
function closure(entry) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length) {
    const m = stack.pop();
    if (seen.has(m)) continue;
    if (!graph[m]) throw new Error(`module-graph.json has no module ${m}`);
    seen.add(m);
    stack.push(...graph[m]);
  }
  return [...seen].sort();
}

/** gzip -9 of the dist/ files of a closure, concatenated (bytes). */
const gz = (mods) => gzipSync(Buffer.concat(mods.map((m) => readFileSync(join(ROOT, 'dist', m)))), { level: 9 }).length;
const entryOf = (sub) => pkg.exports[sub].replace(/^\.\//, '');

/**
 * Budgets, gzip KiB (1024 bytes): the 0.148.0 numbers + about 5 %. Raising one is a reviewed change (ADR 0054). './modal' 27.0 → 27.5 in 0.153.0 (K-DSU-15 action handle: +0.4 KiB gz), 27.5 → 27.75 (K-DSU-6 footerLayout + part classes: +0.1 KiB gz), 27.75 → 28.0 in 0.164.0 (setTitle pending + action hidden: +0.1 KiB gz; CI zlib measured 27.77); './toggle' 17.5 → 17.75 in 0.164.0 (TdFormElement.setInvalid in every form closure; CI measured 17.54); './checkbox' 15.9 → 16.1 (same cause; CI measured 15.91).
 * 0.147.0 for comparison (full registry in every closure): lightbox 41.3, dropdown 48.4, menu 36.5, modal 37.1,
 * input-field 33.2, toast 28.0, toggle 28.1, button 27.3, checkbox 26.6.
 */
const BUDGET = {
  './lightbox': 31.6, './dropdown': 38.8, './menu': 26.3, './modal': 28.0, './input-field': 23.1,
  './toast': 17.3, './toggle': 17.75, './button': 16.5, './checkbox': 16.1,
};
const FRONTSITE = Object.keys(BUDGET);
const LEAN = [...FRONTSITE, './icon-element', './icons/runtime'];

test('icon closure table', () => {
  const rows = [];
  for (const sub of [...LEAN, './icons', '.']) {
    const mods = closure(entryOf(sub));
    const core = mods.filter((m) => m.startsWith('src/icons/core/')).length;
    rows.push(`${sub.padEnd(16)} ${String(mods.length).padStart(4)} files (${String(core).padStart(3)} core icons) ${(gz(mods) / 1024).toFixed(1).padStart(6)} KiB gz  registry: ${mods.includes(REGISTRY) ? 'yes' : 'no'}`);
  }
  console.log(rows.join('\n'));
});

test('lean entries: no full registry in the static closure; only the core icons their modules declare', () => {
  for (const sub of LEAN) {
    const mods = closure(entryOf(sub));
    assert.ok(!mods.includes(REGISTRY), `${sub}: ${REGISTRY} in the static closure`);
    const declared = new Set(mods.flatMap((m) => uses[m]?.icons ?? []));
    for (const m of mods.filter((x) => x.startsWith('src/icons/core/'))) {
      assert.ok(declared.has(m.slice('src/icons/core/'.length, -3)), `${sub}: ${m} not declared by a module of the closure`);
    }
  }
  // the element and the public runtime bring no core icon at all
  for (const sub of ['./icon-element', './icons/runtime']) {
    assert.deepEqual(closure(entryOf(sub)).filter((m) => m.startsWith('src/icons/core/')), [], sub);
  }
});

test('the full facade and the barrel still carry the whole registry', () => {
  assert.ok(closure(entryOf('./icons')).includes(REGISTRY));
  assert.ok(closure('index.js').includes(REGISTRY));
});

test('size budgets (gzip -9 of the dist/ closure)', () => {
  for (const sub of FRONTSITE) {
    const kib = gz(closure(entryOf(sub))) / 1024;
    assert.ok(kib <= BUDGET[sub], `${sub}: ${kib.toFixed(2)} KiB > ${BUDGET[sub]} KiB`);
  }
  const rt = gz(['src/icons/icon-runtime.js', 'src/icons/core-names.js']) / 1024;
  // 4.5 → 5.0 (security review: full-tree SSR adoption check + weakly held pending svgs)
  assert.ok(rt <= 5.0, `runtime + core-names: ${rt.toFixed(2)} KiB > 5.0 KiB`);
  const names = gz(['src/icons/core-names.js']) / 1024;
  assert.ok(names <= 1.5, `core-names: ${names.toFixed(2)} KiB > 1.5 KiB`);
});

test('request count of a no-bundler import map: the lightbox closure (printed)', () => {
  const mods = closure(entryOf('./lightbox'));
  console.log(`./lightbox: ${mods.length} modules (${mods.filter((m) => m.startsWith('src/icons/')).length} under src/icons/)`);
  assert.ok(mods.length < 40);
});
