// K-DCMS-06 (sortable handle size tokens) + K-DCMS-11 (td-icon spin): the CSS contract, node level. The layout / animation is
// measured in the browser: src/display/td-k-dcms-06-sortable-handle.engines.browser-test.js, src/icons/td-k-dcms-11-icon-spin.engines.browser-test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const sortable = strip(readFileSync(new URL('./components/sortable.css', import.meta.url), 'utf8'));
const icon = strip(readFileSync(new URL('./components/icon.css', import.meta.url), 'utf8'));

test('sortable: the handle box reads the tokens with the OLD sizes as fallback (default unchanged), tokens are not declared', () => {
  assert.match(sortable, /width:\s*var\(--td-sortable-handle-w,\s*2rem\);\s*height:\s*var\(--td-sortable-handle-h,\s*2rem\);/);
  assert.match(sortable, /min-width:\s*var\(--td-sortable-handle-w,\s*2rem\);\s*min-height:\s*var\(--td-sortable-handle-h,\s*2rem\);/);
  assert.doesNotMatch(sortable, /--td-sortable-handle-[wh]\s*:/);
  assert.doesNotMatch(sortable, /--td-sortable-[a-z-]*(color|bg|fg)/);
});

test('sortable: on touch the box is max(--td-touch-min, token) with a 0 fallback, so the default stays exactly --td-touch-min', () => {
  const coarse = sortable.match(/@media \(pointer: coarse\)\s*\{[\s\S]*?\n\t\}\n/)[0];
  assert.match(coarse, /width:\s*max\(var\(--td-touch-min\),\s*var\(--td-sortable-handle-w,\s*0px\)\);/);
  assert.match(coarse, /height:\s*max\(var\(--td-touch-min\),\s*var\(--td-sortable-handle-h,\s*0px\)\);/);
  assert.match(coarse, /min-width:\s*max\(var\(--td-touch-min\),\s*var\(--td-sortable-handle-w,\s*0px\)\);/);
  assert.match(coarse, /min-height:\s*max\(var\(--td-touch-min\),\s*var\(--td-sortable-handle-h,\s*0px\)\);/);
});

test('icon: spin is off by default, runs only under prefers-reduced-motion: no-preference, duration token defaults to 1s', () => {
  assert.match(icon, /--td-icon-spin-duration:\s*1s;/);
  assert.match(icon, /@keyframes td-icon-spin\s*\{\s*to\s*\{\s*transform:\s*rotate\(360deg\);\s*\}\s*\}/);
  const blocks = [...icon.matchAll(/animation:[^;]*;/g)].map((m) => m[0]);
  assert.equal(blocks.length, 1);
  assert.match(blocks[0], /td-icon-spin var\(--td-icon-spin-duration, 1s\) linear infinite/);
  const media = icon.match(/@media \(prefers-reduced-motion: no-preference\)\s*\{([\s\S]*?)\n\t\}\n/)[1];
  assert.match(media, /\.td-icon--spin,\s*td-icon\[spin\] > \.td-icon\s*\{\s*animation:/);
  assert.doesNotMatch(icon.replace(media, ''), /animation:/);
  assert.doesNotMatch(icon, /prefers-reduced-motion:\s*reduce/);
});
