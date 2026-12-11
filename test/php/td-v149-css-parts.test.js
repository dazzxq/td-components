// v0.149.0 (K2, ADR 0055) — PHP side of the per-component stylesheets: Td::cssFiles() / Td::stylesheetTags() /
// td_stylesheet_tags() read {kitDir}/dist/css/manifest.json. Fixture kit directories are created in os.tmpdir().
import { test, describe, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HAS_PHP, ROOT, runPhp } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };
const BASE = '/vendor/td/0.149.0';
const PKG = { name: '@dazzxq/td-components', exports: { '.': './index.js' } };

const tmpDirs = [];
after(() => { for (const d of tmpDirs) rmSync(d, { recursive: true, force: true }); });

const MANIFEST = {
  schema: 1,
  version: '0.149.0',
  order: ['base.css', 'components/glass.css', 'components/icon.css', 'components/field.css', 'components/button.css'],
  components: {
    glass: ['base.css', 'components/glass.css'],
    icon: ['base.css', 'components/icon.css'],
    'input-field': ['base.css', 'components/icon.css', 'components/field.css'],
    button: ['base.css', 'components/glass.css', 'components/icon.css', 'components/button.css'],
  },
  profiles: { frontsite: 'profiles/frontsite.css' },
};

/** A fixture kit directory with dist/css/manifest.json (object → JSON, string → raw file, null → none). */
function fixtureKit(manifest) {
  const dir = mkdtempSync(join(tmpdir(), 'td-v149-'));
  tmpDirs.push(dir);
  writeFileSync(join(dir, 'package.json'), JSON.stringify(PKG));
  mkdirSync(join(dir, 'dist', 'css'), { recursive: true });
  writeFileSync(join(dir, 'dist', 'td.css'), '');
  if (manifest !== null) {
    writeFileSync(join(dir, 'dist', 'css', 'manifest.json'), typeof manifest === 'string' ? manifest : JSON.stringify(manifest));
  }
  return dir;
}
const link = (p, nonce = '') => `<link rel="stylesheet" href="${BASE}/dist/css/${p}"${nonce}>`;

describe('Td::cssFiles / Td::stylesheetTags (v0.149.0)', opts, () => {
  test('closures merged, de-duplicated, in manifest order (base.css first), whatever the key order', () => {
    const kitDir = fixtureKit(MANIFEST);
    const [a, b, one] = runPhp([
      { fn: 'Td::cssFiles', args: [['button', 'input-field', 'button']] },
      { fn: 'Td::cssFiles', args: [['input-field', 'button']] },
      { fn: 'Td::cssFiles', args: [['icon']] },
    ], { baseUrl: BASE, kitDir });
    assert.deepEqual(a.out, ['base.css', 'components/glass.css', 'components/icon.css', 'components/field.css', 'components/button.css']);
    assert.deepEqual(b.out, a.out);
    assert.deepEqual(one.out, ['base.css', 'components/icon.css']);
  });

  test('one link per file under {base}/dist/css/, the nonce escaped on each; td_stylesheet_tags is the same', () => {
    const kitDir = fixtureKit(MANIFEST);
    const [t, f] = runPhp([
      { fn: 'Td::stylesheetTags', args: [['input-field'], 'n"<1'] },
      { fn: 'td_stylesheet_tags', args: [['input-field'], 'n"<1'] },
    ], { baseUrl: BASE, kitDir });
    const nonce = ' nonce="n&quot;&lt;1"';
    assert.equal(t.out, ['base.css', 'components/icon.css', 'components/field.css'].map((p) => link(p, nonce)).join(''));
    assert.equal(f.out, t.out);
  });

  test('unknown / empty / non-string key or an empty list throws InvalidArgumentException', () => {
    const kitDir = fixtureKit(MANIFEST);
    const res = runPhp([
      { fn: 'Td::cssFiles', args: [['nope']] },
      { fn: 'Td::cssFiles', args: [['']] },
      { fn: 'Td::cssFiles', args: [[1]] },
      { fn: 'Td::cssFiles', args: [[]] },
      { fn: 'Td::stylesheetTags', args: [['nope']] },
      { fn: 'Td::cssFiles', args: [['frontsite']] }, // a profile is not a key (one static link)
    ], { baseUrl: BASE, kitDir });
    for (const r of res) assert.equal(r.error, 'InvalidArgumentException', JSON.stringify(r));
    assert.match(res[0].message, /"nope" is not a key/);
  });

  test('assets "source": stylesheetTags falls back to the td.css link (a superset); keys are still type-checked', () => {
    const kitDir = fixtureKit(null);
    const [t, bad, empty, flat] = runPhp([
      { fn: 'Td::stylesheetTags', args: [['button'], 'n1'] },
      { fn: 'Td::stylesheetTags', args: [[2]] },
      { fn: 'Td::stylesheetTags', args: [[]] },
      { fn: 'td_stylesheet_tags', args: [[]] },
    ], { baseUrl: BASE, kitDir, options: { assets: 'source' } });
    assert.equal(t.out, `<link rel="stylesheet" href="${BASE}/td.css" nonce="n1">`);
    assert.equal(bad.error, 'InvalidArgumentException');
    // an empty list throws in every asset mode (review v0.149.0), not only through cssFiles() in dist mode
    assert.equal(empty.error, 'InvalidArgumentException');
    assert.equal(flat.error, 'InvalidArgumentException');
  });

  test('configure() resets the cached manifest: kit A then kit B answers from B', () => {
    const a = fixtureKit(MANIFEST);
    const b = fixtureKit({ ...MANIFEST, components: { ...MANIFEST.components, icon: ['base.css', 'components/glass.css', 'components/icon.css'] } });
    const res = runPhp([
      { fn: 'Td::cssFiles', args: [['icon']] },
      { fn: 'Td::configure', args: [BASE, b] },
      { fn: 'Td::cssFiles', args: [['icon']] },
    ], { baseUrl: BASE, kitDir: a });
    assert.deepEqual(res[0].out, ['base.css', 'components/icon.css']);
    assert.deepEqual(res[2].out, ['base.css', 'components/glass.css', 'components/icon.css']);
  });

  const BAD = {
    'no manifest file': null,
    'invalid JSON': '{"schema":1,',
    'schema 2': { ...MANIFEST, schema: 2 },
    'schema as a string': { ...MANIFEST, schema: '1' },
    'order is not a list': { ...MANIFEST, order: { a: 'base.css' } },
    'components is a list': { ...MANIFEST, components: [] },
    'an order path with ..': { ...MANIFEST, order: [...MANIFEST.order, 'components/../../x.css'] },
    'an order path with :': { ...MANIFEST, order: [...MANIFEST.order, 'https://evil.example/x.css'] },
    'an order path starting with /': { ...MANIFEST, order: [...MANIFEST.order, '/components/x.css'] },
    'an order path with a quote': { ...MANIFEST, order: [...MANIFEST.order, 'components/x".css'] },
    'an order path that is not .css': { ...MANIFEST, order: [...MANIFEST.order, 'components/x.js'] },
    'a duplicate order path': { ...MANIFEST, order: [...MANIFEST.order, 'base.css'] },
    'a closure path not in order': { ...MANIFEST, components: { icon: ['base.css', 'components/zzz.css'] } },
    'a closure that is not a list': { ...MANIFEST, components: { icon: 'base.css' } },
    'an empty closure': { ...MANIFEST, components: { icon: [] } },
  };
  for (const [label, m] of Object.entries(BAD)) {
    test(`malformed manifest (${label}) throws RuntimeException`, () => {
      const kitDir = fixtureKit(m);
      const [r] = runPhp([{ fn: 'Td::cssFiles', args: [['icon']] }], { baseUrl: BASE, kitDir });
      assert.equal(r.error, 'RuntimeException', JSON.stringify(r));
    });
  }

  test('the shipped dist/css/manifest.json works: frontsite keys resolve, td_stylesheet_tag() is unchanged', () => {
    const m = JSON.parse(readFileSync(join(ROOT, 'dist/css/manifest.json'), 'utf8'));
    const [files, old] = runPhp([
      { fn: 'Td::cssFiles', args: [['lightbox', 'input-field']] },
      { fn: 'td_stylesheet_tag', args: [] },
    ], { baseUrl: BASE, kitDir: ROOT });
    assert.equal(files.out[0], 'base.css');
    assert.ok(files.out.includes('components/menu.css') && files.out.includes('components/field.css'));
    assert.deepEqual(files.out, m.order.filter((p) => files.out.includes(p)));
    assert.equal(old.out, `<link rel="stylesheet" href="${BASE}/dist/td.css">`);
  });
});
