// PHP td_choice_group 'columns' (segmented N-column grid): the host attribute only (segmented + an integer 2–12);
// every other input → output byte-identical to the call without the key (the rest of the markup = render(), choice-group@1).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { HAS_PHP, PHP_BIN, ROOT } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

/** td_choice_group calls in ONE php process → their HTML (warnings forbidden). */
function run(calls) {
  const code = `require ${JSON.stringify(join(ROOT, 'php/td.php'))}; TdComponents\\Td::configure('/', ${JSON.stringify(ROOT)});`
    + ` $calls = json_decode(${JSON.stringify(JSON.stringify(calls))}, true, 64, JSON_THROW_ON_ERROR); $out = [];`
    + ' foreach ($calls as $a) { $out[] = td_choice_group(...$a); }'
    + ' echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);';
  const r = spawnSync(PHP_BIN, ['-d', 'display_errors=stderr', '-d', 'error_reporting=E_ALL', '-r', code], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '', r.stderr);
  return JSON.parse(r.stdout);
}
const OPTS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }];

describe('php/td.php — td_choice_group columns', opts, () => {
  test('segmented + columns 2–12 (int or digit string) → host attribute `columns`, inner markup unchanged', () => {
    const base = { id: 'g', aria_label: 'X', variant: 'segmented' };
    const [plain, six, str, twelve] = run([['n', OPTS, 'a', base], ['n', OPTS, 'a', { ...base, columns: 6 }],
      ['n', OPTS, 'a', { ...base, columns: '6' }], ['n', OPTS, 'a', { ...base, columns: 12 }]]);
    assert.ok(six.startsWith('<td-choice-group data-td-ssr="choice-group@1" id="g" name="n" value="a" variant="segmented" columns="6" aria-label="X">'), six.slice(0, 200));
    assert.equal(six.replace(' columns="6"', ''), plain);
    assert.equal(str, six);
    assert.ok(twelve.includes(' columns="12"'));
  });

  test('absent, out of range, not an integer, or another variant → byte-identical to the call without the key', () => {
    const calls = [];
    const bad = [undefined, 0, 1, 13, -3, 2.5, '07', ' 6', '6 ', 'x', true, null, [], '1e1'];
    for (const variant of ['segmented', 'button', 'swatch']) {
      const o = { id: `c-${variant}`, aria_label: 'X', variant };
      calls.push(['c', OPTS, 'a', o]);
      for (const v of bad) calls.push(['c', OPTS, 'a', v === undefined ? o : { ...o, columns: v }]);
      if (variant !== 'segmented') calls.push(['c', OPTS, 'a', { ...o, columns: 6 }]);
    }
    const out = run(calls);
    let i = 0;
    for (const variant of ['segmented', 'button', 'swatch']) {
      const ref = out[i++];
      assert.ok(!ref.includes('columns'), variant);
      for (const v of bad) assert.equal(out[i++], ref, `${variant} columns ${JSON.stringify(v)}`);
      if (variant !== 'segmented') assert.equal(out[i++], ref, `${variant} columns 6 (ignored)`);
    }
  });
});
