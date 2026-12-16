// PHP td_choice_group 'tooltips' (K-DCMS-13): opt-in, segmented + icon_only only. Host attribute `tooltips` + `data-tooltip="{label}"`
// on the <label> of each option with a VALID icon (the exact tree <td-choice-group> renders, choice-group@1); every other input →
// output byte-identical to the call without the key.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { HAS_PHP, PHP_BIN, ROOT } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

/** td_choice_group calls in ONE php process → their HTML (warnings forbidden except where asked: each call → { html, warns }). */
function run(calls) {
  const code = `require ${JSON.stringify(join(ROOT, 'php/td.php'))}; TdComponents\\Td::configure('/', ${JSON.stringify(ROOT)});`
    + ` $calls = json_decode(${JSON.stringify(JSON.stringify(calls))}, true, 64, JSON_THROW_ON_ERROR); $out = [];`
    + ' foreach ($calls as $a) { $w = []; set_error_handler(function (int $no, string $msg) use (&$w): bool { $w[] = $msg; return true; });'
    + ' $html = td_choice_group(...$a); restore_error_handler(); $out[] = [\'html\' => $html, \'warns\' => $w]; }'
    + ' echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);';
  const r = spawnSync(PHP_BIN, ['-d', 'display_errors=stderr', '-d', 'error_reporting=E_ALL', '-r', code], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '', r.stderr);
  return JSON.parse(r.stdout);
}
const OPTS = [{ value: 'a', label: 'Lưới', icon: 'sun' }, { value: 'b', label: 'Danh "sách" <b>', icon: 'moon' },
  { value: 'c', label: 'Không icon' }, { value: 'd', label: 'Icon sai', icon: 'Khong-co-icon-nay' }];
const BASE = { id: 'g', aria_label: 'X', variant: 'segmented', icon_only: true };

describe('php/td.php — td_choice_group tooltips', opts, () => {
  test('segmented + icon_only + tooltips → host attribute + data-tooltip on the options with a valid icon, escaped', () => {
    const [plain, tip] = run([['n', OPTS, 'a', BASE], ['n', OPTS, 'a', { ...BASE, tooltips: true }]]);
    assert.ok(tip.html.startsWith('<td-choice-group data-td-ssr="choice-group@1" id="g" name="n" value="a" variant="segmented" icon-only tooltips aria-label="X">'), tip.html.slice(0, 220));
    const tags = [...tip.html.matchAll(/<label class="td-choice__option"[^>]*>/g)].map((m) => m[0]);
    assert.equal(tags.length, 4);
    assert.ok(tags[0].includes(' data-tooltip="Lưới"'));
    assert.ok(tags[1].includes(' data-tooltip="Danh &quot;sách&quot; &lt;b&gt;"'), tags[1]);
    assert.ok(!tags[2].includes('data-tooltip'), 'no icon → none');
    assert.ok(!tags[3].includes('data-tooltip'), 'invalid icon → none');
    // nothing else changes
    assert.equal(tip.html.replace(' tooltips', '').replace(/ data-tooltip="[^"]*"/g, ''), plain.html);
  });

  test('absent, false, or not effective (no icon_only / not segmented) → byte-identical to the call without the key', () => {
    const calls = [];
    const bases = [BASE, { ...BASE, icon_only: false }, { id: 'g', aria_label: 'X', variant: 'button', icon_only: true },
      { id: 'g', aria_label: 'X', variant: 'swatch' }, { id: 'g', aria_label: 'X' }];
    const bad = [false, null, 0, '', []];
    for (const b of bases) {
      calls.push(['n', OPTS, 'a', b]);
      for (const v of bad) calls.push(['n', OPTS, 'a', { ...b, tooltips: v }]);
      if (b !== BASE) calls.push(['n', OPTS, 'a', { ...b, tooltips: true }]);
    }
    const out = run(calls);
    let i = 0;
    for (const b of bases) {
      const ref = out[i++];
      assert.ok(!ref.html.includes('tooltip'));
      for (const v of bad) assert.deepEqual(out[i++], ref, JSON.stringify([b, v]));
      if (b !== BASE) assert.deepEqual(out[i++], ref, `${JSON.stringify(b)} tooltips true (ignored)`);
    }
  });
});
