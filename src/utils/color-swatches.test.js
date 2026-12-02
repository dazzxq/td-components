import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gridTarget } from './color-swatches.js';

// v0.136.0 (plan docs/internal/plans/v0.136.0-color-panel.md) — the swatch grid's key → index rule, shared by
// td-color-picker and td-color-panel. Layout measurement + focus: td-v1360-color-panel.engines.browser-test.js.
test('gridTarget: ←/→ clamp, ↑/↓ by columns (stay when no swatch there), Home / End', () => {
  // 10 items, 4 columns: rows 0-3, 4-7, 8-9
  assert.equal(gridTarget(0, 10, 4, 'ArrowLeft'), 0);
  assert.equal(gridTarget(0, 10, 4, 'ArrowRight'), 1);
  assert.equal(gridTarget(9, 10, 4, 'ArrowRight'), 9);
  assert.equal(gridTarget(3, 10, 4, 'ArrowRight'), 4, 'right crosses into the next row');
  assert.equal(gridTarget(1, 10, 4, 'ArrowDown'), 5);
  assert.equal(gridTarget(5, 10, 4, 'ArrowDown'), 9);
  assert.equal(gridTarget(6, 10, 4, 'ArrowDown'), 6, 'no swatch below in the short last row');
  assert.equal(gridTarget(9, 10, 4, 'ArrowUp'), 5);
  assert.equal(gridTarget(2, 10, 4, 'ArrowUp'), 2);
  assert.equal(gridTarget(5, 10, 4, 'Home'), 0);
  assert.equal(gridTarget(5, 10, 4, 'End'), 9);
});

test('gridTarget: one row (cols = len or 0), other keys / bad input → -1', () => {
  assert.equal(gridTarget(2, 5, 5, 'ArrowDown'), 2);
  assert.equal(gridTarget(2, 5, 0, 'ArrowUp'), 2);
  for (const k of ['Escape', 'Enter', ' ', 'Tab', 'PageDown', 'a']) assert.equal(gridTarget(1, 5, 2, k), -1, k);
  assert.equal(gridTarget(0, 0, 4, 'ArrowRight'), -1);
  assert.equal(gridTarget(-1, 5, 4, 'ArrowRight'), -1);
  assert.equal(gridTarget(5, 5, 4, 'Home'), -1);
});
