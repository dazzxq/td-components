// K-DSU-24 / K-DSU-9 — PHP side of td-tabs: td_tabs() prints the host `<td-tabs>` + the tablist row td-tabs builds from `tabs` (tablist
// mode), so the row has its place before the module loads. The markup is the same as src/display/td-tabs.js renders (the browser
// test src/display/td-k-dsu-9-tabs-count-dot.engines.browser-test.js compares the SAME literal with the DOM td-tabs builds).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { HAS_PHP, PHP_BIN, ROOT } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

/**
 * td_tabs calls in ONE php process, each with its td_tabs warnings. An argument {"__f": "NAN" | "INF" | "-INF" | "-0"} becomes
 * that float (JSON cannot carry them).
 * @param {Array<[any[], object?]>} calls
 */
function run(calls) {
  const code = `require ${JSON.stringify(join(ROOT, 'php/td.php'))}; TdComponents\\Td::configure('/', ${JSON.stringify(ROOT)});`
    + ' $fix = function ($v) use (&$fix) { if (!is_array($v)) return $v;'
    + ' if (count($v) === 1 && isset($v["__f"])) return ["NAN" => NAN, "INF" => INF, "-INF" => -INF, "-0" => -0.0][$v["__f"]];'
    + ' return array_map($fix, $v); };'
    + ' $calls = json_decode((string) file_get_contents(\'php://stdin\'), true, 64, JSON_THROW_ON_ERROR); $out = [];'
    + ' foreach ($calls as [$tabs, $o]) { $w = []; set_error_handler(function (int $no, string $msg) use (&$w): bool {'
    + " if ($no === E_USER_WARNING && str_starts_with($msg, 'td_tabs:')) { $w[] = $msg; return true; } return false; });"
    + ' $html = td_tabs($fix($tabs), $fix($o)); restore_error_handler(); $out[] = [\'html\' => $html, \'warns\' => $w]; }'
    + ' echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);';
  const r = spawnSync(PHP_BIN, ['-d', 'display_errors=stderr', '-r', code], { encoding: 'utf8', input: JSON.stringify(calls.map(([t, o]) => [t, o ?? {}])) });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.equal(r.stderr, '', r.stderr);
  return JSON.parse(r.stdout);
}
const one = (tabs, o) => run([[tabs, o]])[0];
const html = (tabs, o) => one(tabs, o).html;
const tab = (html, id) => new RegExp(`<button [^>]*data-tab-id="${id}"[^>]*>.*?</button>`, 's').exec(html)?.[0];

export const RICH_TABS = [
  { id: 'new', label: 'Mới', count: 4, tone: 'warning', count_style: 'dot', count_label: '4 đơn mới' },
  { id: 'paid', label: 'Đã trả', count: '99+', tone: 'success' },
  { id: 'err', label: 'Lỗi', count: 2, tone: 'danger', count_label: '2 lỗi' },
  { id: 'off', label: 'Khoá', disabled: true, disabled_reason: 'Chưa có quyền' },
];
export const RICH_OPTS = { id: 'st', size: 'sm', layout: 'fit', label: 'Lọc theo trạng thái', active: 'paid' };
export const RICH_ROW = '<td-tabs id="st" size="sm" layout="fit" active-tab="paid" aria-label="Lọc theo trạng thái">'
  + '<div class="td-tabs td-tabs--sm td-tabs--fit" role="tablist" aria-label="Lọc theo trạng thái"><span class="td-tabs__indicator" aria-hidden="true"></span>'
  + '<button type="button" role="tab" class="td-tabs__tab" id="st-tab-0" data-tab-id="new" aria-selected="false" tabindex="-1"><span class="td-tabs__label" data-label="Mới">Mới</span><span class="td-tabs__count" data-tone="warning" data-count-style="dot"><span class="td-tabs__count-sep">, </span><span class="td-tabs__count-sr">4 đơn mới</span></span></button>'
  + '<button type="button" role="tab" class="td-tabs__tab" id="st-tab-1" data-tab-id="paid" aria-selected="true" tabindex="0"><span class="td-tabs__label" data-label="Đã trả">Đã trả</span><span class="td-tabs__count" data-tone="success"><span class="td-tabs__count-sep">, </span>99+</span></button>'
  + '<button type="button" role="tab" class="td-tabs__tab" id="st-tab-2" data-tab-id="err" aria-selected="false" tabindex="-1"><span class="td-tabs__label" data-label="Lỗi">Lỗi</span><span class="td-tabs__count" data-tone="danger"><span class="td-tabs__count-sep">, </span><span aria-hidden="true">2</span><span class="td-tabs__count-sr">2 lỗi</span></span></button>'
  + '<button type="button" role="tab" class="td-tabs__tab" id="st-tab-3" data-tab-id="off" aria-selected="false" tabindex="-1" aria-disabled="true" title="Chưa có quyền"><span class="td-tabs__label" data-label="Khoá">Khoá</span></button>'
  + '</div></td-tabs>';

describe('php/td.php — td_tabs (K-DSU-24)', opts, () => {
  test('markup: host + tablist row, exactly what td-tabs builds (rich case)', () => {
    const r = one(RICH_TABS, RICH_OPTS);
    assert.equal(r.html, RICH_ROW);
    assert.deepEqual(r.warns, []);
  });

  test('defaults: no options → md, equal, first tab selected, no id / size / layout attributes', () => {
    assert.equal(html([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]),
      '<td-tabs active-tab="a" aria-label="Các thẻ"><div class="td-tabs td-tabs--md" role="tablist" aria-label="Các thẻ">'
      + '<span class="td-tabs__indicator" aria-hidden="true"></span>'
      + '<button type="button" role="tab" class="td-tabs__tab" data-tab-id="a" aria-selected="true" tabindex="0"><span class="td-tabs__label" data-label="A">A</span></button>'
      + '<button type="button" role="tab" class="td-tabs__tab" data-tab-id="b" aria-selected="false" tabindex="-1"><span class="td-tabs__label" data-label="B">B</span></button></div></td-tabs>');
  });

  test('no tabs → the empty state row, size kept', () => {
    assert.equal(html([]), '<td-tabs aria-label="Các thẻ"><div class="td-tabs td-tabs--md" data-state="empty"></div></td-tabs>');
    assert.equal(html([], { size: 'sm', layout: 'fit' }), '<td-tabs size="sm" layout="fit" aria-label="Các thẻ"><div class="td-tabs td-tabs--sm td-tabs--fit" data-state="empty"></div></td-tabs>');
  });

  test('selection: active wins when enabled; unknown / disabled / absent → first enabled; all disabled → none selected, first is the Tab stop', () => {
    const tabs = [{ id: 'a', label: 'A', disabled: true }, { id: 'b', label: 'B' }, { id: 'c', label: 'C' }];
    assert.match(html(tabs, { active: 'c' }), /active-tab="c"/);
    for (const active of ['a', 'zzz', '', null, 5, ['c']]) {
      const h = html(tabs, { active });
      assert.match(h, /active-tab="b"/, String(active));
      assert.match(tab(h, 'b'), /aria-selected="true" tabindex="0"/);
      assert.match(tab(h, 'a'), /aria-selected="false" tabindex="-1"/);
    }
    const all = html([{ id: 'a', label: 'A', disabled: true }, { id: 'b', label: 'B', disabled: true }], { active: 'b' });
    assert.ok(!all.includes('active-tab'), all);
    assert.ok(!all.includes('aria-selected="true"'), all);
    assert.match(tab(all, 'a'), /aria-selected="false" tabindex="0"/);
    assert.match(tab(all, 'b'), /aria-selected="false" tabindex="-1"/);
    assert.match(html([{ id: 7, label: 'A' }, { id: 8, label: 'B' }], { active: 8 }), /active-tab="8"/);
  });

  test('disabled is strictly === true; the reason is the title (cut to 200), only for a locked tab', () => {
    const h = html([{ id: 'a', label: 'A', disabled: 'true' }, { id: 'b', label: 'B', disabled: 1 }, { id: 'c', label: 'C', disabled: true, disabled_reason: ' ' + 'x'.repeat(250) }, { id: 'd', label: 'D', disabled_reason: 'nope' }]);
    assert.ok(!tab(h, 'a').includes('aria-disabled'));
    assert.ok(!tab(h, 'b').includes('aria-disabled'));
    assert.ok(!tab(h, 'd').includes('title='));
    assert.ok(tab(h, 'c').includes(`title="${'x'.repeat(200)}"`));
    assert.ok(!/(?<![-\w])disabled\b/.test(tab(h, 'c').replace(/"[^"]*"/g, '""')), 'never the native disabled');
  });

  test('count: finite numbers and non-blank strings only (= countText); 0 → "0", -0 → "0", NAN / INF / bool / array / blank → no count', () => {
    const cases = [[0, '0'], [12, '12'], [1.5, '1.5'], [{ __f: '-0' }, '0'], ['99+', '99+'], [' 7 ', ' 7 '], ['0', '0']];
    for (const [count, text] of cases) {
      assert.match(html([{ id: 'a', label: 'A', count }]), new RegExp(`<span class="td-tabs__count-sep">, </span>${text.replace('+', '\\+')}</span>`), JSON.stringify(count));
    }
    for (const count of [{ __f: 'NAN' }, { __f: 'INF' }, { __f: '-INF' }, null, true, false, [], [1], '', '   ', {}]) {
      assert.ok(!html([{ id: 'a', label: 'A', count }]).includes('td-tabs__count'), JSON.stringify(count));
    }
  });

  test('tone: allowlist, neutral otherwise; without a count it prints nothing', () => {
    for (const t of ['neutral', 'info', 'success', 'warning', 'danger']) {
      assert.match(html([{ id: 'a', label: 'A', count: 1, tone: t }]), new RegExp(`class="td-tabs__count" data-tone="${t}"`));
    }
    for (const t of ['DANGER', 'red', '', null, 1, ['danger'], '" onmouseover="x']) {
      const h = html([{ id: 'a', label: 'A', count: 1, tone: t }]);
      assert.match(h, /class="td-tabs__count" data-tone="neutral"/, String(t));
      assert.ok(!h.includes('onmouseover'));
    }
    assert.ok(!html([{ id: 'a', label: 'A', tone: 'danger' }]).includes('data-tone'));
  });

  describe('count_style dot (K-DSU-9)', () => {
    test('dot: no number in the markup, the clipped text is the count; count_label wins; the attribute is only printed for a dot', () => {
      assert.ok(html([{ id: 'a', label: 'A', count: 4, tone: 'warning', count_style: 'dot' }]).includes(
        '<span class="td-tabs__count" data-tone="warning" data-count-style="dot"><span class="td-tabs__count-sep">, </span><span class="td-tabs__count-sr">4</span></span>'));
      assert.ok(html([{ id: 'a', label: 'A', count: 4, tone: 'warning', count_style: 'dot', count_label: '4 đơn' }]).includes(
        '<span class="td-tabs__count-sr">4 đơn</span></span>'));
      assert.ok(!html([{ id: 'a', label: 'A', count: 4, count_style: 'dot', count_label: '4 đơn' }]).includes('aria-hidden="true">4'));
    });
    test('default unchanged: no style / any other value / a style without a count → the pill, byte for byte', () => {
      const pill = html([{ id: 'a', label: 'A', count: 4, tone: 'danger' }]);
      assert.ok(pill.includes('<span class="td-tabs__count" data-tone="danger"><span class="td-tabs__count-sep">, </span>4</span>'));
      assert.ok(!pill.includes('data-count-style'));
      for (const s of ['pill', 'DOT', ' dot', '', null, true, 1, ['dot']]) {
        assert.equal(html([{ id: 'a', label: 'A', count: 4, tone: 'danger', count_style: s }]), pill, String(s));
      }
      const none = html([{ id: 'a', label: 'A' }]);
      assert.equal(html([{ id: 'a', label: 'A', count_style: 'dot' }]), none);
      assert.ok(!none.includes('count'));
    });
  });

  test('count_label: needs a count; trimmed; blank / non-string → none', () => {
    assert.ok(html([{ id: 'a', label: 'A', count: 2, count_label: '  2 lỗi  ' }]).includes('<span aria-hidden="true">2</span><span class="td-tabs__count-sr">2 lỗi</span>'));
    for (const l of ['', '   ', 5, null, [], true]) {
      assert.ok(!html([{ id: 'a', label: 'A', count: 2, count_label: l }]).includes('td-tabs__count-sr'), JSON.stringify(l));
    }
    assert.ok(!html([{ id: 'a', label: 'A', count_label: '2 lỗi' }]).includes('2 lỗi'));
  });

  test('icon: a registry name prints the slot + svg; unknown / non-string → none', () => {
    const h = html([{ id: 'a', label: 'A', icon: 'upload' }, { id: 'b', label: 'B', icon: 'no-such-icon-xyz' }, { id: 'c', label: 'C', icon: ['upload'] }, { id: 'd', label: 'D', icon: '"><img src=x onerror=alert(1)>' }]);
    assert.match(tab(h, 'a'), /<span class="td-tabs__icon" data-td-icon="upload" data-td-icon-size="s" aria-hidden="true"><svg [^>]*data-icon="upload"/);
    for (const id of ['b', 'c', 'd']) assert.ok(!tab(h, id).includes('td-tabs__icon'), id);
    assert.ok(!h.includes('<img'));
  });

  test('options: size / layout / activation / class / attrs (owned names and data-td-* reserved)', () => {
    const t = [{ id: 'a', label: 'A' }];
    const h = html(t, { id: 'x1', class: 'ds-tabs mine', size: 'sm', layout: 'fit', activation: 'auto', attrs: {
      'data-ds-tabs': '1', 'aria-describedby': 'hint', id: 'evil', class: 'evil', size: 'md', layout: 'equal', 'active-tab': 'z', activation: 'manual', 'aria-label': 'evil', 'data-td-ssr': 'x', onclick: 'alert(1)', style: 'x:y',
    } });
    assert.ok(h.startsWith('<td-tabs id="x1" class="ds-tabs mine" size="sm" layout="fit" active-tab="a" activation="auto" aria-label="Các thẻ" data-ds-tabs="1" aria-describedby="hint">'), h);
    for (const bad of ['evil', 'onclick', 'style=', 'data-td-ssr', 'active-tab="z"']) assert.ok(!h.includes(bad), bad);
    for (const [k, v] of [['size', 'lg'], ['size', 'SM'], ['size', null], ['layout', 'equal'], ['layout', 'FIT'], ['activation', 'manual'], ['activation', 'AUTO']]) {
      assert.equal(html(t, { [k]: v }), html(t), `${k}=${v}`);
    }
    assert.equal(html(t, {}), html(t, { size: 'md', layout: 'equal', activation: 'manual' }));
  });

  test('name: label option (trimmed-blank → default) goes on the host and the tablist', () => {
    const h = html([{ id: 'a', label: 'A' }], { label: 'Bộ lọc "đơn"' });
    assert.ok(h.includes('<td-tabs active-tab="a" aria-label="Bộ lọc &quot;đơn&quot;">'));
    assert.ok(h.includes('role="tablist" aria-label="Bộ lọc &quot;đơn&quot;"'));
    for (const l of ['', '   ', null, 5 && ['x']]) assert.ok(html([{ id: 'a', label: 'A' }], { label: l }).includes('aria-label="Các thẻ"'), JSON.stringify(l));
  });

  test('name: attrs aria-labelledby (non-blank) names the tablist instead of aria-label (= td-tabs _applyName); the label is trimmed', () => {
    const t = [{ id: 'a', label: 'A' }];
    for (const key of ['aria-labelledby', 'ARIA-LABELLEDBY']) {
      const h = html(t, { label: 'Tên', attrs: { [key]: ' hd1 hd2 ' } });
      assert.ok(h.includes('role="tablist" aria-labelledby="hd1 hd2">'), h);
      assert.ok(h.startsWith('<td-tabs active-tab="a" aria-label="Tên" '), h);
      assert.ok(!h.includes('role="tablist" aria-label="'), h);
    }
    assert.ok(html(t, { attrs: { 'aria-labelledby': 5 } }).includes('role="tablist" aria-labelledby="5"'));
    // the first entry Td::attrs() prints on the host decides (case-insensitive duplicates): true = bare attribute = blank; false is skipped
    assert.ok(html(t, { attrs: { 'aria-labelledby': true, 'ARIA-LABELLEDBY': 'x' } }).includes('role="tablist" aria-label="Các thẻ"'));
    assert.ok(html(t, { attrs: { 'aria-labelledby': false, 'ARIA-LABELLEDBY': 'x' } }).includes('role="tablist" aria-labelledby="x"'));
    for (const v of ['', '   ', null, ['x'], true, false]) assert.ok(html(t, { attrs: { 'aria-labelledby': v } }).includes('role="tablist" aria-label="Các thẻ"'), JSON.stringify(v));
    assert.ok(html(t, { label: '  Tên  ' }).includes('aria-label="Tên"'));
  });

  test('tab ids: only strings and ints (a float / bool / array id drops the tab with the warning)', () => {
    const r = one([{ id: 1.5, label: 'f' }, { id: true, label: 'b' }, { id: ['x'], label: 'a' }, { id: 7, label: 'i' }, { id: 's', label: 's' }]);
    assert.equal((r.html.match(/<button/g) || []).length, 2);
    assert.match(r.warns[0], /3 tab\(s\) dropped/);
  });

  test('escaping: every value is escaped; nothing from the data can open a tag or an attribute', () => {
    const x = '"><img src=x onerror=alert(1)><script>alert(2)</script>\'';
    const h = html([{ id: x, label: x, count: x, tone: x, count_label: x, disabled: true, disabled_reason: x, count_style: x, icon: x }],
      { id: x, class: x, label: x, active: x, size: x, layout: x, attrs: { 'data-a': x, 'aria-b': x } });
    // the only tags are the kit's own; with the quoted attribute values and the text emptied, no payload is left
    assert.deepEqual([...new Set(h.match(/<\/?[A-Za-z][\w-]*/g))].sort(), ['</button', '</div', '</span', '</td-tabs', '<button', '<div', '<span', '<td-tabs']);
    const skeleton = h.replace(/"[^"]*"/g, '""').replace(/>[^<]*</g, '><');
    assert.ok(!/onerror|alert|script|img|[\x27]/.test(skeleton), skeleton);
    assert.ok(!/<[^>]*[^"]"[^"=>]*>/.test(skeleton.replace(/=""/g, '')), 'quotes are balanced');
  });

  test('href / panel (JS only) are ignored: no link, no aria-controls', () => {
    const h = html([{ id: 'a', label: 'A', href: '/a', panel: 'p1' }]);
    assert.ok(!h.includes('href') && !h.includes('aria-controls') && !h.includes('<a '), h);
  });

  test('texts are cut and lose control characters; label null → ""', () => {
    const h = html([{ id: 'a', label: 'x\u0000y\u0007' + 'z'.repeat(200), count: '1\n2' }, { id: 'b', label: null }]);
    assert.ok(h.includes('data-label="xy' + 'z'.repeat(118) + '"'), h.slice(0, 400));
    assert.ok(h.includes('</span>12</span>'));
    assert.ok(tab(h, 'b').includes('data-label=""></span>') || tab(h, 'b').includes('data-label="">'));
  });

  test('warnings: a tab without an id (or a non-array), a duplicate id, > 50 tabs → ONE warning each, the rest is printed', () => {
    const r = one([{ label: 'no id' }, 'str', { id: '', label: 'e' }, { id: 'a', label: 'A' }, { id: 'a', label: 'A2' }, { id: ['x'], label: 'arr' }]);
    assert.equal((r.html.match(/<button/g) || []).length, 1);
    assert.equal(r.warns.length, 2, r.warns.join(' | '));
    assert.match(r.warns[0], /4 tab\(s\) dropped — every tab needs an id/);
    assert.match(r.warns[1], /1 tab\(s\) dropped — duplicate id/);
    const many = one(Array.from({ length: 60 }, (_, i) => ({ id: 't' + i, label: 'T' + i })));
    assert.equal((many.html.match(/<button/g) || []).length, 50);
    assert.equal(many.warns.length, 1);
    assert.deepEqual(one([{ id: 'a', label: 'A' }]).warns, []);
  });

  test('tab ids: {host id}-tab-{i} only when the host has an id (= td-tabs), by position', () => {
    const t = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }];
    assert.ok(!html(t).includes(' id="'));
    const h = html(t, { id: 'my-tabs' });
    assert.match(tab(h, 'a'), /id="my-tabs-tab-0"/);
    assert.match(tab(h, 'b'), /id="my-tabs-tab-1"/);
  });
});
