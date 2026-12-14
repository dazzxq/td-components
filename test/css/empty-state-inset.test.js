// td-empty-state `--td-empty-state-inset` (v0.156.0, dcms2): the shipped CSS source keeps the contract the browser test measures —
// the token defaults to 0px on :root, is the host padding (border-box, so 100% stays the parent's width) and the td-table empty
// cell resets it (the cell already pads). Default unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const css = read('../../src/styles/components/empty-state.css');
const table = read('../../src/styles/components/table.css');

test('token defaults to 0px on :root (default unchanged)', () => {
  assert.match(css, /:root \{[^}]*--td-empty-state-inset: 0px;/s);
});

test('host padding is the token, border-box, next to inline-size: 100%', () => {
  const host = css.match(/\n\ttd-empty-state \{([^}]*)\}/s);
  assert.ok(host, 'host rule');
  assert.match(host[1], /inline-size: 100%;/);
  assert.match(host[1], /box-sizing: border-box;/);
  assert.match(host[1], /padding: var\(--td-empty-state-inset\);/);
});

test('no margin / margin-inline on the host for the inset (it would overflow the 100%)', () => {
  const host = css.match(/\n\ttd-empty-state \{([^}]*)\}/s)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/margin\s*:|margin-inline\s*:/.test(host.replace(/min-inline-size/g, '')));
});

test('td-table empty cell resets the token so a body-level inset never pads it twice', () => {
  assert.match(table, /\.td-table__empty > td-empty-state \{\s*--td-empty-state-inset: 0px;/);
});
