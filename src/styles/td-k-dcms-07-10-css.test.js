// K-DCMS-07 (td-timeline current item) + K-DCMS-10 (td-drawer --td-drawer-edge-gap): the CSS contract, node level.
// Layout / paint is measured in the browser: src/display/td-timeline-current.engines.browser-test.js,
// src/feedback/td-k-dcms-10-drawer-edge-gap.engines.browser-test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const drawer = strip(readFileSync(new URL('./components/drawer.css', import.meta.url), 'utf8'));
const timeline = strip(readFileSync(new URL('./components/timeline.css', import.meta.url), 'utf8'));

test('drawer: the < 720 cap reads --td-drawer-edge-gap, clamped at 0px, with the OLD 3rem as the fallback and the token default', () => {
  assert.doesNotMatch(drawer, /--td-drawer-edge-gap\s*:/, 'not declared at :root: an inline host copy must never shadow a .td-drawer-root rule');
  assert.match(drawer, /@media \(max-width: 719\.98px\)\s*\{\s*\.td-drawer__panel\s*\{\s*width:\s*min\(var\(--td-drawer-w, var\(--_td-drawer-size\)\), calc\(100% - max\(var\(--td-drawer-edge-gap, 3rem\), 0px\)\)\);/);
  assert.doesNotMatch(drawer, /calc\(100% - 3rem\)/, 'no hard-coded 3rem cap left');
  // the gap is used only inside the < 720 rule
  assert.equal(drawer.split('--td-drawer-edge-gap').length - 1, 1, 'read once, only in the < 720 rule');
});

test('timeline: current item = aria-current body tint + 2px inline-start edge; tokens default to accent tint / accent; forced colours → Highlight', () => {
  assert.match(timeline, /--td-timeline-current-bg:\s*var\(--td-color-hover\);/);
  assert.match(timeline, /--td-timeline-current-border:\s*var\(--td-accent\);/);
  assert.match(timeline, /@supports \(color: color-mix\(in srgb, red 50%, blue\)\)\s*\{\s*:root, \[data-td-theme\]\s*\{\s*--td-timeline-current-bg:\s*color-mix\(in srgb, var\(--td-accent\) 8%, var\(--td-color-surface\)\);/);
  const rule = timeline.match(/\.td-timeline__item\[aria-current="true"\] > \.td-timeline__body\s*\{([^}]*)\}/)[1];
  assert.match(rule, /background:\s*var\(--td-timeline-current-bg\);/);
  assert.match(rule, /border-inline-start:\s*2px solid var\(--td-timeline-current-border\);/);
  assert.doesNotMatch(rule, /box-shadow|backdrop-filter|filter|(^|[^-])color:/, 'no shadow, no blur, text colour untouched');
  const forced = timeline.match(/@media \(forced-colors: active\)\s*\{([\s\S]*)\n\t\}/)[1];
  assert.match(forced, /\[aria-current="true"\] > \.td-timeline__body\s*\{\s*background:\s*transparent;\s*border-inline-start-color:\s*Highlight;/);
});
