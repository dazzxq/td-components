// K-OVR-5 — PHP side of td-dropdown `label-position="inline"`: td_dropdown option `label_position` => 'inline' puts
// `label-position="inline"` on the host (native and element mode — the CSS hook that applies before the module arrives);
// no option, any other value or a non-string print nothing (the markup is byte-identical to the stacked default); the
// attribute is owned (`attrs` cannot set it) and nothing else in the markup changes.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { HAS_PHP, runPhp } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

const dd = (...calls) => runPhp(calls.map((args) => ({ fn: 'td_dropdown', args }))).map((r) => {
  assert.equal(r.error, undefined, r.message);
  return r.out;
});
const OPTS = { a: 'A', b: 'B' };

describe('php/td.php — td_dropdown label_position (K-OVR-5)', opts, () => {
  for (const element of [false, true]) {
    test(`${element ? 'element' : 'native'} mode: 'inline' → label-position on the host, nothing else changes`, () => {
      const base = { id: 'd', label: 'Tỉnh', element };
      const [plain, inline] = dd(['n', OPTS, 'a', base], ['n', OPTS, 'a', { ...base, label_position: 'inline' }]);
      assert.ok(inline.includes(' label-position="inline"'), inline);
      assert.equal(inline.replace(' label-position="inline"', ''), plain);
      assert.ok(!plain.includes('label-position'));
    });
    test(`${element ? 'element' : 'native'} mode: other values / non-strings print nothing — byte-identical default`, () => {
      const base = { id: 'd', label: 'Tỉnh', element };
      const [plain, ...rest] = dd(['n', OPTS, 'a', base], ...['start', 'end', 'INLINE', ' inline', '', true, 1, null, ['inline']]
        .map((v) => ['n', OPTS, 'a', { ...base, label_position: v }]));
      for (const h of rest) assert.equal(h, plain);
    });
  }
  test('the attribute is owned: attrs cannot set it (element mode)', () => {
    const [h] = dd(['n', OPTS, 'a', { id: 'd', label: 'T', element: true, attrs: { 'label-position': 'inline' } }]);
    assert.ok(!h.includes('label-position'), h);
  });
});
