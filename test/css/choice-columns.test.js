// choice-group `columns="N"` (segmented grid) + `--td-choice-face-white-space`: the shipped CSS source keeps the contract
// the browser tests measure — a bounded set of host attribute selectors (no inline style), the touch floor on coarse pointers,
// an unchanged default (the token falls back to `inherit`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../../src/styles/components/choice-group.css', import.meta.url)), 'utf8');

test('face white-space token falls back to inherit (default unchanged)', () => {
  assert.match(css, /white-space: var\(--td-choice-face-white-space, inherit\)/);
});

test('the face white-space token is not applied to segmented faces (they keep their own level / columns rules)', () => {
  assert.match(css, /\.td-choice--segmented \.td-choice__face \{\s*white-space: inherit;\s*\}/);
});

test('one fine-pointer and one coarse-pointer track rule per N = 2…12; nothing for 1 or 13', () => {
  for (let n = 2; n <= 12; n++) {
    assert.ok(css.includes(`grid-template-columns: repeat(${n}, minmax(24px, 1fr));`), `fine ${n}`);
    assert.ok(css.includes(`grid-template-columns: repeat(${n}, minmax(var(--td-touch-min), 1fr));`), `coarse ${n}`);
    assert.ok(css.includes(`td-choice-group[columns="${n}"] > .td-choice--segmented > .td-choice__options`), `selector ${n}`);
  }
  assert.ok(!/\[columns="(?:0|1|13)"\]/.test(css));
});

test('the grid rule is scoped to the segmented variant under a valid columns value only', () => {
  const m = css.match(/td-choice-group:is\(([^)]*)\) > \.td-choice--segmented > \.td-choice__options \{/);
  assert.ok(m, 'grid rule');
  assert.equal(m[1].split(',').length, 11);
});
