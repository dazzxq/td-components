// v0.139.0: td-chip-input `backspace-arm` — the armed chip's remove button wears the danger pair, declared in the light
// and the dark scope; under forced colors it is a Highlight / HighlightText button (forced colors cannot be emulated in
// the engines runner, so this is a static check of the CSS source; the rendered colours are measured in
// src/form/td-v1390-chip-input-backspace-arm.engines.browser-test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = readFileSync(new URL('./components/chip-input.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = code.slice(code.indexOf('@layer td.tokens'), code.indexOf('@layer td.component'));
const component = code.slice(code.indexOf('@layer td.component'));
const ARMED = '\\.td-chip-input__chip\\[data-td-armed\\] \\.td-chip-input__remove';

test('both armed tokens alias the td-action-button danger pair in the theme scope, never a dark literal', () => {
  const dark = tokens.slice(tokens.indexOf('[data-td-theme="dark"]'));
  const light = tokens.slice(0, tokens.indexOf('[data-td-theme="dark"]'));
  assert.match(light, /--td-chip-remove-armed-fg:\s*var\(--td-action-btn-danger-fg,\s*var\(--td-color-error\)\)/);
  assert.match(light, /--td-chip-remove-armed-bg:\s*var\(--td-action-btn-danger-hover-bg,\s*var\(--td-pastel-danger-bg\)\)/);
  // the dark values come from action-button.css's dark rule (and a generated palette's SCHEME_TOKENS)
  assert.doesNotMatch(dark, /--td-chip-remove-armed-/);
});

test('the armed remove button uses the two tokens', () => {
  assert.match(component, new RegExp(`${ARMED}\\s*\\{[^}]*color:\\s*var\\(--td-chip-remove-armed-fg\\)`));
  assert.match(component, new RegExp(`${ARMED}\\s*\\{[^}]*background:\\s*var\\(--td-chip-remove-armed-bg\\)`));
});

test('forced colors: the armed remove button is Highlight / HighlightText (forced-color-adjust: none)', () => {
  const fc = component.slice(component.indexOf('@media (forced-colors: active)'));
  const m = fc.match(new RegExp(`${ARMED}\\s*\\{([^}]*)\\}`));
  assert.ok(m, 'armed rule inside @media (forced-colors: active)');
  assert.match(m[1], /forced-color-adjust:\s*none/);
  assert.match(m[1], /color:\s*HighlightText/);
  assert.match(m[1], /background:\s*Highlight\b/);
});
