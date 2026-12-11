// v0.148.0 (K1, ADR 0054): the static import closure of each frontsite entry, measured on dist/ through module-graph.json
// (the static graph: dynamic import() stays lazy). Prints a size table (gzip -9 of the concatenated dist/ files).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const graph = JSON.parse(readFileSync(join(ROOT, 'module-graph.json'), 'utf8')).modules;
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const REGISTRY = 'src/icons/registry.js';

/** Static closure of a package-relative module (itself included), sorted. */
export function closure(entry) {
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

/** gzip -9 of the dist/ files of a closure, concatenated. */
const gz = (mods) => gzipSync(Buffer.concat(mods.map((m) => readFileSync(join(ROOT, 'dist', m)))), { level: 9 }).length;
const entryOf = (sub) => pkg.exports[sub].replace(/^\.\//, '');

const FRONTSITE = ['./lightbox', './dropdown', './menu', './modal', './input-field', './toast', './toggle', './button', './checkbox'];

test('icon closure table (frontsite entries)', () => {
  const rows = [];
  for (const sub of [...FRONTSITE, './icons']) {
    const mods = closure(entryOf(sub));
    rows.push(`${sub.padEnd(14)} ${String(mods.length).padStart(4)} files ${(gz(mods) / 1024).toFixed(1).padStart(6)} KB gz  registry: ${mods.includes(REGISTRY) ? 'yes' : 'no'}`);
  }
  console.log(rows.join('\n'));
});

test('baseline: the full registry is still in every frontsite closure (until per-icon modules land)', () => {
  for (const sub of FRONTSITE) assert.ok(closure(entryOf(sub)).includes(REGISTRY), sub);
});
