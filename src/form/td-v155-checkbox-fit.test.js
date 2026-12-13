import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// v0.155.0 (K-DSU-11): rule text of the `fit` block in checkbox.css (the coarse-pointer part cannot be emulated by the
// engines runner) + the default rules the block must not touch.
const css = readFileSync(new URL('../styles/components/checkbox.css', import.meta.url), 'utf8');
const block = css.slice(css.indexOf('v0.155.0 (K-DSU-11)'));

test('fit block: every selector is gated by [fit] / --fit (default checkbox matches nothing)', () => {
  const sels = [...block.matchAll(/^\t+([^\n{}]*?)\s*\{/gm)].map((m) => m[1]).filter((s) => !s.startsWith('@') && s);
  assert.ok(sels.length >= 4);
  for (const s of sels) assert.match(s, /\[fit\]|--fit/, s);
});

test('fit block: touch target kept — coarse ::before uses --td-touch-min, no min-size waiver under coarse', () => {
  const coarse = block.slice(block.indexOf('@media (pointer: coarse)'));
  assert.match(coarse, /inline-size:\s*max\(100%,\s*var\(--td-touch-min\)\)/);
  assert.match(coarse, /block-size:\s*max\(100%,\s*var\(--td-touch-min\)\)/);
  assert.match(block, /inline-size:\s*max\(100%,\s*24px\)/);
});

test('default rules are untouched: label min 24px / flex-start, coarse touch-min', () => {
  const base = css.slice(0, css.indexOf('v0.155.0 (K-DSU-11)'));
  assert.match(base, /\.td-checkbox \{[^}]*justify-content: flex-start;[^}]*min-width: 24px;[^}]*min-height: 24px;/s);
  assert.match(base, /@media \(pointer: coarse\) \{\s*\.td-checkbox \{\s*min-width: var\(--td-touch-min\);\s*min-height: var\(--td-touch-min\);/);
});
