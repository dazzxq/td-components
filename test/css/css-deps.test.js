// v0.149.0 (K2, ADR 0055): src/styles/css-deps.json is consistent (scripts/css-deps.mjs verifyCssDeps), and each rule
// of the checker fails on a bad fixture (missing dep, cycle, dangling token, class outside the closure, orphan file …).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readCssDeps, resolveCss, verifyCssDeps } from '../../scripts/css-deps.mjs';

test('the shipped graph passes every rule', async () => {
  assert.deepEqual(await verifyCssDeps(), []);
});

test('resolveCss: base first, then the closure de-duplicated in manifest order; unknown key throws', () => {
  const deps = readCssDeps();
  const files = resolveCss(['dropdown', 'button'], deps);
  assert.deepEqual(files.slice(0, 4), ['layers.css', 'tokens.css', 'theme-dark.css', 'utilities.css']);
  assert.equal(new Set(files).size, files.length);
  const order = files.slice(4);
  assert.ok(order.includes('components/button.css') && order.includes('components/dropdown.css') && order.includes('glass.css'));
  assert.ok(order.indexOf('glass.css') < order.indexOf('components/button.css'), 'manifest order');
  assert.deepEqual(resolveCss(['button', 'dropdown'], deps), files, 'key order does not matter');
  assert.throws(() => resolveCss(['nope'], deps), /unknown key "nope"/);
});

test('the frontsite profile only names existing keys and includes the lightbox → menu dependency', () => {
  const deps = readCssDeps();
  const files = resolveCss(deps.profiles.frontsite, deps);
  for (const f of ['components/lightbox.css', 'components/menu.css', 'components/field.css', 'components/checkbox.css',
    'components/switch.css', 'components/button.css', 'components/dropdown.css', 'components/native-select.css',
    'components/modal.css', 'glass.css', 'components/icon.css']) assert.ok(files.includes(f), f);
  assert.ok(resolveCss(['lightbox'], deps).includes('components/menu.css'), 'lightbox needs menu.css (td-menu is loaded lazily)');
});

test('K10: the lightbox closure has no button.css / spinner.css (it prints .td-lightbox__btn, never .td-btn / .td-spinner)', async () => {
  const deps = readCssDeps();
  const files = resolveCss(['lightbox'], deps);
  assert.ok(!files.includes('components/button.css') && !files.includes('components/spinner.css'), files.join(', '));
  for (const f of ['glass.css', 'components/icon.css', 'components/menu.css', 'components/check.css', 'components/lightbox.css']) assert.ok(files.includes(f), f);
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../src/feedback/td-lightbox.js', import.meta.url), 'utf8');
  assert.ok(!/td-btn|td-button|['"`\s]td-spinner/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')), 'td-lightbox.js prints no kit button / spinner class');
  assert.ok(resolveCss(['button'], deps).includes('components/button.css'), 'the button key still has it');
  assert.ok(deps.profiles.frontsite.includes('button'), 'frontsite profile keeps button explicitly');
});

test('K11: "check" is the shared tick mark (not td-checkbox); "checkbox" is a separate key that includes it; the old key + file stay', async () => {
  const { readFileSync } = await import('node:fs');
  const deps = readCssDeps();
  assert.deepEqual(deps.nodes.check.files, ['components/check.css']);
  assert.ok(deps.nodes.checkbox.deps.includes('check'));
  assert.deepEqual(deps.nodes.checkbox.files, ['components/checkbox.css']);
  const css = readFileSync(new URL('../../src/styles/components/check.css', import.meta.url), 'utf8');
  assert.ok(/\.td-check\b/.test(css) && /\.td-checkbox__mark/.test(css));
  assert.ok(!/\.td-checkbox(?![\w-])/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'check.css styles no .td-checkbox root (that is checkbox.css)');
  const manifest = JSON.parse(readFileSync(new URL('../../dist/css/manifest.json', import.meta.url), 'utf8'));
  assert.deepEqual(manifest.components.check, ['base.css', 'components/check.css']);
  assert.ok(manifest.components.checkbox.includes('components/check.css') && manifest.components.checkbox.includes('components/checkbox.css'));
});

// ---- bad fixtures -------------------------------------------------------------------------------------------------
const MANIFEST = ['layers.css', 'tokens.css', 'components/a.css', 'components/b.css', 'utilities.css'];
const PARTS = {
  'layers.css': '@layer td.tokens, td.component, td.utilities;',
  'tokens.css': '@layer td.tokens { :root { --td-core: 1px; } }',
  'components/a.css': '@layer td.tokens { :root { --td-a-size: 2px; } } @layer td.component { .td-a { width: var(--td-a-size); height: var(--td-core); container-name: td-a; } @keyframes td-a-spin { to { opacity: 0; } } }',
  'components/b.css': '@layer td.component { .td-b { width: var(--td-a-size); animation: td-a-spin 1s; } @container td-a (min-width: 1px) { .td-b { color: red; } } .td-b--hook { margin: var(--td-b-hook, 0); } }',
  'utilities.css': '@layer td.utilities { .td-sr-only { position: absolute; } }',
};
const SRC = { 'src/a.js': "el.className = 'td-a';", 'src/b.js': "el.className = 'td-b'; other.className = 'td-a';" };
const good = () => ({
  base: ['layers.css', 'tokens.css', 'utilities.css'],
  nodes: { a: { files: ['components/a.css'], deps: [] }, b: { files: ['components/b.css'], deps: ['a'] } },
  profiles: { p: ['b'] },
  noCss: {},
  unstyledOk: {},
  tags: { 'td-a': 'a' },
});
const run = (deps, { manifest = MANIFEST, parts = PARTS, exports = { './a': './src/a.js', './b': './src/b.js' }, tags = ['td-a'],
  graph = { 'src/a.js': [], 'src/b.js': [] }, src = SRC } = {}) =>
  verifyCssDeps({
    deps,
    manifest,
    parts: manifest.map((file) => ({ file, css: parts[file] ?? '' })),
    exports,
    graph,
    readSource: (rel) => src[rel] ?? '',
    matrixTags: tags,
  });

test('fixture: the good graph passes', async () => {
  assert.deepEqual(await run(good()), []);
});

test('rule 1: orphan file, file in two nodes, unknown dep, cycle, base order, export without node, bad profile / tag', async () => {
  let d = good(); d.nodes.b.files = [];  d.nodes.b.deps = ['a'];
  assert.match((await run(d)).join('\n'), /components\/b\.css: orphan/);
  d = good(); d.nodes.a.files.push('components/b.css');
  assert.match((await run(d)).join('\n'), /in several nodes/);
  d = good(); d.nodes.b.deps.push('zzz');
  assert.match((await run(d)).join('\n'), /unknown dep "zzz"/);
  d = good(); d.nodes.a.deps.push('b');
  assert.match((await run(d)).join('\n'), /cycle: /);
  d = good(); d.base = ['tokens.css', 'layers.css', 'utilities.css'];
  assert.match((await run(d)).join('\n'), /layers\.css must be first/);
  d = good();
  assert.match((await run(d, { exports: { './a': './src/a.js', './b': './src/b.js', './c': './src/c.js' } })).join('\n'), /export \.\/c: no node/);
  d = good(); d.profiles.p.push('nope');
  assert.match((await run(d)).join('\n'), /profile p: unknown key "nope"/);
  assert.match((await run(good(), { tags: ['td-a', 'td-z'] })).join('\n'), /td-z has no key/);
});

test('rule 2: a token, keyframes or container name outside the closure', async () => {
  const d = good(); d.nodes.b.deps = [];
  const errs = (await run(d)).join('\n');
  assert.match(errs, /node b: reads token\(s\) its closure does not declare: --td-a-size/);
  assert.match(errs, /node b: @keyframes outside the closure: td-a-spin/);
  assert.match(errs, /node b: container name\(s\) outside the closure: td-a/);
  assert.doesNotMatch(errs, /--td-b-hook/, 'a property td.css never declares is a hook, not a dependency');
  d.tokensOk = { '--td-a-size': 'fixture' };
  assert.doesNotMatch((await run(d)).join('\n'), /--td-a-size/);
});

test('rule 3: a class the JS prints that is styled outside the closure (unless unstyledOk)', async () => {
  const parts = { ...PARTS, 'components/b.css': '@layer td.component { .td-b { color: red; } }' };
  const d = good(); d.nodes.b.deps = [];
  assert.match((await run(d, { parts })).join('\n'), /node b: its JS prints td-\* names styled outside its CSS closure: \.td-a/);
  d.unstyledOk = { b: { 'td-a': 'fixture' } };
  assert.deepEqual(await run(d, { parts }), []);
  d.unstyledOk = { '*': { 'td-a': 'fixture' } };
  assert.deepEqual(await run(d, { parts }), []);
});

test('rule 4: a component class selector in the base', async () => {
  const parts = { ...PARTS, 'tokens.css': '@layer td.tokens { :root { --td-core: 1px; } } .td-leak { color: red; }' };
  assert.match((await run(good(), { parts })).join('\n'), /base tokens\.css: class selector \.td-leak/);
});

test('rule 3 walks the module graph (direct imports per module) and ignores custom property names', async () => {
  // a.js → util.js → deep.js; deep.js prints .td-b, which is outside a's closure
  const graph = { 'src/a.js': ['src/util.js'], 'src/util.js': ['src/deep.js'], 'src/deep.js': [], 'src/b.js': [] };
  const src = { ...SRC, 'src/util.js': '', 'src/deep.js': "el.className = 'td-b';" };
  assert.match((await run(good(), { graph, src })).join('\n'), /node a: its JS prints .*\.td-b/);
  // a token name built in JS (--td-b-${v}) is no class
  const tokenOnly = { ...src, 'src/deep.js': "const n = `--td-b-${v}`; const m = '--td-b';" };
  assert.deepEqual(await run(good(), { graph, src: tokenOnly }), []);
});

test('tags: "<tag>.<state>" overrides must name a CSP matrix component', async () => {
  const d = good(); d.tags['td-a.open'] = ['a', 'b'];
  assert.deepEqual(await run(d), []);
  d.tags['td-z.open'] = 'a';
  assert.match((await run(d)).join('\n'), /tags td-z\.open: td-z is not a CSP matrix component/);
});
