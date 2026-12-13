// K-DSU-14 — a zero-padding link-like button is `variant="plain"` (v0.69.0); the kit has NO horizontal-padding token.
// Pure text checks of the shipped CSS. Rendered padding of plain: src/form/td-v069-button-plain.engines.browser-test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const read = (p) => readFile(join(ROOT, p), 'utf8');

test('--td-btn-padding-x is neither declared nor read anywhere in the shipped CSS (no hidden public hook)', async () => {
  for (const f of ['src/styles/components/button.css', 'src/styles/tokens.css', 'td.css', 'dist/td.css']) {
    assert.ok(!(await read(f)).includes('--td-btn-padding-x'), f);
  }
});

test('default button padding is unchanged per size; plain zeroes padding-inline AFTER sm / lg', async () => {
  const css = (await read('src/styles/components/button.css')).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.td-btn \{[^}]*padding: 0 1\.25rem;/);
  assert.match(css, /\.td-btn--sm \{[^}]*padding: 0 0\.85rem;/);
  assert.match(css, /\.td-btn--lg \{[^}]*padding: 0 1\.6rem;/);
  const plain = css.indexOf('.td-btn--plain {');
  assert.ok(plain > css.indexOf('.td-btn--lg {') && plain > css.indexOf('.td-btn--sm {'));
  assert.match(css.slice(plain, css.indexOf('}', plain)), /padding-inline: 0;/);
});
