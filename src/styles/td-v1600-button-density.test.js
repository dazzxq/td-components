// ADR 0059 — `density` on td-button / td-action-button. Static checks of the CSS source (a coarse pointer cannot be emulated in
// the node runner): (1) the DEFAULT coarse rules are byte-for-byte what ADR 0019 shipped, (2) every new rule is keyed on the
// HOST attribute (no ancestor / global selector can turn it on), (3) the compact / field rules carry the agreed numbers and
// the 24 × 24 floor. The rendered geometry is measured in src/form/td-v1600-button-density.engines.browser-test.js and on a
// real coarse pointer in test/touch/touch.spec.mjs ("button density").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const button = strip(readFileSync(new URL('./components/button.css', import.meta.url), 'utf8'));
const action = strip(readFileSync(new URL('./components/action-button.css', import.meta.url), 'utf8'));
const norm = (s) => s.replace(/\s+/g, ' ').trim();
/** the field-height fallbacks (the desktop sizes, for a per-component CSS build without field.css) are checked once below */
const FALLBACK = { sm: '2rem', md: '2.5rem', lg: '3rem' };
const noFallback = (s) => s.replace(/var\((--td-field-h-(?:sm|md|lg)), [^)]*\)/g, 'var($1)');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** every top-level-in-layer rule: [selector, body, insideCoarseMedia] (one nesting level of @media is enough here) */
function rules(css) {
  const out = [];
  const walk = (src, coarse) => {
    let i = 0;
    while (i < src.length) {
      const open = src.indexOf('{', i);
      if (open < 0) break;
      const head = src.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < src.length && depth) { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; j++; }
      const body = src.slice(open + 1, j - 1);
      if (head.startsWith('@media')) walk(body, coarse || /pointer:\s*coarse/.test(head));
      else if (head.startsWith('@layer')) walk(body, coarse);
      else if (head) out.push([norm(head), noFallback(norm(body)), coarse]);
      i = j;
    }
  };
  walk(css, false);
  return out;
}
const BTN = rules(button);
const ACT = rules(action);
const find = (list, sel, coarse) => list.find(([s, , c]) => s === sel && c === coarse);

test('default coarse rules are unchanged (ADR 0019): 44px capsule button, 44px action square, sm label 14px', () => {
  const btn = find(BTN, '.td-btn', true);
  assert.ok(btn, 'coarse .td-btn rule');
  assert.equal(btn[1], 'min-height: var(--td-touch-min); border-radius: var(--td-radius-full);');
  assert.equal(find(BTN, '.td-btn--sm', true)[1], 'font-size: var(--td-text-sm);');
  const act = find(ACT, '.td-btn.td-btn--action', true);
  assert.equal(act[1], '--_td-action-size: var(--td-touch-min); border-radius: var(--td-action-btn-radius);');
  // the desktop sizes (non-coarse) are unchanged too
  assert.equal(find(BTN, '.td-btn--sm', false)[1], 'min-height: 2rem; padding: 0 0.85rem; font-size: var(--td-text-xs);');
  assert.equal(find(BTN, '.td-btn--lg', false)[1], 'min-height: 3rem; padding: 0 1.6rem; font-size: var(--td-text-base);');
  assert.equal(find(ACT, '.td-btn--action.td-btn--action-sm', false)[1], '--_td-action-size: var(--td-action-btn-size-sm); --_td-action-icon: 1rem;');
});

test('every field-height read carries the desktop size as its fallback (no field.css in a per-component build)', () => {
  for (const src of [button, action]) {
    const reads = [...src.matchAll(/var\(--td-field-h-(sm|md|lg)(,[^)]*)?\)/g)];
    assert.ok(reads.length >= 8);
    for (const [all, size, fb] of reads) assert.equal(fb, ', ' + FALLBACK[size], all);
  }
});

test('every density rule is keyed on the host attribute (no ancestor / global selector turns it on)', () => {
  for (const [list, tag] of [[BTN, 'td-button'], [ACT, 'td-action-button']]) {
    const dens = list.filter(([s]) => s.includes('density'));
    assert.ok(dens.length >= 8, tag + ': density rules found');
    for (const [s] of dens) {
      // one compound selector per rule (the only commas are inside :not(...)), always starting with the host
      assert.match(s, new RegExp('^' + esc(tag) + '\\[density="(compact|field)"\\]'), s);
      assert.doesNotMatch(s.replace(/:not\([^)]*\)/g, ''), /,/, s);
    }
  }
  // only the two agreed values exist
  for (const m of (button + action).matchAll(/\[density="([^"]*)"\]/g)) assert.ok(['compact', 'field'].includes(m[1]), m[1]);
});

test('td-button field: height = field height tokens at any pointer, max(field, 44px) on touch; height only', () => {
  const P = 'td-button[density="field"] > ';
  for (const [sel, size] of [['.td-btn', 'md'], ['.td-btn--sm', 'sm'], ['.td-btn--lg', 'lg']]) {
    assert.equal(find(BTN, P + sel, false)[1], `min-height: var(--td-field-h-${size});`);
    assert.equal(find(BTN, P + sel, true)[1], `min-height: max(var(--td-field-h-${size}), var(--td-touch-min));`);
  }
});

test('td-button compact: touch only, desktop heights 32 / 40 / 48, desktop radius, 24px inline floor', () => {
  const P = 'td-button[density="compact"] > ';
  assert.equal(find(BTN, P + '.td-btn', false), undefined, 'compact has no effect on a fine pointer');
  const md = find(BTN, P + '.td-btn', true)[1];
  assert.match(md, /min-height: 2\.5rem;/);
  assert.match(md, /min-inline-size: 24px;/);
  assert.match(md, /border-radius: var\(--td-btn-radius\);/);
  assert.match(find(BTN, P + '.td-btn--sm', true)[1], /min-height: 2rem;.*font-size: var\(--td-text-xs\);/);
  assert.match(find(BTN, P + '.td-btn--lg', true)[1], /min-height: 3rem;/);
});

test('td-action-button: field = field-height square (max with 44px on touch); compact = the desktop squares on touch only', () => {
  const P = 'td-action-button[density="';
  const sel = { md: '"] > .td-btn.td-btn--action', sm: '"] > .td-btn.td-btn--action.td-btn--action-sm', lg: '"] > .td-btn.td-btn--action.td-btn--action-lg' };
  for (const size of ['sm', 'md', 'lg']) {
    assert.equal(find(ACT, P + 'field' + sel[size], false)[1], `--_td-action-size: var(--td-field-h-${size});`);
    assert.equal(find(ACT, P + 'field' + sel[size], true)[1], `--_td-action-size: max(var(--td-field-h-${size}), var(--td-touch-min));`);
    assert.equal(find(ACT, P + 'compact' + sel[size], false), undefined, 'compact has no effect on a fine pointer');
    assert.equal(find(ACT, P + 'compact' + sel[size], true)[1], `--_td-action-size: max(var(--td-action-btn-size-${size}), 2rem);`);
  }
});

test('field pre-upgrade reservation follows the field height (and the 44px floor on touch) for both hosts', () => {
  const PRE = ':not(:defined):not([data-td-ssr])';
  for (const size of ['sm', 'md', 'lg']) {
    const sel = size === 'md' ? 'td-button[density="field"]:not([size="sm"], [size="lg"])' + PRE : `td-button[density="field"][size="${size}"]` + PRE;
    assert.equal(find(BTN, sel, false)[1], `min-height: var(--td-field-h-${size});`);
    assert.equal(find(BTN, sel, true)[1], `min-height: max(var(--td-field-h-${size}), var(--td-touch-min));`);
    const asel = size === 'md' ? 'td-action-button[density="field"]:not([size="sm"], [size="lg"])' + PRE : `td-action-button[density="field"][size="${size}"]` + PRE;
    assert.equal(find(ACT, asel, false)[1], `inline-size: var(--td-field-h-${size}); block-size: var(--td-field-h-${size});`);
    assert.equal(find(ACT, asel, true)[1], `inline-size: max(var(--td-field-h-${size}), var(--td-touch-min)); block-size: max(var(--td-field-h-${size}), var(--td-touch-min));`);
  }
});
