// dcms2 K6 + K9 — PHP side:
//   - td_field `wrap_attrs`: attributes on the wrapper (native div.td-field / element host), positive allowlist, escaped,
//     reserved names dropped, no option = byte-identical;
//   - td_dropdown `error` (host error-text, select aria-invalid / aria-errormessage / aria-describedby, error span) and
//     `select_attrs` (allowlist, reserved names, aria-describedby merge, escaping).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { HAS_PHP, runPhp } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

const call = (fn, ...calls) => runPhp(calls.map((args) => ({ fn, args }))).map((r) => {
  assert.equal(r.error, undefined, r.message);
  return r.out;
});
const field = (...c) => call('td_field', ...c);
const dd = (...c) => call('td_dropdown', ...c);
const OPTS = { a: 'A', b: 'B' };
const tag = (html, re) => (html.match(re) || [''])[0];

describe('php/td.php — td_field wrap_attrs (K6)', opts, () => {
  test('native: data-* / aria-* / allowlisted names land on div.td-field, escaped', () => {
    const [h] = field(['n', '', { id: 'f', label: 'L', wrap_attrs: { 'data-error-slot': 'x"><b>', 'aria-live': 'polite', title: "a'b&c", role: 'group' } }]);
    const root = tag(h, /^<div[^>]*>/);
    assert.equal(root, '<div class="td-field td-field--md" id="f" data-error-slot="x&quot;&gt;&lt;b&gt;" aria-live="polite" title="a&#039;b&amp;c" role="group">');
    assert.ok(!h.includes('<b>'));
  });

  test('dangerous / owned names are dropped (native)', () => {
    const [h] = field(['n', '', { id: 'f', wrap_attrs: { onclick: 'x()', onmouseover: 'x', style: 'color:red', id: 'evil', class: 'evil', 'data-td-ssr': 'x',
      'Data-TD-foo': 'x', href: 'javascript:x', srcdoc: 'x', formaction: 'x', 'bad name': 'x', 'data-ok': '1', 'ONCLICK': 'x' } }]);
    assert.equal(tag(h, /^<div[^>]*>/), '<div class="td-field td-field--md" id="f" data-ok="1">');
  });

  test('element mode: host gets it; component-read names + data-td-* dropped', () => {
    const [h] = field(['n', 'v', { element: true, id: 'f', label: 'L', error: 'E', wrap_attrs: { 'data-hook': 'h', 'aria-live': 'polite', type: 'tel',
      value: 'x', label: 'x', 'error-text': 'x', 'helper-text': 'x', 'field-id': 'x', name: 'x', required: true, disabled: true, 'aria-label': 'x',
      id: 'x', class: 'x', 'data-td-ssr': 'x', autofocus: true, prefix: 'x', onclick: 'x', style: 'x' } }]);
    const host = tag(h, /^<td-input-field[^>]*>/);
    assert.ok(host.endsWith(' data-hook="h" aria-live="polite">'), host);
    assert.equal((host.match(/ id="/g) || []).length, 1);
    assert.ok(!/onclick|style|autofocus|prefix|data-td-ssr="x"/.test(host), host);
    assert.ok(host.includes('type="text"') && host.includes('label="L"') && host.includes('error-text="E"'), host);
  });

  test('no option / invalid types: byte-identical to the call without it', () => {
    for (const element of [false, true]) {
      const base = { element, id: 'f', label: 'L', error: 'E', hint: 'h' };
      const [plain, a, b, c, d] = field(['n', 'v', base], ['n', 'v', { ...base, wrap_attrs: [] }], ['n', 'v', { ...base, wrap_attrs: 'x' }],
        ['n', 'v', { ...base, wrap_attrs: null }], ['n', 'v', { ...base, wrap_attrs: { onclick: 'x', style: 'y' } }]);
      assert.equal(a, plain); assert.equal(b, plain); assert.equal(c, plain); assert.equal(d, plain);
    }
  });

  test('attrs still goes to the control (unchanged)', () => {
    const [h] = field(['n', '', { id: 'f', attrs: { 'data-c': '1' }, wrap_attrs: { 'data-w': '1' } }]);
    assert.match(h, /^<div[^>]* data-w="1">/);
    assert.match(h, /<input[^>]* data-c="1">/);
    assert.ok(!/<input[^>]*data-w/.test(h));
  });
});

describe('php/td.php — td_dropdown error + select_attrs (K9)', opts, () => {
  test('no new option: byte-identical (native + element, with helper)', () => {
    for (const element of [false, true]) {
      const base = { id: 'd', label: 'L', element, helper_text: 'H' };
      const [plain, a, b, c, d] = dd(['n', OPTS, 'a', base], ['n', OPTS, 'a', { ...base, error: '' }], ['n', OPTS, 'a', { ...base, error: null }],
        ['n', OPTS, 'a', { ...base, select_attrs: [] }], ['n', OPTS, 'a', { ...base, select_attrs: 'x', error: false }]);
      for (const x of [a, b, c, d]) assert.equal(x, plain);
      assert.match(plain, /<select[^>]* aria-describedby="d-note">/);
      assert.ok(!plain.includes('error'));
    }
  });

  test('error: host error-text, select ARIA, helper hidden, error span (escaped)', () => {
    for (const element of [false, true]) {
      const [h] = dd(['n', OPTS, '', { id: 'd', label: 'L', element, helper_text: 'H', error: 'Bắt buộc "<i>&' }]);
      const E = 'Bắt buộc &quot;&lt;i&gt;&amp;';
      assert.match(h, new RegExp(`^<td-dropdown[^>]* error-text="${E}"`));
      assert.match(h, /<select[^>]* aria-describedby="d-error" aria-invalid="true" aria-errormessage="d-error">/);
      assert.ok(h.endsWith(`</select><div class="td-field__note" id="d-note" hidden>H</div><span class="td-field-error" id="d-error" data-for="d">${E}</span></td-dropdown>`), h);
      assert.ok(!h.includes('<i>'));
    }
  });

  test('error without helper; invalid error types ignored', () => {
    const [h, arr, bool, zero] = dd(['n', OPTS, '', { id: 'd', error: 'E' }], ['n', OPTS, '', { id: 'd', error: ['x'] }],
      ['n', OPTS, '', { id: 'd', error: true }], ['n', OPTS, '', { id: 'd', error: 0 }]);
    assert.ok(h.endsWith('</select><span class="td-field-error" id="d-error" data-for="d">E</span></td-dropdown>'));
    const [plain] = dd(['n', OPTS, '', { id: 'd' }]);
    assert.equal(arr, plain); assert.equal(bool, plain);
    assert.match(zero, /error-text="0"/); // td__str: "0" is a real message
  });

  test('select_attrs: allowlist, reserved names, escaping; host attrs untouched', () => {
    const [h] = dd(['n', OPTS, 'a', { id: 'd', required: true, element: true, attrs: { 'data-host': '1' },
      select_attrs: { 'data-field': 'x"y', 'aria-required': 'true', autofocus: true, onchange: 'x()', style: 'x', class: 'evil', id: 'evil', name: 'evil',
        required: false, disabled: true, size: '5', multiple: true, 'aria-label': 'evil', 'aria-labelledby': 'evil', 'aria-invalid': 'evil',
        'aria-errormessage': 'evil', 'data-td-x': 'evil', 'DATA-TD-Y': 'evil', formaction: 'x' } }]);
    const sel = tag(h, /<select[^>]*>/);
    assert.equal(sel, '<select class="td-dropdown__native" id="d-select" name="n" required data-field="x&quot;y" aria-required="true" autofocus>');
    assert.match(h, /^<td-dropdown[^>]* data-host="1">/);
    assert.ok(!/<td-dropdown[^>]*data-field/.test(h));
  });

  test('select_attrs aria-describedby merges first, then helper note / error id, deduped', () => {
    const [a, b, c] = dd(
      ['n', OPTS, '', { id: 'd', helper_text: 'H', select_attrs: { 'aria-describedby': 'site-1  site-2' } }],
      ['n', OPTS, '', { id: 'd', helper_text: 'H', error: 'E', select_attrs: { 'ARIA-DESCRIBEDBY': 'site-1 d-error' } }],
      ['n', OPTS, '', { id: 'd', select_attrs: { 'aria-describedby': 'site-1' } }],
    );
    assert.match(a, /<select[^>]* aria-describedby="site-1 site-2 d-note">/);
    assert.match(b, /<select[^>]* aria-describedby="site-1 d-error" aria-invalid/);
    assert.match(c, /<select[^>]* aria-describedby="site-1">/);
  });

  test('select_attrs non-array / error + element: markup keeps data-td-ssr + native class', () => {
    const [h] = dd(['n', OPTS, '', { id: 'd', element: true, error: 'E', select_attrs: { 'data-x': '1' } }]);
    assert.match(h, /^<td-dropdown data-td-ssr="dropdown@1"/);
    assert.match(h, /<select class="td-dropdown__native" id="d-select" name="n" aria-describedby="d-error" aria-invalid="true" aria-errormessage="d-error" data-x="1">/);
  });
});
