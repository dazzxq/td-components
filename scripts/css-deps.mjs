/**
 * v0.149.0 (K2, ADR 0055): the CSS dependency graph of the per-component stylesheets (dist/css/).
 *
 * src/styles/css-deps.json is written BY HAND and reviewed (like scripts/embed-manifest.json): `base` (the files of
 * dist/css/base.css), `nodes` (<key>: { files, deps } — key = the package export without "./" when there is one;
 * internal nodes: field, check, glass, icon …; a node may have no file of its own and only deps, e.g. input-field),
 * `profiles`, `noCss` (JS exports that need no CSS, with the reason), `unstyledOk` (td-* names a JS closure prints
 * that are styled elsewhere on purpose, with the reason) and `tags` (custom element → key(s), the CSP split gate;
 * `<tag>.<state>` overrides one matrix state whose markup composes other components).
 * The machine never infers the graph; it only checks it (verifyCssDeps, run by check:css-parts and
 * test/css/css-deps.test.js):
 *   1. structure: every manifest file in exactly one node or the base; deps exist; no cycle; layers.css first in the
 *      base; every JS export has a node or a noCss reason; profile keys and tag keys exist;
 *   2. closed tokens: a custom property the closure reads that td.css declares as a TOKEN (on a :root / theme-scope
 *      selector) is declared by the closure; every animation's @keyframes and every queried container name too
 *      (a property td.css only sets on a component's own elements is an instance hook, not a dependency; tokensOk lists
 *      tokens a file reads only in rules for ANOTHER component's elements, with the reason);
 *   3. classes: every td-* class / element name in the source of an export's JS closure (module-graph.json, without
 *      the shared base-element closure and without comments) that td.css styles has a selector in the CSS closure,
 *      except unstyledOk;
 *   4. small base: no .td-* class selector in the base except .td-sr-only.
 * Importing this module builds nothing.
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeCss, walkCss, mask } from './build-embed.mjs';
import { buildStyles, readManifest } from './build-css.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEPS = join(ROOT, 'src', 'styles', 'css-deps.json');
/** The base classes every component extends (their closures are shared infrastructure: press-state selector lists,
 * SSR helpers naming every block); the export's own modules are scanned. */
const INFRA_ENTRIES = ['src/base/td-base-element.js', 'src/base/td-form-element.js'];

/** The reviewed graph. */
export function readCssDeps(path = DEPS) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/**
 * The closure of `keys` as src/styles/-relative files: the base files first (their manifest order), then every file
 * of every node reached through deps, de-duplicated, in manifest order. Throws on an unknown key.
 * @param {string[]} keys
 * @param {object} [deps] readCssDeps()
 * @param {string[]} [order] the manifest file list
 * @returns {string[]}
 */
export function resolveCss(keys, deps = readCssDeps(), order = JSON.parse(readFileSync(join(ROOT, 'src/styles/manifest.json'), 'utf8')).files) {
  const seen = new Set();
  const files = new Set();
  const visit = (k, path) => {
    const node = deps.nodes[k];
    if (!node) throw new Error(`css-deps: unknown key "${k}"${path.length ? ` (from ${path.join(' → ')})` : ''}`);
    if (seen.has(k)) return;
    seen.add(k);
    for (const f of node.files) files.add(f);
    for (const d of node.deps) visit(d, [...path, k]);
  };
  for (const k of keys) visit(k, []);
  const idx = (f) => order.indexOf(f);
  const base = [...deps.base].sort((a, b) => idx(a) - idx(b));
  return [...base, ...[...files].filter((f) => !base.includes(f)).sort((a, b) => idx(a) - idx(b))];
}

/** Every node key reached from `key` (itself included). */
function reach(key, deps) {
  const out = new Set();
  const go = (k) => { if (out.has(k) || !deps.nodes[k]) return; out.add(k); for (const d of deps.nodes[k].deps) go(d); };
  go(key);
  return out;
}

const TOKEN_ITEM = /^(:root|\[data-td-theme)/;
/** Selector list items of a masked prelude (top-level commas). */
function items(masked) {
  const out = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < masked.length; i += 1) {
    const c = masked[i];
    if (c === '(' || c === '[') depth += 1;
    else if (c === ')' || c === ']') depth -= 1;
    else if (c === ',' && depth === 0) { out.push(masked.slice(from, i).trim()); from = i + 1; }
  }
  out.push(masked.slice(from).trim());
  return out.filter(Boolean);
}

/** td-* names in selectors: '.td-x' (class) and 'td-x' (element). */
function selectorNames(css) {
  const out = new Set();
  walkCss(css, {
    selector: (raw, masked) => {
      for (const m of masked.matchAll(/\.(td-[a-z0-9]+(?:(?:-|__|--)[a-z0-9]+)*)(?![\w-])/g)) out.add(`.${m[1]}`);
      for (const m of masked.matchAll(/(^|[^\w.#-])(td-[a-z0-9]+(?:-[a-z0-9]+)*)(?![\w-])/g)) out.add(m[2]);
    },
  });
  return out;
}

/** Custom properties td.css declares as tokens (a :root / [data-td-theme…] item in the rule's selector list). */
function tokenNames(css) {
  const out = new Set();
  walkCss(css, {
    declaration: (raw, masked, ctx) => {
      const k = masked.indexOf(':');
      const name = k < 0 ? '' : masked.slice(0, k).trim();
      if (name.startsWith('--') && items(ctx.rule).some((it) => TOKEN_ITEM.test(it))) out.add(name);
    },
  });
  return out;
}

const stripJs = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

/**
 * Check the graph (see the file comment). `opts` lets tests pass a bad graph / file set.
 * @param {{ deps?: object, root?: string, parts?: Array<{file: string, css: string}>, manifest?: string[],
 *   exports?: Record<string, string>, graph?: Record<string, string[]>, readSource?: (rel: string) => string,
 *   matrixTags?: string[] }} [opts]
 * @returns {Promise<string[]>} errors (empty = ok)
 */
export async function verifyCssDeps(opts = {}) {
  const root = opts.root ?? ROOT;
  const deps = opts.deps ?? readCssDeps(join(root, 'src/styles/css-deps.json'));
  const manifest = opts.manifest ?? (await readManifest()).files;
  const parts = opts.parts ?? (await buildStyles(manifest, { lint: false })).parts;
  const pkg = opts.exports ? null : JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const exportsMap = opts.exports ?? pkg.exports;
  const graph = opts.graph ?? JSON.parse(readFileSync(join(root, 'module-graph.json'), 'utf8')).modules;
  const readSource = opts.readSource ?? ((rel) => readFileSync(join(root, rel), 'utf8'));
  const matrixTags = opts.matrixTags ?? Object.keys(JSON.parse(readFileSync(join(root, 'test/csp/matrix.json'), 'utf8')))
    .filter((k) => !k.startsWith('_'));
  const errors = [];
  const css = Object.fromEntries(parts.map((p) => [p.file, p.css]));
  const nodes = deps.nodes ?? {};

  // 1. structure
  if (!Array.isArray(deps.base) || deps.base[0] !== 'layers.css') errors.push('base: layers.css must be first');
  const owner = new Map();
  for (const f of deps.base ?? []) owner.set(f, [...(owner.get(f) ?? []), 'base']);
  for (const [k, n] of Object.entries(nodes)) {
    if (!Array.isArray(n.files) || !Array.isArray(n.deps)) { errors.push(`node ${k}: needs "files" and "deps" arrays`); continue; }
    if (!n.files.length && !n.deps.length) errors.push(`node ${k}: no file and no dep`);
    for (const f of n.files) owner.set(f, [...(owner.get(f) ?? []), k]);
    for (const d of n.deps) if (!nodes[d]) errors.push(`node ${k}: unknown dep "${d}"`);
  }
  for (const f of manifest) {
    const o = owner.get(f) ?? [];
    if (o.length === 0) errors.push(`${f}: orphan (in manifest.json, in no node and not in the base)`);
    else if (o.length > 1) errors.push(`${f}: in several nodes (${o.join(', ')})`);
  }
  for (const f of owner.keys()) if (!manifest.includes(f)) errors.push(`${f}: not a manifest.json file`);
  const state = new Map();
  const cycle = (k, path) => {
    if (state.get(k) === 2 || !nodes[k]) return;
    if (state.get(k) === 1) { errors.push(`cycle: ${[...path, k].join(' → ')}`); return; }
    state.set(k, 1);
    for (const d of nodes[k].deps ?? []) cycle(d, [...path, k]);
    state.set(k, 2);
  };
  for (const k of Object.keys(nodes)) cycle(k, []);
  if (errors.some((e) => e.startsWith('cycle') || e.includes('unknown dep'))) return errors;
  const noCss = deps.noCss ?? {};
  for (const [sub, target] of Object.entries(exportsMap)) {
    if (typeof target !== 'string' || !/^\.\/src\/.+\.js$/.test(target)) continue;
    const key = sub.replace(/^\.\//, '');
    if (nodes[key] && noCss[sub]) errors.push(`export ${sub}: both a node and a noCss entry`);
    else if (!nodes[key] && !noCss[sub]) errors.push(`export ${sub}: no node "${key}" and no noCss reason`);
  }
  for (const sub of Object.keys(noCss)) if (!exportsMap[sub]) errors.push(`noCss ${sub}: not a package export`);
  for (const [p, keys] of Object.entries(deps.profiles ?? {})) for (const k of keys) if (!nodes[k]) errors.push(`profile ${p}: unknown key "${k}"`);
  for (const [tag, v] of Object.entries(deps.tags ?? {})) {
    for (const k of [].concat(v)) if (!nodes[k]) errors.push(`tags ${tag}: unknown key "${k}"`);
    // "<tag>.<state>": the closure of one matrix state whose markup composes other components
    if (tag.includes('.') && !matrixTags.includes(tag.split('.')[0])) errors.push(`tags ${tag}: ${tag.split('.')[0]} is not a CSP matrix component`);
  }
  for (const tag of matrixTags) if (!Object.hasOwn(deps.tags ?? {}, tag)) errors.push(`tags: CSP matrix component ${tag} has no key`);

  // 4. small base
  for (const f of deps.base ?? []) {
    for (const n of selectorNames(css[f] ?? '')) if (n.startsWith('.td-') && n !== '.td-sr-only') errors.push(`base ${f}: class selector ${n}`);
  }

  // 2. closed tokens / keyframes / containers
  const tokensOk = deps.tokensOk ?? {};
  const all = Object.values(css).join('\n');
  const tokens = tokenNames(all);
  const allFacts = analyzeCss(all);
  const named = new Map();
  for (const f of manifest) named.set(f, selectorNames(css[f] ?? ''));
  for (const k of Object.keys(nodes)) {
    const files = resolveCss([k], deps, manifest);
    const facts = analyzeCss(files.map((f) => css[f] ?? '').join('\n'));
    const missing = [...facts.referenced].filter((v) => tokens.has(v) && !facts.declared.has(v) && !Object.hasOwn(tokensOk, v)).sort();
    if (missing.length) errors.push(`node ${k}: reads token(s) its closure does not declare: ${missing.join(', ')}`);
    const kf = [...facts.animations].filter((a) => allFacts.keyframes.has(a) && !facts.keyframes.has(a));
    if (kf.length) errors.push(`node ${k}: @keyframes outside the closure: ${kf.join(', ')}`);
    const cq = [...facts.containerQueries].filter((c) => allFacts.containerNames.has(c) && !facts.containerNames.has(c));
    if (cq.length) errors.push(`node ${k}: container name(s) outside the closure: ${cq.join(', ')}`);
  }

  // 3. classes of the JS closure
  const styled = new Set([...named.values()].flatMap((s) => [...s]));
  // module-graph.json lists the DIRECT static imports of each module: walk it for the closure
  const closureOf = (entry) => {
    const seen = new Set([entry]);
    const stack = [entry];
    while (stack.length) for (const d of graph[stack.pop()] ?? []) if (!seen.has(d)) { seen.add(d); stack.push(d); }
    return seen;
  };
  const infra = new Set(INFRA_ENTRIES.flatMap((e) => [...closureOf(e)]));
  const unstyledOk = deps.unstyledOk ?? {};
  const okName = (key, name) => Object.hasOwn(unstyledOk['*'] ?? {}, name) || Object.hasOwn(unstyledOk[key] ?? {}, name);
  for (const [sub, target] of Object.entries(exportsMap)) {
    const key = sub.replace(/^\.\//, '');
    if (!nodes[key] || typeof target !== 'string' || !target.endsWith('.js')) continue;
    const entry = target.slice(2);
    const mods = [...closureOf(entry)].filter((m) => m === entry || !infra.has(m));
    const have = new Set(resolveCss([key], deps, manifest).flatMap((f) => [...(named.get(f) ?? [])]));
    const lack = new Set();
    for (const m of mods) {
      let src;
      try { src = stripJs(readSource(m)); } catch { continue; }
      // (?<![\w-]): not a custom property name (`--td-alert-${v}-bg` in src/theme/tokens.js is no class)
        for (const mt of src.matchAll(/(?<![\w-])td-[a-z0-9]+(?:(?:-|__|--)[a-z0-9]+)*/g)) {
        for (const n of [`.${mt[0]}`, mt[0]]) if (styled.has(n) && !have.has(n) && !okName(key, mt[0])) lack.add(n);
      }
    }
    if (lack.size) errors.push(`node ${key}: its JS prints td-* names styled outside its CSS closure: ${[...lack].sort().join(', ')}`);
  }
  return errors;
}

/** For tests / tools: the reached keys of one key. */
export { reach };
