// v0.164.0 (garagesale) — td_field_label(): `id => false` prints no id (template / td-repeater rows cloned many times),
// `aria_hidden => true` adds aria-hidden="true" (decorative visual label). Without them the output is unchanged
// (the K-DSU-25 cases in td-field-label.test.js stay green).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { HAS_PHP, runPhp } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

const call = (...args) => {
  const [r] = runPhp([{ fn: 'td_field_label', args }]);
  assert.equal(r.error, undefined, r.message);
  return r.out;
};

describe('php/td.php — td_field_label id => false / aria_hidden (v0.164.0)', opts, () => {
  test('id => false: no id on the span (no generated f-label-n) nor on the label', () => {
    assert.equal(call('Giá', { id: false }), '<span class="td-field__label">Giá</span>');
    assert.equal(call('Giá', { id: false, for: 'c' }), '<label class="td-field__label" for="c">Giá</label>');
    assert.equal(call('Giá', { id: false, required: true }),
      '<span class="td-field__label">Giá<span class="td-field__required" aria-hidden="true"> *</span></span>');
  });

  test('aria_hidden => true: aria-hidden="true" on the label (span or label)', () => {
    assert.equal(call('Giá', { id: 'g', aria_hidden: true }), '<span class="td-field__label" id="g" aria-hidden="true">Giá</span>');
    assert.equal(call('Giá', { for: 'c', id: 'g', aria_hidden: true }),
      '<label class="td-field__label" id="g" for="c" aria-hidden="true">Giá</label>');
    assert.equal(call('Giá', { id: false, aria_hidden: true, class: 'mb-2' }),
      '<span class="td-field__label mb-2" aria-hidden="true">Giá</span>');
  });

  test('only exactly false / true switch them: other values keep the default (pre-v0.164) output', () => {
    for (const v of [null, '', 0, 'false']) {
      assert.match(call('A', { id: v }), /^<span class="td-field__label" id="(f-label-\d+|false|0)">A<\/span>$/, String(v));
    }
    for (const v of [false, 1, 'true', null]) {
      assert.equal(call('A', { id: 'a', aria_hidden: v }), '<span class="td-field__label" id="a">A</span>', String(v));
    }
  });

  test('defaults byte-identical: with / without for, generated id', () => {
    assert.equal(call('X', { for: 'c' }), '<label class="td-field__label" for="c">X</label>');
    assert.equal(call('X', { for: 'c', id: 'l' }), '<label class="td-field__label" id="l" for="c">X</label>');
    assert.match(call('X'), /^<span class="td-field__label" id="f-label-\d+">X<\/span>$/);
  });
});
