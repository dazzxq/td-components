// v0.162.0 (dsuite) — td_form_summary(): server-rendered error summary, plain markup styled by td.css (no JS, no
// custom element). Same classes as the TdFormValidation summary; links are <a href> (field_id → percent-encoded
// fragment, href → Td::safeUrl + relative / fragment only); text escaped; empty → ''.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { HAS_PHP, PHP_BIN, ROOT } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

/** td_form_summary calls in ONE php process, each with its own count of td_form_summary warnings. */
function run(calls) {
  const code = `require ${JSON.stringify(join(ROOT, 'php/td.php'))}; TdComponents\\Td::configure('/', ${JSON.stringify(ROOT)});`
    + ' $calls = json_decode((string) file_get_contents(\'php://stdin\'), true, 64, JSON_THROW_ON_ERROR); $out = [];'
    + ' foreach ($calls as $a) { $w = 0; set_error_handler(function (int $no, string $msg) use (&$w): bool {'
    + " if ($no === E_USER_WARNING && str_starts_with($msg, 'td_form_summary:')) { $w++; return true; } return false; });"
    + ' $html = td_form_summary(...$a); restore_error_handler(); $out[] = [\'html\' => $html, \'warns\' => $w]; }'
    + ' echo json_encode($out, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);';
  const r = spawnSync(PHP_BIN, ['-d', 'display_errors=stderr', '-r', code], { encoding: 'utf8', input: JSON.stringify(calls), maxBuffer: 16 * 1024 * 1024 });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.equal(r.stderr, '', r.stderr);
  return JSON.parse(r.stdout);
}
const one = (...args) => run([args])[0];
const box = (inner, head = '<div class="td-form-summary" role="alert" tabindex="-1">', title = 'Vui lòng kiểm tra lại các trường sau:') =>
  head + (title ? `<p class="td-form-summary__title">${title}</p>` : '') + `<ul class="td-form-summary__list">${inner}</ul></div>`;
const link = (href, text) => `<li class="td-form-summary__item"><a class="td-form-summary__link" href="${href}">${text}</a></li>`;
const plain = (text) => `<li class="td-form-summary__item">${text}</li>`;
const hrefs = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);

describe('php/td.php — td_form_summary (v0.162.0)', opts, () => {
  test('exact markup: title + link items (field_id) + plain items; id / class / data-* on the box', () => {
    const { html, warns } = one([
      { field_id: 'email', text: 'Email: không hợp lệ' },
      'Máy chủ bận',
      { text: 'Số lượng', href: '#qty' },
    ], { title: 'Kiểm tra lại các ô sau', id: 'checkout-errors', class: 'ds-a ds-b', attrs: { 'data-ds-error-summary': '' } });
    assert.equal(warns, 0);
    assert.equal(html, box(link('#email', 'Email: không hợp lệ') + plain('Máy chủ bận') + link('#qty', 'Số lượng'),
      '<div class="td-form-summary ds-a ds-b" role="alert" tabindex="-1" id="checkout-errors" data-ds-error-summary="">',
      'Kiểm tra lại các ô sau'));
  });

  test('empty → "" (no errors, only invalid entries)', () => {
    const [a, b, c] = run([[[]], [['', '   ', null, [], { text: '' }, { field_id: 'x' }]], [[], { title: 'X' }]]);
    assert.equal(a.html, '');
    assert.equal(a.warns, 0);
    assert.equal(b.html, '');
    assert.equal(b.warns, 1, 'one warning per call for dropped entries');
    assert.equal(c.html, '');
  });

  test('text / title / attrs are escaped; event handlers and owned names refused', () => {
    const { html } = one([{ field_id: 'a', text: '<script>alert(1)</script>"\'&' }],
      { title: '"><img src=x onerror=alert(1)>', attrs: { onclick: 'x', role: 'status', tabindex: '0', id: 'y', class: 'z', 'data-td-fv': '', 'data-ok': '"><b>', 'aria-label': 'Lỗi' } });
    assert.equal(html, box(link('#a', '&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#039;&amp;'),
      '<div class="td-form-summary" role="alert" tabindex="-1" data-ok="&quot;&gt;&lt;b&gt;" aria-label="Lỗi">',
      '&quot;&gt;&lt;img src=x onerror=alert(1)&gt;'));
  });

  test('title "" → no title paragraph; non-scalar title → none', () => {
    assert.equal(one(['a'], { title: '' }).html, box(plain('a'), undefined, ''));
    assert.equal(one(['a'], { title: ['x'] }).html, box(plain('a'), undefined, ''));
  });

  test('field_id → percent-encoded fragment (browsers decode the fragment before matching the id)', () => {
    const { html } = one([
      { field_id: 'a%20b', text: '1' }, { field_id: 'họ-tên', text: '2' }, { field_id: 'q?x#y', text: '3' }, { field_id: 42, text: '4' },
    ]);
    assert.deepEqual(hrefs(html), ['#a%2520b', '#h%E1%BB%8D-t%C3%AAn', '#q%3Fx%23y', '#42']);
  });

  test('invalid field_id (whitespace, control characters, too long, wrong type) → plain text, not dropped', () => {
    const { html, warns } = one([
      { field_id: 'a b', text: '1' }, { field_id: 'a\u0001', text: '2' }, { field_id: 'x'.repeat(201), text: '3' },
      { field_id: ['x'], text: '4' }, { field_id: true, text: '5' },
    ]);
    assert.equal(warns, 0);
    assert.equal(html, box(['1', '2', '3', '4', '5'].map(plain).join('')));
  });

  test('href: Td::safeUrl then relative / fragment only; refused → plain text', () => {
    const bad = ['javascript:alert(1)', 'java\tscript:alert(1)', 'https://evil.example/', '//evil.example/x', '/a\\b', 'data:text/html,x', 'mailto:a@b.c', ['x']];
    const good = ['#qty', '/gio-hang?step=2#addr', 'checkout#pay'];
    const { html } = one([...bad.map((href, i) => ({ href, text: 'b' + i })), ...good.map((href, i) => ({ href, text: 'g' + i }))]);
    assert.deepEqual(hrefs(html), good);
    for (let i = 0; i < bad.length; i++) assert.ok(html.includes(plain('b' + i)), bad[i]);
  });

  test('field_id wins over href; invalid field_id falls back to href', () => {
    const { html } = one([{ field_id: 'f', href: '#h', text: '1' }, { field_id: 'a b', href: '#h', text: '2' }]);
    assert.deepEqual(hrefs(html), ['#f', '#h']);
  });

  test('text: numbers cast, control characters removed, cut to 500 code points', () => {
    const { html } = one([7, 1.5, { text: 'a\u0000b\u0007c' }, 'ệ'.repeat(600)]);
    assert.equal(html, box(plain('7') + plain('1.5') + plain('abc') + plain('ệ'.repeat(500))));
  });

  test('bounds: at most 100 items printed, 400 entries inspected, one warning each', () => {
    const many = one(Array.from({ length: 150 }, (_, i) => 'e' + i));
    assert.equal((many.html.match(/td-form-summary__item/g) || []).length, 100);
    assert.equal(many.warns, 1);
    const junk = one([...Array.from({ length: 450 }, () => null), 'late']);
    assert.equal(junk.html, '', 'entries past the 400 inspected are never looked at');
    assert.equal(junk.warns, 2, 'dropped + capped');
  });
});
