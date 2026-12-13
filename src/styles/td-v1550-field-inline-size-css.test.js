// K-DSU-7: `--td-field-inline-size` is a strictly opt-in token. Static check of the CSS sources: the token is consumed only by the field
// hosts (td-input-field, td-number-input) and the bare .td-field root, always inside @layer td.component, never when full-width
// is present (that attribute keeps its fill), and registered as a NON-inheriting custom property. With the token unset the
// declarations compute to the current layout (host: auto, root: 100%, stepper: the stepper width) — measured in
// src/form/td-v1550-field-inline-size.engines.browser-test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`./components/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim().replace(/\s+/g, ' '), m[2].trim().replace(/\s+/g, ' ')]);
const norm = (s) => s.replace(/\s+/g, ' ').trim();

test('field.css registers --td-field-inline-size as a non-inheriting custom property', () => {
  const css = read('field.css');
  const m = css.match(/@property --td-field-inline-size\s*\{([^}]*)\}/);
  assert.ok(m, '@property missing');
  assert.match(m[1], /inherits:\s*false/);
  assert.ok(css.indexOf('@property') < css.indexOf('@layer'), '@property sits outside the layers');
});

test('field.css: host + native root rules use the token, skip full-width, keep the current default', () => {
  const css = read('field.css');
  const comp = css.slice(css.indexOf('@layer td.component'));
  const hit = rules(comp).filter(([, b]) => b.includes('--td-field-inline-size'));
  assert.deepEqual(hit.map(([s]) => s).sort(), ['.td-field:where(:not(.td-field--full))', 'td-input-field:not([full-width])']);
  for (const [s, b] of hit) {
    assert.equal(b.split(';').filter(Boolean).length, 1, s + ' declares one property');
    if (s.startsWith('td-input-field')) assert.equal(norm(b), 'inline-size: min(var(--td-field-inline-size), 100%);'.replace(/;$/, ';'));
    else assert.equal(norm(b), 'inline-size: min(var(--td-field-inline-size, 100%), 100%);', 'native root keeps its 100% default');
  }
  assert.equal((css.slice(0, css.indexOf('@layer td.component')).match(/--td-field-inline-size\b(?!\s*\{)/g) || []).length, 0, 'no token default declared');
});

test('number-input.css: host rule precedes the stepper rule; stepper falls back to --td-number-stepper-w', () => {
  const css = read('number-input.css');
  const comp = css.slice(css.indexOf('@layer td.component'));
  const rs = rules(comp);
  const host = rs.findIndex(([s]) => s === 'td-number-input:not([full-width])');
  const step = rs.findIndex(([s]) => s === 'td-number-input[stepper]');
  assert.ok(host > -1 && step > host, 'host rule before stepper rule');
  assert.equal(norm(rs[host][1]), 'inline-size: min(var(--td-field-inline-size), 100%);');
  assert.match(rs[step][1], /^inline-size:\s*var\(--td-number-stepper-w\)/, 'the stepper default does not read the token');
  const tok = rs.findIndex(([s]) => s === 'td-number-input[stepper]:not([full-width])');
  assert.ok(tok > step, 'token rule after the stepper rule');
  assert.match(rs[tok][1], /inline-size:\s*var\(--td-field-inline-size, var\(--td-number-stepper-w\)\)/);
});

test('no other component file reads the token', () => {
  for (const f of ['dropdown.css', 'datetime-picker.css', 'chip-input.css', 'otp-input.css', 'slider.css']) {
    assert.ok(!read(f).includes('--td-field-inline-size'), f);
  }
});
