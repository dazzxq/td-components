// K-DSU-13 — PHP side of the generic `full-width` host attribute on the field components: option `full_width` => host
// `full-width` (td_button vocabulary), printed on the element host only; no option / falsy = markup byte-identical to before.
// The attribute is owned by the helper (`attrs` / `wrap_attrs` cannot set it). Native (no host) output of td_field /
// td_number_input gets the `td-field--full` class on the bare `.td-field` root; the bare-div fallbacks without a kit host
// (td_multiselect / td_scan_input / td_color_picker / td_otp_input / td_dropzone native) ignore the option.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { HAS_PHP, runPhp } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

const call = (fn, args) => {
  const [r] = runPhp([{ fn, args }]);
  assert.equal(r.error, undefined, r.message);
  return r.out;
};
const TREE = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
const OPTS = { a: 'A', b: 'B' };
// [helper, args builder (options → args), tag of the host, element option needed?]
const HOSTS = [
  ['td_dropdown', (o) => ['n', OPTS, 'a', { id: 'x', label: 'L', ...o }], 'td-dropdown', false],
  ['td_multiselect', (o) => ['n', OPTS, ['a'], { id: 'x', label: 'L', element: true, ...o }], 'td-chip-input', false],
  ['td_tree_select', (o) => ['n', TREE, 'a', { id: 'x', label: 'L', ...o }], 'td-tree-select', false],
  ['td_number_input', (o) => ['n', '5', { id: 'x', label: 'L', element: true, ...o }], 'td-number-input', false],
  ['td_scan_input', (o) => ['n', { id: 'x', label: 'L', element: true, ...o }], 'td-scan-input', false],
  ['td_datetime_range', (o) => ['n', null, null, { id: 'x', label: 'L', ...o }], 'td-datetime-range', false],
  ['td_datetime_picker', (o) => ['n', null, { id: 'x', label: 'L', ...o }], 'td-datetime-picker', false],
  ['td_date', (o) => ['n', null, { id: 'x', label: 'L', ...o }], 'td-datetime-picker', false],
  ['td_color_picker', (o) => ['n', { id: 'x', label: 'L', element: true, ...o }], 'td-color-picker', false],
  ['td_icon_picker', (o) => ['n', { id: 'x', label: 'L', ...o }], 'td-icon-picker', false],
  ['td_otp_input', (o) => ['n', { id: 'x', label: 'L', element: true, ...o }], 'td-otp-input', false],
  ['td_dropzone', (o) => ['n', { id: 'x', label: 'L', element: true, ...o }], 'td-dropzone', false],
  ['td_check_matrix', (o) => ['n', [{ key: 'a', label: 'A' }], [{ key: 'r', label: 'R' }], {}, { id: 'x', label: 'L', ...o }], 'td-check-matrix', false],
  ['td_field', (o) => ['n', '', { id: 'x', label: 'L', element: true, ...o }], 'td-input-field', false],
];

describe('php/td.php — full_width option (K-DSU-13)', opts, () => {
  for (const [fn, args, tag] of HOSTS) {
    test(`${fn}: full_width => ${tag}[full-width], nothing else changes; default / falsy values are byte-identical`, () => {
      const plain = call(fn, args({}));
      const on = call(fn, args({ full_width: true }));
      assert.match(on, new RegExp(`^<${tag}[^>]* full-width[ >]`), on.slice(0, 200));
      assert.equal(on.replace(/ full-width(?==|[ >])(="")?/, ''), plain);
      assert.ok(!plain.includes('full-width'));
      for (const v of [false, 0, '', null, '0']) assert.equal(call(fn, args({ full_width: v })), plain, JSON.stringify(v));
    });
  }

  test('attrs / wrap_attrs cannot set the attribute on the host (it is owned)', () => {
    for (const [fn, args, tag] of HOSTS.filter(([f]) => ['td_dropdown', 'td_multiselect', 'td_tree_select', 'td_datetime_range', 'td_datetime_picker', 'td_check_matrix'].includes(f))) {
      const out = call(fn, args({ element: true, attrs: { 'full-width': true } }));
      assert.ok(!new RegExp(`^<${tag}[^>]* full-width`).test(out), fn + ': ' + out.slice(0, 200));
    }
    const field = call('td_field', ['n', '', { id: 'x', element: true, wrap_attrs: { 'full-width': true } }]);
    assert.ok(!field.includes('full-width'), field.slice(0, 200));
  });

  test('native td_field / td_number_input: the bare .td-field root gets td-field--full (no host exists)', () => {
    for (const [fn, a] of [['td_field', ['n', '', { id: 'x' }]], ['td_number_input', ['n', '5', { id: 'x', element: false }]]]) {
      const plain = call(fn, a);
      const on = call(fn, [a[0], a[1], { ...a[2], full_width: true }]);
      assert.ok(on.includes(' td-field--full'), on.slice(0, 200));
      assert.ok(!on.includes('full-width'));
      assert.equal(on.replace(' td-field--full', ''), plain);
      assert.ok(!plain.includes('td-field--full'));
    }
  });

  test('bare-div fallbacks without a kit host ignore the option (byte-identical)', () => {
    for (const [fn, args] of [
      ['td_multiselect', (o) => ['n', OPTS, ['a'], { id: 'x', element: false, ...o }]],
      ['td_scan_input', (o) => ['n', { id: 'x', element: false, ...o }]],
      ['td_color_picker', (o) => ['n', { id: 'x', element: false, ...o }]],
      ['td_otp_input', (o) => ['n', { id: 'x', element: false, ...o }]],
      ['td_dropzone', (o) => ['n', { id: 'x', element: false, ...o }]],
    ]) {
      assert.equal(call(fn, args({ full_width: true })), call(fn, args({})), fn);
    }
  });
});
