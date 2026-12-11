// v0.148.0 (ADR 0054): scripts/check-icon-uses.mjs, the independent detector behind src/icons/icon-uses.json — on
// in-memory fixture packages (checkIconUses) and once on the real tree (the script).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkIconUses } from '../../scripts/check-icon-uses.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const NODES = [['path', { d: 'M5 12h14' }]];
const iconsJson = { icons: { close: { nodes: NODES }, check: { nodes: NODES }, minus: { nodes: NODES } }, aliases: { x: 'close' } };
const RT = "import { tdIcon } from '../icons/icon-runtime.js';\n";
const RUNTIME_SRC = "export function load() { return import('./registry.js'); }\n";
const base = {
  'src/icons/icon-runtime.js': RUNTIME_SRC,
  'src/icons/registry.js': 'export default {};\n',
};
const run = (extra, uses, graph) => {
  const src = { ...base, ...extra };
  return checkIconUses({ files: Object.keys(src), read: (f) => src[f], iconsJson, uses: { 'src/icons/icon-runtime.js': { icons: [] }, ...uses }, graph }).errors;
};

describe('checkIconUses', () => {
  test('a declared literal + its uses import → OK; an undeclared one → error (a)', () => {
    const m = `${RT}import '../icons/uses/m.js';\nexport const a = () => tdIcon('close');\n`;
    assert.deepEqual(run({ 'src/form/m.js': m }, { 'src/form/m.js': { icons: ['close'] } }), []);
    const errs = run({ 'src/form/m.js': `${m}export const b = () => tdIcon('check');\n` }, { 'src/form/m.js': { icons: ['close'] } });
    assert.ok(errs.some((e) => /literal "check" is neither/.test(e)), errs.join('\n'));
  });

  test('a multi-line template literal is read; an alias counts as its target', () => {
    const m = `${RT}import '../icons/uses/m.js';\nexport const h = (v) => \`<span\n  data-td-icon="x"\n  title="\${v}">\n  <i data-td-icon="minus"></i>\`;\n`;
    const errs = run({ 'src/form/m.js': m }, { 'src/form/m.js': { icons: ['close'] } });
    assert.deepEqual(errs.filter((e) => /literal/.test(e)), ['src/form/m.js: literal "minus" is neither in "icons" nor in "notIcons" (src/icons/icon-uses.json)']);
  });

  test('comments are ignored; notIcons passes; a regex literal with quotes does not open a string', () => {
    const m = `${RT}// tdIcon('check')\n/* 'minus' */\nconst re = /['"]close/;\nexport const t = 'check';\n`;
    assert.deepEqual(run({ 'src/form/m.js': m }, { 'src/form/m.js': { icons: [], notIcons: ['check'] } }), []);
  });

  test('a module that only prints a literal (no icon import) needs an entry (b) and its own uses import (c)', () => {
    const m = "export const html = '<span data-td-icon=\"check\"></span>';\n";
    let errs = run({ 'src/form/c.js': m }, {});
    assert.ok(errs.some((e) => /src\/form\/c\.js: core icon names \[check\].*no entry/.test(e)), errs.join('\n'));
    errs = run({ 'src/form/c.js': m }, { 'src/form/c.js': { icons: ['check'] } });
    assert.ok(errs.some((e) => /does not import '\.\.\/icons\/uses\/c\.js'/.test(e)), errs.join('\n'));
    assert.deepEqual(run({ 'src/form/c.js': `import '../icons/uses/c.js';\n${m}` }, { 'src/form/c.js': { icons: ['check'] } }), []);
    // importing the runtime without any literal still needs an entry
    errs = run({ 'src/form/e.js': `${RT}export const f = (n) => tdIcon(n);\n` }, {});
    assert.ok(errs.some((e) => /imports the icon runtime but has no entry/.test(e)), errs.join('\n'));
  });

  test('import edges (d): one dynamic runtime → registry edge; any other edge to the registry / facade fails', () => {
    assert.deepEqual(run({}, {}), []);
    let errs = run({ 'src/form/l.js': "export const l = () => import('../icons/registry.js');\n" }, {});
    assert.ok(errs.some((e) => /src\/form\/l\.js: dynamic import of src\/icons\/registry\.js/.test(e)), errs.join('\n'));
    errs = run({ 'src/form/f.js': "export const l = () => import('../icons/td-icon.js');\n" }, {});
    assert.ok(errs.some((e) => /dynamic import of src\/icons\/td-icon\.js/.test(e)), errs.join('\n'));
    errs = run({ 'src/icons/icon-runtime.js': `import R from './registry.js';\n${RUNTIME_SRC}` }, {});
    assert.ok(errs.some((e) => /icon-runtime\.js: static import of src\/icons\/registry\.js/.test(e)), errs.join('\n'));
    errs = run({ 'src/form/s.js': "export { tdIcon } from '../icons/td-icon.js';\n" }, {});
    assert.ok(errs.some((e) => /src\/form\/s\.js: static import of src\/icons\/td-icon\.js/.test(e)), errs.join('\n'));
    errs = run({}, {}, { 'src/form/z.js': ['src/icons/registry.js'] });
    assert.ok(errs.some((e) => /module-graph\.json: src\/form\/z\.js → src\/icons\/registry\.js/.test(e)), errs.join('\n'));
  });

  test('entries (e): not a core name, duplicate basename, missing module', () => {
    const errs = run({ 'src/a/m.js': "import '../icons/uses/m.js';\n", 'src/b/m.js': "import '../icons/uses/m.js';\n" },
      { 'src/a/m.js': { icons: ['close'] }, 'src/b/m.js': { icons: ['check'] }, 'src/gone.js': { icons: [] }, 'src/c.js': { icons: ['dash'] } });
    assert.ok(errs.some((e) => /share the basename "m"/.test(e)), errs.join('\n'));
    assert.ok(errs.some((e) => /"src\/gone\.js" is not a shipped module/.test(e)), errs.join('\n'));
    assert.ok(errs.some((e) => /"dash" is not a core icon/.test(e)), errs.join('\n'));
  });
});

test('the real tree: scripts/check-icon-uses.mjs passes', () => {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-icon-uses.mjs')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
