// K-OVR-5: td-dropdown `label-position="inline"` is a strictly opt-in CSS hook. Static check of the CSS source: the three
// tokens are declared with their defaults, and EVERY rule that mentions `label-position` starts from the opt-in attribute
// selector — so a host without the attribute (or with any other value) matches none of them, i.e. the default layout is
// untouched (the rendered geometry is measured in src/form/td-v1520-dropdown-label-inline.engines.browser-test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = readFileSync(new URL('./components/dropdown.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = code.slice(code.indexOf('@layer td.tokens'), code.indexOf('@layer td.component'));
const component = code.slice(code.indexOf('@layer td.component'));

/** split a selector list on the commas outside parentheses */
function splitTop(sel) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of sel) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out;
}

test('the three inline tokens are declared on :root with their defaults', () => {
  assert.match(tokens, /--td-dropdown-inline-gap:\s*var\(--td-space-xs\)/);
  assert.match(tokens, /--td-dropdown-inline-label-max:\s*50%/);
  assert.match(tokens, /--td-dropdown-inline-trigger-min:\s*14rem/);
});

test('every rule that mentions label-position selects only the opt-in host attribute value "inline"', () => {
  const rules = [...component.matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1].trim()).filter((s) => s.includes('label-position'));
  assert.ok(rules.length >= 4, 'inline rules exist');
  for (const sel of rules) {
    for (const part of splitTop(sel)) {
      assert.match(part.trim(), /^td-dropdown\[label-position="inline"\]/, part);
    }
  }
  assert.doesNotMatch(component, /label-position(?!="inline")/);
});

test('the opt-in rules use no media query and no physical direction (wrap = the narrow-width stack)', () => {
  const block = component.slice(component.indexOf('td-dropdown[label-position="inline"] > .td-dropdown,'), component.indexOf('td-dropdown:not(:defined):not([data-td-ssr])'));
  assert.ok(block.length > 100);
  assert.doesNotMatch(block, /@media|margin-left|margin-right|padding-left|padding-right|\bleft:|\bright:/);
  assert.match(block, /flex-flow:\s*row wrap/);
});
