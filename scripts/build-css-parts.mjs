#!/usr/bin/env node
/**
 * v0.149.0 (K2, ADR 0055): the per-component stylesheets of dist/css/ (owned by this script, like dist/embed/ is
 * owned by build-embed.mjs).
 *   node scripts/build-css-parts.mjs          → write dist/css/ (and remove files that are no longer outputs)
 *   node scripts/build-css-parts.mjs --check  → check:css-parts: src/styles/css-deps.json passes verifyCssDeps
 *                                               (scripts/css-deps.mjs), every output is fresh byte for byte, dist/css/
 *                                               holds nothing else, every manifest path exists, and the parts are
 *                                               equivalent to dist/td.css (equivalence below)
 *
 * The SAME per-file pipeline as td.css (build-css.mjs buildStyles over manifest.json), each file minified on its own by
 * esbuild (build-dist's TARGET):
 *   dist/css/base.css                 layers.css + tokens.css + theme-dark.css + utilities.css (css-deps.json "base")
 *                                     — the only file with the `@layer td.tokens, td.component, td.utilities;` order
 *                                     statement: it MUST be the first kit stylesheet of a page;
 *   dist/css/components/<file>.css    one file per other manifest file (glass.css → components/glass.css);
 *   dist/css/profiles/<name>.css      the bytes of base.css + every file of the profile closure, concatenated (≡ the links);
 *   dist/css/manifest.json            { schema, version, order, components: { <key>: [closure, base.css first] }, profiles }.
 * Deterministic: pinned esbuild, LF, no timestamps.
 */
import { existsSync, lstatSync, readdirSync, rmSync, realpathSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, relative, sep } from 'node:path';
import * as esbuild from 'esbuild';
import { buildStyles, readManifest } from './build-css.mjs';
import { readCssDeps, resolveCss, verifyCssDeps } from './css-deps.mjs';
import { declarations, TARGET } from './build-embed.mjs';
import { readGenerated, writeGenerated, assertSafeTarget } from './safe-file.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OUT_DIR = 'dist/css';
const toPosix = (p) => p.split(sep).join('/');

/** dist/css/-relative output path of a src/styles/ file that is not in the base. */
export const partPath = (file) => `components/${file.replace(/^components\//, '')}`;

async function minify(css, name) {
  const out = await esbuild.transform(css, { loader: 'css', minify: true, target: TARGET, charset: 'utf8', logLevel: 'silent' });
  if (out.warnings.length) {
    const text = await esbuild.formatMessages(out.warnings, { kind: 'warning' });
    throw new Error(`build-css-parts: esbuild warnings in ${name} (treated as errors):\n${text.join('\n')}`);
  }
  const code = out.code.trimEnd();
  return code ? `${code}\n` : '';
}

/**
 * Build every output in memory.
 * @returns {Promise<{ files: Map<string, string>, manifest: object }>} files: dist/css/-relative path → content
 */
export async function buildCssParts({ root = ROOT } = {}) {
  const manifest = (await readManifest()).files;
  const deps = readCssDeps(join(root, 'src/styles/css-deps.json'));
  const pkg = JSON.parse(readGenerated(root, join(root, 'package.json')));
  const { parts } = await buildStyles(manifest, { lint: false }); // td.css lints the same sources (check:css)
  const css = Object.fromEntries(parts.map((p) => [p.file, p.css]));
  const base = manifest.filter((f) => deps.base.includes(f));
  const files = new Map();
  files.set('base.css', await minify(base.map((f) => `/* ---- src/styles/${f} ---- */\n${css[f]}\n`).join('\n'), 'base.css'));
  const order = ['base.css'];
  for (const f of manifest) {
    if (deps.base.includes(f)) continue;
    const out = partPath(f);
    files.set(out, await minify(css[f], f));
    order.push(out);
  }
  const outOf = (f) => (deps.base.includes(f) ? 'base.css' : partPath(f));
  const closure = (keys) => [...new Set(resolveCss(keys, deps, manifest).map(outOf))];
  const components = Object.fromEntries(Object.keys(deps.nodes).sort().map((k) => [k, closure([k])]));
  const profiles = {};
  for (const [name, keys] of Object.entries(deps.profiles ?? {})) {
    const rel = `profiles/${name}.css`;
    files.set(rel, closure(keys).map((p) => files.get(p)).join(''));
    profiles[name] = rel;
  }
  const out = { schema: 1, version: pkg.version, order, components, profiles };
  files.set('manifest.json', `${JSON.stringify(out, null, 2)}\n`);
  return { files, manifest: out };
}

/**
 * Equivalence with dist/td.css: base.css + every part in `order`, concatenated, declares — per cascade layer, in the
 * same order inside each layer — exactly what dist/td.css declares (td.utilities sits in base.css; it is a layer of its
 * own, so moving it changes nothing).
 * @returns {string[]} errors
 */
export function equivalence(files, distCss) {
  const order = JSON.parse(files.get('manifest.json')).order;
  const byLayer = (css) => {
    const m = new Map();
    for (const d of declarations(css)) {
      const layer = d.conditions.find((c) => /^@layer\b/.test(c)) ?? '(none)';
      const key = JSON.stringify([d.conditions, d.items, d.name, d.value]);
      if (!m.has(layer)) m.set(layer, []);
      m.get(layer).push(key);
    }
    return m;
  };
  const a = byLayer(order.map((p) => files.get(p)).join(''));
  const b = byLayer(distCss);
  const errors = [];
  for (const layer of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(layer) ?? [];
    const y = b.get(layer) ?? [];
    if (x.length !== y.length) { errors.push(`${layer}: ${x.length} declarations in the parts, ${y.length} in dist/td.css`); continue; }
    const i = x.findIndex((k, j) => k !== y[j]);
    if (i >= 0) errors.push(`${layer}: declaration #${i} differs — parts ${x[i]} vs dist/td.css ${y[i]}`);
  }
  return errors;
}

/** Files under dist/css/ now (dist/css/-relative), refusing symbolic links. */
function onDisk(root) {
  const dir = join(root, OUT_DIR);
  if (!existsSync(dir)) return [];
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const st = lstatSync(p);
      if (st.isSymbolicLink()) throw new Error(`${toPosix(relative(root, p))} is a symbolic link — refusing to touch it`);
      if (st.isDirectory()) walk(p);
      else out.push(toPosix(relative(dir, p)));
    }
  };
  walk(dir);
  return out;
}

async function main() {
  const check = process.argv.includes('--check');
  let built;
  try {
    built = await buildCssParts();
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
  const { files, manifest } = built;
  const errors = (await verifyCssDeps()).map((e) => `css-deps.json: ${e}`);
  for (const rel of [...Object.values(manifest.components).flat(), ...Object.values(manifest.profiles)]) {
    if (!files.has(rel)) errors.push(`manifest.json names ${rel}, which is not an output`);
  }
  const existing = onDisk(ROOT);
  if (check) {
    for (const [rel, content] of files) {
      const cur = readGenerated(ROOT, join(ROOT, OUT_DIR, rel));
      if (!cur) errors.push(`${OUT_DIR}/${rel} is missing — run npm run build:css-parts`);
      else if (cur !== content) errors.push(`${OUT_DIR}/${rel} is stale — run npm run build:css-parts`);
    }
    for (const rel of existing) if (!files.has(rel)) errors.push(`${OUT_DIR}/${rel} is not a build output — remove it`);
    errors.push(...equivalence(files, readGenerated(ROOT, join(ROOT, 'dist/td.css'))).map((e) => `equivalence with dist/td.css: ${e}`));
    if (errors.length) {
      console.error(`css-parts check failed:\n  ${errors.join('\n  ')}`);
      process.exit(1);
    }
    console.log(`css-parts check OK: ${files.size} files in ${OUT_DIR}/ (${Object.keys(manifest.components).length} keys)`);
    return;
  }
  if (errors.length) {
    console.error(`build-css-parts failed:\n  ${errors.join('\n  ')}`);
    process.exit(1);
  }
  let written = 0;
  for (const [rel, content] of files) {
    const file = join(ROOT, OUT_DIR, rel);
    if (readGenerated(ROOT, file) === content) continue;
    writeGenerated(ROOT, file, content);
    written += 1;
  }
  let removed = 0;
  const realOut = realpathSync(join(ROOT, OUT_DIR));
  for (const rel of existing) {
    if (files.has(rel)) continue;
    const file = join(ROOT, OUT_DIR, rel);
    assertSafeTarget(ROOT, file);
    if (!realpathSync(dirname(file)).startsWith(realOut)) throw new Error(`refusing to remove ${file}`);
    rmSync(file);
    removed += 1;
  }
  console.log(`css-parts: ${files.size} files in ${OUT_DIR}/ (${written} written, ${removed} removed)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
