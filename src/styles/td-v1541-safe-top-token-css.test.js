// v0.154.1 (dcms2, iOS 26): every top safe-area inset in the kit overlays reads the host token
// --td-safe-area-inset-block-start (default env(safe-area-inset-top, 0px) in tokens.css = unchanged), so a page without
// viewport-fit=cover can set it to 0px. Static coverage check; the rendered values are measured in
// td-v1541-safe-top-token.engines.browser-test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('tokens.css declares the token with the env() default', () => {
  const css = strip(readFileSync(new URL('./tokens.css', import.meta.url), 'utf8'));
  assert.match(css, /--td-safe-area-inset-block-start:\s*env\(safe-area-inset-top,\s*0px\);/);
});

test('no component CSS reads env(safe-area-inset-top) directly', () => {
  const dir = new URL('./components/', import.meta.url);
  const offenders = readdirSync(dir).filter((f) => f.endsWith('.css'))
    .filter((f) => /env\(\s*safe-area-inset-top/.test(strip(readFileSync(new URL(f, dir), 'utf8'))));
  assert.deepEqual(offenders, []);
});

test('each overlay that used the top inset reads the token', () => {
  const EXPECT = { 'modal.css': 2, 'drawer.css': 1, 'toast.css': 3, 'calendar.css': 3, 'lightbox.css': 2, 'cropper.css': 2 };
  for (const [f, n] of Object.entries(EXPECT)) {
    const css = strip(readFileSync(new URL('./components/' + f, import.meta.url), 'utf8'));
    assert.equal((css.match(/var\(--td-safe-area-inset-block-start\)/g) || []).length, n, f);
  }
});
