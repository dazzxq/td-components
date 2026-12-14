import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const css = await readFile(join(ROOT, 'src/styles/components/skeleton.css'), 'utf8');

/** Declarations of the rule whose selector is exactly `sel` (first match). */
function rule(sel) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp('(?:^|[\\s}])' + esc + '\\s*\\{([^}]*)\\}'));
  assert.ok(m, 'rule ' + sel);
  return m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();
}

test('v0.156.0: existing skeleton shapes keep their declarations (defaults unchanged)', () => {
  assert.match(rule('.td-skeleton'), /width: 100%;/);
  assert.match(rule('.td-skeleton'), /height: var\(--td-skeleton-h\);/);
  assert.match(rule('.td-skeleton--circle'), /width: var\(--td-skeleton-size\);/);
  assert.match(rule('.td-skeleton--rect'), /aspect-ratio: var\(--td-skeleton-ratio\);/);
  assert.match(css, /--td-skeleton-h: 1rem;/);
  assert.match(css, /--td-skeleton-radius: var\(--td-radius-sm\);/);
});

test('v0.156.0: width modifiers are plain percentages (no inline style, no new motion)', () => {
  assert.equal(rule('.td-skeleton--w-25'), 'width: 25%;');
  assert.equal(rule('.td-skeleton--w-50'), 'width: 50%;');
  assert.equal(rule('.td-skeleton--w-75'), 'width: 75%;');
});

test('v0.156.0: --field is the md control box via its own tokens (self-contained CSS closure)', () => {
  assert.equal(rule('.td-skeleton--field'), 'height: var(--td-skeleton-field-h); border-radius: var(--td-skeleton-field-radius);');
  assert.match(css, /--td-skeleton-field-h: 40px;/);
  assert.match(css, /--td-skeleton-field-radius: 12px;/);
  assert.ok(!/--td-field-/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'no cross-component token read');
});

test('v0.156.0: shimmer still stops under reduced motion; theme colours come from tokens', () => {
  assert.match(css, /prefers-reduced-motion: reduce\)[\s\S]*?animation: none/);
  assert.match(css, /--td-skeleton-bg: var\(--td-color-skeleton\)/);
  assert.match(css, /--td-skeleton-shine: var\(--td-color-sheen\)/);
});

test('v0.156.0: docs list the new classes and tokens', async () => {
  const loading = await readFile(join(ROOT, 'docs/components/loading.md'), 'utf8');
  const tokens = await readFile(join(ROOT, 'docs/reference/tokens.md'), 'utf8');
  for (const c of ['td-skeleton--w-25', 'td-skeleton--w-50', 'td-skeleton--w-75', 'td-skeleton--field']) assert.ok(loading.includes(c), c);
  for (const t of ['--td-skeleton-field-h', '--td-skeleton-field-radius']) assert.ok(tokens.includes(t), t);
});
