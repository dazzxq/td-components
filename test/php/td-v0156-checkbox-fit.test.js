// v0.156.0 — PHP side of `fit` (K-DSU-11 follow-up): td_checkbox(..., ['fit' => true]):
//   - element mode puts the boolean host attribute `fit` on <td-checkbox> and NOTHING else changes;
//   - native mode adds the modifier class `td-checkbox--fit` to the label and NOTHING else changes;
//   - without the option (absent / falsy) the markup is byte-identical to the same call without it (default unchanged);
//   - td_toggle has no `fit` (no CSS for it): the option changes nothing there.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { HAS_PHP, PHP_BIN, ROOT } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

/** Calls in ONE php process; each returns { html, warns }. */
function run(calls) {
  const code = `require ${JSON.stringify(join(ROOT, 'php/td.php'))}; TdComponents\\Td::configure('/', ${JSON.stringify(ROOT)});`
    + ` $calls = json_decode(${JSON.stringify(JSON.stringify(calls))}, true, 64, JSON_THROW_ON_ERROR); $out = [];`
    + ' foreach ($calls as [$fn, $a]) { $w = []; set_error_handler(function (int $no, string $msg) use (&$w): bool {'
    + ' $w[] = $msg; return true; });'
    + " $html = $fn(...$a); restore_error_handler(); $out[] = ['html' => $html, 'warns' => $w]; }"
    + ' echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);';
  const r = spawnSync(PHP_BIN, ['-d', 'display_errors=stderr', '-d', 'log_errors=0', '-d', 'error_reporting=E_ALL', '-d', 'xdebug.mode=off', '-r', code], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '', r.stderr);
  return JSON.parse(r.stdout);
}
const html = (fn, args) => { const [o] = run([[fn, args]]); assert.deepEqual(o.warns, []); return o.html; };

const BASES = [
  ['native label-less', ['pick', false, '', { aria_label: 'Chọn ảnh' }]],
  ['native checked sm', ['pick', true, '', { size: 'sm', class: 'photo__check', aria_label: 'x' }]],
  ['native labelled start', ['agree', false, 'Đồng ý', { label_position: 'start' }]],
  ['element label-less', ['pick', false, '', { aria_label: 'Chọn ảnh', id: 'p1', element: true }]],
  ['element labelled start', ['agree', true, 'Đồng ý', { label_position: 'start', id: 'a1', element: true, class: 'c', attrs: { 'data-x': '1' } }]],
  ['element helper_text', ['agree', false, 'Đồng ý', { id: 'a2', helper_text: 'Ghi chú' }]],
];

describe('php/td.php — td_checkbox fit (v0.156.0)', opts, () => {
  for (const [name, args] of BASES) {
    for (const [vn, v] of [['absent', undefined], ['false', false], ['null', null], ['0', 0], ['empty string', ''], ['empty array', []]]) {
      test(`${name}: fit ${vn} is byte-identical to the call without it`, () => {
        const base = html('td_checkbox', args);
        const withFit = structuredClone(args);
        if (v !== undefined) withFit[3].fit = v;
        const out = html('td_checkbox', withFit);
        assert.equal(out, base);
        assert.ok(!/td-checkbox--fit|\sfit[\s=>]/.test(out), out);
      });
    }
  }

  for (const [name, args] of BASES.filter(([n]) => n.startsWith('native'))) {
    test(`${name}: fit => true adds only the class td-checkbox--fit on the label`, () => {
      const base = html('td_checkbox', args);
      const withFit = structuredClone(args);
      withFit[3].fit = true;
      const out = html('td_checkbox', withFit);
      assert.match(out, /^<label class="td-checkbox td-checkbox--(sm|md|lg)[^"]* td-checkbox--fit[ "]/);
      assert.equal(out.replace(' td-checkbox--fit', ''), base);
      assert.equal((out.match(/td-checkbox--fit/g) || []).length, 1);
    });
  }

  for (const [name, args] of BASES.filter(([n]) => !n.startsWith('native'))) {
    test(`${name}: fit => true adds only the boolean host attribute fit`, () => {
      const base = html('td_checkbox', args);
      const withFit = structuredClone(args);
      withFit[3].fit = true;
      const out = html('td_checkbox', withFit);
      assert.match(out, /^<td-checkbox [^>]*\bfit(?=[ >])(?!=)/);
      assert.equal(out.replace(/^(<td-checkbox [^>]*?) fit(?=[ >])/, '$1'), base);
      assert.equal((out.match(/ fit[ >]/g) || []).length, 1);
    });
  }

  test('native: fit keeps caller class after the modifiers and does not touch the input', () => {
    const out = html('td_checkbox', ['n', false, '', { fit: true, class: 'photo__check', label_position: 'start', size: 'lg' }]);
    assert.ok(out.startsWith('<label class="td-checkbox td-checkbox--lg td-checkbox--label-start td-checkbox--fit photo__check">'), out);
  });

  test('element: attrs cannot set fit (allowlist) — only the option does, exactly once', () => {
    const on = html('td_checkbox', ['n', false, '', { fit: true, element: true, attrs: { fit: 'x' } }]);
    assert.equal((on.match(/ fit[ >=]/g) || []).length, 1, on);
    assert.ok(!/fit="x"/.test(on), on);
    const off = html('td_checkbox', ['n', false, '', { element: true, attrs: { fit: 'x' } }]);
    assert.ok(!/ fit[ >=]/.test(off), off);
  });

  test('td_toggle ignores fit (byte-identical, no attribute, no class)', () => {
    for (const o of [{}, { element: true, id: 't1' }]) {
      const base = html('td_toggle', ['n', true, 'Bật', o]);
      assert.equal(html('td_toggle', ['n', true, 'Bật', { ...o, fit: true }]), base);
    }
  });
});
