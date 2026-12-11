#!/usr/bin/env node
/**
 * v0.148.0 (ADR 0054): the INDEPENDENT detector of src/icons/icon-uses.json (it shares no code with the generator in
 * scripts/build-icons.mjs). Run by `npm run check:icons`.
 *
 * For EVERY shipped module (build-dist's rule, minus the generated icon modules and *.fixture.js): comments are dropped
 * (esbuild, whitespace-minified, no legal comments), then every string literal and every static chunk of a template
 * literal is cut into words ([A-Za-z0-9_-]+); a word equal to a core icon name or an alias (alias → its target) is a
 * "literal". Fails when:
 *   (a) a literal is neither in the module's `icons` nor in its `notIcons`;
 *   (b) a module imports the icon runtime, or has a literal outside `notIcons`, without an entry;
 *   (c) a module with non-empty `icons` does not itself import its `../icons/uses/<basename>.js`;
 *   (d) a static import of td-icon.js / registry.js outside the allowlist, a dynamic import of registry.js other than the
 *       ONE edge icon-runtime.js → ./registry.js, any dynamic import of td-icon.js; module-graph.json (the static graph)
 *       with registry.js below a module outside the allowlist;
 *   (e) an `icons` / `notIcons` name that is not a core icon, two entries with the same basename, an entry whose module
 *       does not exist (or is not shipped).
 *
 *   node scripts/check-icon-uses.mjs [--root <dir>] [--seed]   (--seed: print every module's literals as JSON, no checks)
 */
import { readFileSync, readdirSync, lstatSync, existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve, sep, posix } from 'node:path';
import * as esbuild from 'esbuild';

const FACADE = 'src/icons/td-icon.js';
const REGISTRY = 'src/icons/registry.js';
const RUNTIME = 'src/icons/icon-runtime.js';
/** static edges to the facade / the full registry that are allowed (importer → target) */
const STATIC_ALLOW = new Set([
  `${FACADE} → ${REGISTRY}`,
  `src/form/td-icon-picker.js → ${FACADE}`, `src/form/td-icon-picker.js → ${REGISTRY}`,
  `src/embed/index.js → ${FACADE}`,
  `index.js → ${FACADE}`,
]);
const DYNAMIC_ALLOW = new Set([`${RUNTIME} → ${REGISTRY}`]);

const toPosix = (p) => p.split(sep).join('/');

function isShippedModule(rel) {
  if (rel === 'index.js') return true;
  return rel.startsWith('src/') && rel.endsWith('.js') && !/\.(test|browser-test|stories)\.js$/.test(rel) && !/\.spec\./.test(rel);
}
const GENERATED = (rel) => rel === REGISTRY || rel === 'src/icons/core-names.js' || rel === 'src/icons/icons-search.js'
  || rel.startsWith('src/icons/core/') || rel.startsWith('src/icons/uses/') || rel.endsWith('.fixture.js');

function walk(root, dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) walk(root, p, out);
    else out.push(toPosix(relative(root, p)));
  }
  return out;
}

/**
 * Strings + template chunks of comment-free code. A tiny lexer over esbuild's whitespace-minified output: quotes,
 * templates with nested ${…}, regular expression literals (after an operator / punctuation / keyword).
 * @returns {{ strings: string[], dynamic: string[], statics: string[] }}
 */
export function lex(code) {
  const strings = [];
  let i = 0;
  const n = code.length;
  const REGEX_BEFORE = /[(,=:[!&|?{};+\-*%<>~^]$|(?:^|[^\w$])(?:return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$/;
  const readQuoted = (q) => {
    let s = '';
    i += 1;
    while (i < n && code[i] !== q) {
      if (code[i] === '\\') { s += code[i + 1] ?? ''; i += 2; } else { s += code[i]; i += 1; }
    }
    i += 1;
    return s;
  };
  const readTemplate = () => {
    // at the opening backtick; pushes each static chunk, lexes each ${…} as code
    i += 1;
    let chunk = '';
    while (i < n) {
      const c = code[i];
      if (c === '\\') { chunk += code[i + 1] ?? ''; i += 2; continue; }
      if (c === '`') { i += 1; break; }
      if (c === '$' && code[i + 1] === '{') {
        strings.push(chunk);
        chunk = '';
        i += 2;
        lexCode(1);
        continue;
      }
      chunk += c;
      i += 1;
    }
    strings.push(chunk);
  };
  const lexCode = (depth) => {
    let prev = '';
    while (i < n) {
      const c = code[i];
      if (c === '"' || c === "'") { strings.push(readQuoted(c)); prev = 'a'; continue; }
      if (c === '`') { readTemplate(); prev = 'a'; continue; }
      if (c === '{') { depth += 1; prev = c; i += 1; continue; }
      if (c === '}') {
        depth -= 1;
        i += 1;
        if (depth === 0) return; // end of a template ${…}
        prev = c;
        continue;
      }
      if (c === '/' && REGEX_BEFORE.test(code.slice(Math.max(0, i - 8), i).trimEnd() || '(')) {
        // regular expression literal: skip it (a quote inside must not open a string)
        i += 1;
        let cls = false;
        while (i < n) {
          const d = code[i];
          if (d === '\\') { i += 2; continue; }
          if (d === '[') cls = true;
          else if (d === ']') cls = false;
          else if (d === '/' && !cls) { i += 1; break; }
          else if (d === '\n') break;
          i += 1;
        }
        while (i < n && /[a-z]/.test(code[i])) i += 1;
        prev = 'a';
        continue;
      }
      prev = c;
      i += 1;
    }
    return prev;
  };
  lexCode(Infinity);
  const statics = [];
  const dynamic = [];
  for (const m of code.matchAll(/(?:^|[;}\s])(?:import|export)\b[^;'"()]*?\bfrom\s*(["'])([^"']+)\1/g)) statics.push(m[2]);
  for (const m of code.matchAll(/(?:^|[;}\s])import\s*(["'])([^"']+)\1/g)) statics.push(m[2]);
  for (const m of code.matchAll(/\bimport\s*\(\s*(["'`])([^"'`]+)\1\s*\)/g)) dynamic.push(m[2]);
  return { strings, statics, dynamic };
}

/** Comment-free code of a module (esbuild: whitespace minified, legal comments dropped, names kept). */
export function stripComments(source) {
  return esbuild.transformSync(source, { loader: 'js', minifyWhitespace: true, legalComments: 'none', format: 'esm', charset: 'utf8' }).code;
}

/**
 * Run every check. `files`: package-relative paths; `read(rel)` → source; `uses` = parsed icon-uses.json;
 * `graph` = module-graph.json `modules` (optional).
 * @returns {{ errors: string[], found: Record<string, string[]> }}
 */
export function checkIconUses({ files, read, iconsJson, uses, graph }) {
  const errors = [];
  const coreNames = new Set(Object.keys(iconsJson.icons));
  const aliases = new Map(Object.entries(iconsJson.aliases ?? {}));
  const shipped = files.filter((f) => isShippedModule(f) && !GENERATED(f));
  const shippedSet = new Set(files.filter(isShippedModule));
  const entries = uses && typeof uses === 'object' ? Object.fromEntries(Object.entries(uses).filter(([k]) => !k.startsWith('$'))) : {};
  const found = {};

  // (e) entries
  const byBase = new Map();
  for (const [mod, e] of Object.entries(entries)) {
    if (!shippedSet.has(mod) || GENERATED(mod)) errors.push(`icon-uses.json: "${mod}" is not a shipped module`);
    if (!e || !Array.isArray(e.icons) || (e.notIcons !== undefined && !Array.isArray(e.notIcons))) {
      errors.push(`icon-uses.json: "${mod}" must be { "icons": [...], "notIcons"?: [...] }`);
      continue;
    }
    for (const k of ['icons', 'notIcons']) {
      for (const name of e[k] ?? []) if (!coreNames.has(name)) errors.push(`icon-uses.json: "${mod}" ${k}: "${name}" is not a core icon`);
    }
    if (e.icons.length) {
      const base = posix.basename(mod, '.js');
      if (byBase.has(base)) errors.push(`icon-uses.json: "${mod}" and "${byBase.get(base)}" share the basename "${base}" (one uses/${base}.js)`);
      byBase.set(base, mod);
    }
  }

  for (const rel of shipped) {
    const code = stripComments(read(rel));
    const { strings, statics, dynamic } = lex(code);
    const lits = new Set();
    for (const s of strings) {
      for (const w of s.match(/[A-Za-z0-9_-]+/g) ?? []) {
        if (coreNames.has(w)) lits.add(w);
        else if (aliases.has(w)) lits.add(aliases.get(w));
      }
    }
    found[rel] = [...lits].sort();
    const e = entries[rel];
    const icons = new Set(e?.icons ?? []);
    const not = new Set(e?.notIcons ?? []);
    // (d) edges
    const target = (spec) => (spec.startsWith('.') ? posix.normalize(posix.join(posix.dirname(rel), spec)) : spec);
    let importsRuntime = false;
    for (const spec of statics) {
      const t = target(spec);
      if (t === RUNTIME) importsRuntime = true;
      if ((t === FACADE || t === REGISTRY) && !STATIC_ALLOW.has(`${rel} → ${t}`)) errors.push(`${rel}: static import of ${t} (only the full facade / icon picker / barrel / embed entry may)`);
    }
    for (const spec of dynamic) {
      const t = target(spec);
      if ((t === FACADE || t === REGISTRY) && !DYNAMIC_ALLOW.has(`${rel} → ${t}`)) errors.push(`${rel}: dynamic import of ${t} (only icon-runtime.js → ./registry.js)`);
    }
    if (rel === RUNTIME && dynamic.filter((s) => target(s) === REGISTRY).length !== 1) errors.push(`${RUNTIME}: expected exactly one dynamic import of ./registry.js`);
    // (a) / (b)
    if (!e) {
      if (importsRuntime) errors.push(`${rel}: imports the icon runtime but has no entry in src/icons/icon-uses.json`);
      else if (lits.size) errors.push(`${rel}: core icon names [${[...lits].join(', ')}] in its literals but no entry in src/icons/icon-uses.json`);
      continue;
    }
    for (const name of lits) {
      if (!icons.has(name) && !not.has(name)) errors.push(`${rel}: literal "${name}" is neither in "icons" nor in "notIcons" (src/icons/icon-uses.json)`);
    }
    // (c) owns its uses import
    if (icons.size) {
      let spec = posix.relative(posix.dirname(rel), `src/icons/uses/${posix.basename(rel, '.js')}.js`);
      if (!spec.startsWith('.')) spec = `./${spec}`;
      if (!statics.includes(spec)) errors.push(`${rel}: has icons but does not import '${spec}'`);
    }
  }
  // (d) static graph: registry.js only below the allowlist
  if (graph) {
    for (const [mod, deps] of Object.entries(graph)) {
      for (const t of deps) {
        if ((t === REGISTRY || t === FACADE) && !STATIC_ALLOW.has(`${mod} → ${t}`)) errors.push(`module-graph.json: ${mod} → ${t} (not allowed)`);
      }
    }
  }
  return { errors, found };
}

const isMain = process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const rootArg = process.argv.indexOf('--root');
  const ROOT = realpathSync(rootArg > 0 ? resolve(process.argv[rootArg + 1]) : join(dirname(fileURLToPath(import.meta.url)), '..'));
  const json = (rel) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
  const files = ['index.js', ...walk(ROOT, join(ROOT, 'src'))].filter((f) => existsSync(join(ROOT, f)));
  const usesPath = join(ROOT, 'src/icons/icon-uses.json');
  const graphPath = join(ROOT, 'module-graph.json');
  const res = checkIconUses({
    files,
    read: (rel) => readFileSync(join(ROOT, rel), 'utf8'),
    iconsJson: json('src/icons/icons.json'),
    uses: existsSync(usesPath) ? json('src/icons/icon-uses.json') : {},
    graph: existsSync(graphPath) ? json('module-graph.json').modules : null,
  });
  if (process.argv.includes('--seed')) {
    console.log(JSON.stringify(Object.fromEntries(Object.entries(res.found).filter(([, v]) => v.length)), null, 2));
    process.exit(0);
  }
  if (res.errors.length) {
    console.error(`icon uses check failed:\n  ${res.errors.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`icon uses check OK: ${Object.keys(res.found).length} modules scanned`);
}
