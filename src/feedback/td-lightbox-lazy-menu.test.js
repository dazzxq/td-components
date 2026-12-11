// v0.147.0 (K3, dcms2): importing td-lightbox must not statically pull in td-menu.js (81 KB source) — the lightbox's
// two menus import() it on first use. Walks the STATIC import graph (import … from / export … from / bare import) from
// td-lightbox.js; a dynamic import('…') is not an edge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const LIGHTBOX = resolve(here, 'td-lightbox.js');
const MENU = resolve(here, 'td-menu.js');

/** Static relative specifiers of one module (comments stripped first so a commented-out import is no edge). */
function staticImports(file) {
  const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const specs = new Set();
  const re = /(?:^|[;\s])(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?(['"])(\.{1,2}\/[^'"]+)\1/g;
  for (const m of src.matchAll(re)) specs.add(m[2]);
  return [...specs].map((s) => resolve(dirname(file), s));
}

/** Every module statically reachable from `entry` → the path that reached it. */
function reachable(entry) {
  const seen = new Map([[entry, [entry]]]);
  const queue = [entry];
  while (queue.length) {
    const f = queue.shift();
    for (const dep of staticImports(f)) {
      if (seen.has(dep)) continue;
      seen.set(dep, [...seen.get(f), dep]);
      queue.push(dep);
    }
  }
  return seen;
}

test('the walker sees static edges (sanity: td-lightbox → utils, td-menu → download-name)', () => {
  const lb = reachable(LIGHTBOX);
  assert.ok(lb.has(resolve(here, '../utils/layers.js')), 'layers.js reachable');
  assert.ok(lb.has(resolve(here, '../utils/download-name.js')), 'download-name.js reachable');
  assert.ok(reachable(MENU).has(resolve(here, '../utils/download-name.js')), 'td-menu imports download-name.js');
});

test('td-menu.js is not statically reachable from td-lightbox.js', () => {
  const path = reachable(LIGHTBOX).get(MENU);
  assert.equal(path, undefined, `static import chain: ${(path || []).map((p) => p.slice(here.length - 'src/feedback'.length)).join(' → ')}`);
});

test('td-lightbox.js loads td-menu.js with a relative dynamic import (resolves the same in dist/)', () => {
  const src = readFileSync(LIGHTBOX, 'utf8');
  assert.match(src, /import\('\.\/td-menu\.js'\)/);
});

test('td-menu.js still exports sanitizeDownloadName (same function as the util)', async () => {
  const menu = await import('./td-menu.js');
  const util = await import('../utils/download-name.js');
  assert.equal(menu.sanitizeDownloadName, util.sanitizeDownloadName);
  assert.equal(menu.sanitizeDownloadName('a/b:c?.jpg'), 'abc.jpg');
});
