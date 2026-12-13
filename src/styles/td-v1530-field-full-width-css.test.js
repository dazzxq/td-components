// K-DSU-13: `full-width` on a field host is a strictly opt-in CSS hook. Static check of the CSS sources: every field host file
// has exactly one `td-X[full-width]` rule, it declares only the fill (flex-grow + justify-self stretch) and every rule that
// mentions `full-width` starts from that attribute selector — so a host without the attribute matches none of them, i.e.
// the default layout is untouched (the rendered geometry is measured in src/form/td-v1530-field-full-width.engines.browser-test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const FILES = {
  'field.css': 'input-field', 'number-input.css': 'number-input', 'dropdown.css': 'dropdown', 'datetime-picker.css': 'datetime-picker',
  'datetime-range.css': 'datetime-range', 'chip-input.css': 'chip-input', 'tree-select.css': 'tree-select', 'color-picker.css': 'color-picker',
  'scan-input.css': 'scan-input', 'icon-picker.css': 'icon-picker', 'slider.css': 'slider', 'rich-text.css': 'rich-text', 'otp-input.css': 'otp-input',
  'dropzone.css': 'dropzone', 'check-matrix.css': 'check-matrix',
};

for (const [file, tag] of Object.entries(FILES)) {
  test(`${file}: td-${tag}[full-width] only grows + stretches the host (inside @layer td.component)`, () => {
    const css = readFileSync(new URL(`./components/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const component = css.slice(css.indexOf('@layer td.component'));
    assert.ok(component.length > 20 && css.indexOf('@layer td.component') > -1);
    const rules = [...component.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => { const s = m[1].replace(/:not\((\[full-width\]|\.td-field--full)\)/g, ''); return s.includes('full-width') || s.includes('td-field--full'); }); // K-DSU-7: a `:not([full-width])` exclusion is not the opt-in rule
    assert.equal(rules.length, 1, 'exactly one rule');
    const [, sel, body] = rules[0];
    const parts = sel.split(',').map((s) => s.trim());
    assert.ok(parts.includes(`td-${tag}[full-width]`), sel);
    for (const p of parts) assert.ok(p === `td-${tag}[full-width]` || p === '.td-field--full', p);
    const decls = body.split(';').map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    assert.ok(decls.includes('flex: 1 1 auto') && decls.includes('justify-self: stretch'), body);
    assert.deepEqual(decls.filter((d) => !/^(flex|justify-self|min-inline-size):/.test(d)), []);
    // nothing in the tokens layer / no other rule mentions the attribute
    assert.equal((css.slice(0, css.indexOf('@layer td.component')).match(/full-width/g) || []).length, 0);
  });
}

test('td-field--full lives in field.css only (the bare .td-field root of td_field / td_number_input without element mode)', () => {
  const css = readFileSync(new URL('./components/field.css', import.meta.url), 'utf8');
  assert.match(css, /td-input-field\[full-width\],\s*\.td-field--full/);
});
