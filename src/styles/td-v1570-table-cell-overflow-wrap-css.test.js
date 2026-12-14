// K-OVR-C2: --td-table-cell-overflow-wrap is a strictly opt-in token. Static check of table.css: exactly one declaration reads it
// (the .td-table__cell rule, @layer td.component), the fallback is the CSS-wide keyword `revert-layer` (the declaration drops out, so the
// pre-token cascade result — inherited value or a site rule in a lower layer — is kept), no default is declared in @layer td.tokens, and the card layout rule keeps its own `anywhere`.
// Measured behaviour: src/display/td-v1570-table-cell-overflow-wrap.engines.browser-test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raw = readFileSync(new URL('./components/table.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const TOKEN = '--td-table-cell-overflow-wrap';
const rules = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim().replace(/\s+/g, ' '), m[2].trim().replace(/\s+/g, ' ')]);

test('one rule reads the token: .td-table__cell, revert-layer fallback', () => {
  const hit = rules(raw).filter(([, b]) => b.includes(TOKEN));
  assert.equal(hit.length, 1);
  assert.equal(hit[0][0], '.td-table__cell');
  assert.match(hit[0][1], /overflow-wrap:\s*var\(--td-table-cell-overflow-wrap,\s*revert-layer\)/);
});

test('the token is read in @layer td.component only, never declared as a default', () => {
  const comp = raw.indexOf('@layer td.component');
  assert.ok(comp > -1);
  assert.ok(!raw.slice(0, comp).includes(TOKEN), 'not in the tokens layer / @property');
  assert.equal((raw.match(new RegExp(TOKEN + '\\s*:', 'g')) || []).length, 0, 'no declaration of a default');
});

test('card layout keeps overflow-wrap: anywhere on the cell and out-ranks the token rule', () => {
  const card = rules(raw).find(([s]) => s === ':where(td-table[layout="cards"]) .td-table__row > td');
  assert.ok(card);
  assert.match(card[1], /overflow-wrap:\s*anywhere/);
});
