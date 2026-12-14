// v0.145.0 (ADR 0053) — PHP td_setting_row(): the CSS-only `.td-setting-row` tree.
// Escaping (label / hint / control string = TEXT; markup only through Td::html), id-like options (whitespace → ignored),
// reserved attrs, layout / child classes, depends + depends_on (always the lock fieldset; disabled + aria-disabled when off).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { HAS_PHP, PHP_BIN, ROOT } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

/**
 * One php process. A call is { label, control, o, trust: { control?: bool, hint?: bool } }; `control` may be the
 * string 'TOGGLE' (→ Td::html(td_toggle('t', true, '', ['aria_label' => 'T']))).
 */
function rows(calls) {
  const code = `require ${JSON.stringify(join(ROOT, 'php/td.php'))}; TdComponents\\Td::configure('/', ${JSON.stringify(ROOT)});`
    + ` $calls = json_decode(${JSON.stringify(JSON.stringify(calls))}, true, 64, JSON_THROW_ON_ERROR); $out = [];`
    + ' foreach ($calls as $c) { $o = $c["o"] ?? []; $t = $c["trust"] ?? [];'
    + ' if (!empty($t["hint"])) { $o["hint"] = TdComponents\\Td::html($o["hint"]); }'
    + ' $ctl = $c["control"] === "TOGGLE" ? td_toggle("t", true, "", ["aria_label" => "T"]) : $c["control"];'
    + ' if (!empty($t["control"]) || $c["control"] === "TOGGLE") { $ctl = TdComponents\\Td::html($ctl); }'
    + ' $out[] = td_setting_row($c["label"], $ctl, $o); }'
    + ' echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);';
  const r = spawnSync(PHP_BIN, ['-d', 'display_errors=stderr', '-d', 'log_errors=0', '-d', 'error_reporting=E_ALL', '-d', 'xdebug.mode=off', '-r', code], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '', r.stderr);
  return JSON.parse(r.stdout);
}
const row = (label, control, o, trust) => rows([{ label, control, o, trust }])[0];

describe('php/td.php — td_setting_row (v0.145.0)', opts, () => {
  test('minimal: tree, order, no hint / id / aria-disabled / data-td-depends', () => {
    assert.equal(row('Bật tính năng', '<b>x</b>', {}, { control: true }),
      '<div class="td-setting-row"><div class="td-setting-row__text"><span class="td-setting-row__label">Bật tính năng</span></div>'
      + '<div class="td-setting-row__control"><b>x</b></div></div>');
  });

  test('full: for → <label for>, hint (+ default hint id), child, layout, depends, id, class', () => {
    const h = row('Giới hạn', '<input id="lim" type="number">', {
      id: 'r1', for: 'lim', hint: 'Tối đa 100', child: true, layout: 'inline', depends: 'feat', class: 'a b',
    }, { control: true });
    assert.equal(h,
      '<div class="td-setting-row td-setting-row--child td-setting-row--inline a b" id="r1" data-td-depends="feat">'
      + '<div class="td-setting-row__text"><label class="td-setting-row__label" for="lim">Giới hạn</label>'
      + '<span class="td-setting-row__hint" id="r1-hint">Tối đa 100</span></div>'
      + '<fieldset class="td-setting-row__control" data-td-row-lock><legend class="td-setting-row__lock-legend" hidden></legend><input id="lim" type="number"></fieldset></div>');
    assert.doesNotMatch(h, /aria-disabled|disabled=|\sdisabled[\s>]/);
  });

  test('escaping: label / hint text / control string are TEXT; Td::html markup verbatim', () => {
    const evil = '<img src=x onerror=alert(1)>"&';
    const h = row(evil, evil, { hint: evil });
    assert.doesNotMatch(h, /<img/);
    assert.equal((h.match(/&lt;img src=x onerror=alert\(1\)&gt;&quot;&amp;/g) || []).length, 3);
    const t = row('L', 'x', { hint: 'a <a href="/h">link</a>' }, { hint: true });
    assert.match(t, /<span class="td-setting-row__hint">a <a href="\/h">link<\/a><\/span>/);
  });

  test('id-like options: whitespace / empty / non-scalar ignored, quotes escaped', () => {
    const h = row('L', 'x', { id: 'a b', for: 'x y', depends: 'p q', hint: 'h', hint_id: 'k l' });
    assert.doesNotMatch(h, / id=| for=|data-td-depends/);
    assert.match(h, /<span class="td-setting-row__label">L<\/span>/);
    const q = row('L', 'x', { id: 'a"b', for: 'c"d', depends: 'e"f', hint: 'h' });
    assert.match(q, /id="a&quot;b"/);
    assert.match(q, /for="c&quot;d"/);
    assert.match(q, /data-td-depends="e&quot;f"/);
    assert.match(q, /id="a&quot;b-hint"/);
    assert.doesNotMatch(row('L', 'x', { id: ['a'], depends: 5.5 }), /id="/);
  });

  test('layout: only stack | inline; child only when truthy', () => {
    assert.match(row('L', 'x', { layout: 'stack' }), /^<div class="td-setting-row td-setting-row--stack">/);
    for (const layout of ['evil', '', 'STACK', null, 1]) assert.match(row('L', 'x', { layout }), /^<div class="td-setting-row">/);
    assert.match(row('L', 'x', { child: 0 }), /^<div class="td-setting-row">/);
  });

  test('child level (K-DCMS-08): int >= 2 → data-td-level (clamped to 6); true / 1 / non-int = level 1, byte-identical, no attribute', () => {
    const base = row('L', 'x', { child: true });
    assert.match(base, /^<div class="td-setting-row td-setting-row--child">/);
    for (const child of [1, '1', '3', 2.5, 'yes']) assert.equal(row('L', 'x', { child }), base, JSON.stringify(child));
    assert.equal(row('L', 'x', { child: 2 }), base.replace('--child">', '--child" data-td-level="2">'));
    assert.match(row('L', 'x', { child: 3, id: 'r', depends: 'p' }), /^<div class="td-setting-row td-setting-row--child" id="r" data-td-depends="p" data-td-level="3">/);
    assert.match(row('L', 'x', { child: 99 }), / data-td-level="6">/);
    for (const child of [0, false, null]) assert.doesNotMatch(row('L', 'x', { child }), /data-td-level|--child/);
    assert.equal(row('L', 'x', { child: -3 }), base); // truthy as before: level 1
    // data-td-* stays reserved: attrs cannot forge a level
    assert.doesNotMatch(row('L', 'x', { attrs: { 'data-td-level': '4' } }), /data-td-level/);
  });

  test('depends → ALWAYS the control cell as the lock fieldset (kit legend first); depends_on:false adds aria-disabled + fieldset[disabled]; no valid depends → plain div cell', () => {
    const LEG = '<legend class="td-setting-row__lock-legend" hidden></legend>';
    const locked = row('L', '<i>c</i>', { depends: 'p', depends_on: false }, { control: true });
    assert.match(locked, /^<div class="td-setting-row" data-td-depends="p" aria-disabled="true">/);
    assert.ok(locked.endsWith('<fieldset class="td-setting-row__control" data-td-row-lock disabled>' + LEG + '<i>c</i></fieldset></div>'), locked);
    assert.doesNotMatch(locked, /<div class="td-setting-row__control"/);
    for (const o of [{ depends: 'p', depends_on: true }, { depends: 'p' }]) {
      const h = row('L', 'x', o);
      assert.ok(h.endsWith('<fieldset class="td-setting-row__control" data-td-row-lock>' + LEG + 'x</fieldset></div>'), JSON.stringify(o));
      assert.doesNotMatch(h, /aria-disabled|disabled/, JSON.stringify(o));
    }
    // a caller's own <legend> in the control comes AFTER the kit legend (first legend child = the kit one)
    const own = row('L', '<legend><input name="x"></legend>', { depends: 'p' }, { control: true });
    assert.ok(own.indexOf('td-setting-row__lock-legend') < own.indexOf('<legend><input'), own);
    for (const o of [{ depends_on: false }, { depends: 'p x', depends_on: false }]) {
      const h = row('L', 'x', o);
      assert.doesNotMatch(h, /aria-disabled|fieldset|legend/, JSON.stringify(o));
      assert.match(h, /<div class="td-setting-row__control">x<\/div>/);
    }
  });

  test('attrs: allowlisted pass-through; class / id / aria-disabled / data-td-* from attrs are dropped', () => {
    const h = row('L', 'x', { id: 'r', attrs: { 'data-x': '1', class: 'evil', id: 'evil', 'aria-disabled': 'true', 'data-td-depends': 'evil', 'DATA-TD-Y': 'z', title: 'a"b' } });
    assert.match(h, /^<div class="td-setting-row" id="r" data-x="1" title="a&quot;b">/);
    assert.doesNotMatch(h, /evil|data-td-y|aria-disabled/i);
  });

  test('composes with the kit helpers: Td::html(td_toggle(...)) is printed verbatim inside the control cell', () => {
    const h = row('Nhận email', 'TOGGLE', { hint: 'Một email mỗi tuần' });
    assert.match(h, /<div class="td-setting-row__control"><label class="td-switch td-switch--md"><input type="checkbox" role="switch"/);
    assert.match(h, /aria-label="T"/);
  });
});
