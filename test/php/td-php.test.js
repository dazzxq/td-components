// PHP SSR adapter php/td.php (CHANGELOG v0.17.0 E5): snapshots, escaping (XSS payloads), whitelists, import map, icons,
// fixture freshness. Runs the php CLI; skipped WITH A WARNING when php >= 8.0 is missing.
//   node --test test/php/            (TD_UPDATE_SNAPSHOTS=1 rewrites test/php/snapshots.json)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { HAS_PHP, HERE, ROOT, PHP_BIN, runPhp, php1, renderFixture, FIXTURE_FILE } from './php.mjs';

// CI job php80 (v0.18.0 F9) sets TD_REQUIRE_PHP=1: a missing / too old php must FAIL there, not skip.
if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
if (!HAS_PHP) console.warn('\n⚠ td-php tests SKIPPED: php >= 8.0 CLI not found on PATH (set PHP_BIN to point at one).\n');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };

// --- A tiny tokenizer for the adapter's output: it must be ONLY well-formed tags with double-quoted, fully escaped
// attribute values + text without raw < > (so no payload can open a tag or an attribute). ---
const TAG = /^<(\/?)([a-z][a-z0-9-]*)((?:\s+[A-Za-z][A-Za-z0-9:._-]*(?:="[^"<>]*")?)*)\s*(\/?)>/;
const ATTR = /\s+([A-Za-z][A-Za-z0-9:._-]*)(?:="([^"]*)")?/g;
function tokenize(html) {
  const tags = [];
  let rest = html;
  while (rest.length) {
    if (rest[0] === '<') {
      if (rest.startsWith('<!--')) {
        const end = rest.indexOf('-->');
        assert.ok(end > 0, 'unterminated comment');
        rest = rest.slice(end + 3);
        continue;
      }
      const m = TAG.exec(rest);
      assert.ok(m, `malformed tag at: ${rest.slice(0, 80)}`);
      const attrs = [];
      for (const a of m[3].matchAll(ATTR)) attrs.push([a[1].toLowerCase(), a[2] ?? null]);
      tags.push({ close: !!m[1], name: m[2], attrs });
      rest = rest.slice(m[0].length);
    } else {
      const next = rest.indexOf('<');
      const text = next < 0 ? rest : rest.slice(0, next);
      assert.ok(!text.includes('>'), `raw ">" in text: ${text}`);
      rest = next < 0 ? '' : rest.slice(next);
    }
  }
  return tags;
}
const ALLOWED_ATTRS = new Set(['class', 'type', 'id', 'name', 'value', 'disabled', 'aria-busy', 'aria-disabled',
  'aria-label', 'aria-hidden', 'data-tooltip', 'href', 'target', 'rel', 'download', 'tabindex', 'viewbox', 'fill',
  'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'focusable', 'role', 'd', 'cx', 'cy', 'r', 'x',
  'y', 'x1', 'y1', 'x2', 'y2', 'rx', 'ry', 'width', 'height', 'points', 'data-icon', 'for', 'placeholder',
  'required', 'aria-required', 'readonly', 'maxlength', 'minlength', 'pattern', 'min', 'max', 'step', 'autocomplete',
  'inputmode', 'enterkeyhint', 'autocapitalize', 'spellcheck', 'autofocus', 'aria-describedby', 'aria-invalid',
  'aria-errormessage', 'rows', 'data-for', 'hidden', 'label', 'searchable', 'allow-clear', 'selected', 'checked',
  'data-x', 'aria-pressed', 'nonce', 'data-safe', 'variant', 'dismissible', 'heading', 'title', 'data-flash']);
function assertSafe(html) {
  for (const t of tokenize(html)) {
    assert.ok(!['script', 'style', 'iframe', 'img', 'object', 'embed'].includes(t.name), `forbidden tag <${t.name}>`);
    for (const [name, value] of t.attrs) {
      assert.ok(ALLOWED_ATTRS.has(name), `unexpected attribute ${name}="${value}" on <${t.name}>`);
      if (name === 'href') assert.match(value, /^(https?:|mailto:|tel:|\/|#|[^:]*$)/i, `unsafe href ${value}`);
    }
  }
}

// --- Snapshots ---------------------------------------------------------------------------------------------------
const CASES = {
  'button primary + icon': ['td_button', 'Tải', { variant: 'primary', icon: 'download' }],
  'button default (secondary) submit name/value': ['td_button', 'Lưu', { type: 'submit', name: 'action', value: 'save' }],
  'button ghost sm xs→sm icon right': ['td_button', 'Bỏ', { variant: 'ghost', size: 'xs', icon: 'close', icon_position: 'right' }],
  'button loading': ['td_button', 'Đang lưu', { variant: 'primary', loading: true }],
  'button plain sm icon (v0.69.0)': ['td_button', 'Gợi ý lại theo tên', { variant: 'plain', size: 'sm', icon: 'rotate-cw' }],
  'button plain href link (v0.69.0)': ['td_button', 'Xem thêm', { variant: 'plain', href: '/docs', size: 'lg' }],
  'button disabled full + tooltip + attrs': ['td_button', 'Khoá', { disabled: true, full_width: true, tooltip: 'Gợi ý', class: 'td-x app', attrs: { 'aria-pressed': 'false', 'data-x': '1' } }],
  'button icon-only aria_label': ['td_button', '', { icon: 'menu', aria_label: 'Mở menu' }],
  'button href link _blank download': ['td_button', 'Tải file', { href: '/f/a.pdf', target: '_blank', download: 'báo cáo.pdf', variant: 'primary' }],
  'button href disabled': ['td_button', 'Mở', { href: '/x', disabled: true }],
  'button href loading': ['td_button', 'Mở', { href: '/x', loading: true }],
  'link default ghost': ['td_link', 'Xem site', '/', { icon: 'external-link', target: '_blank' }],
  'link plain sm (v0.69.0)': ['td_link', 'Đổi đường dẫn', '/doi', { variant: 'plain', size: 'sm' }],
  'field text + hint + error': ['td_field', 'email', 'x', { label: 'Email', type: 'email', hint: 'Email công ty', error: 'Sai', id: 'em' }],
  'field password autocomplete required': ['td_field', 'password', '', { label: 'Mật khẩu', type: 'password', autocomplete: 'current-password', required: true, id: 'pw' }],
  'field E1 hints': ['td_field', 'q', '', { inputmode: 'search', enterkeyhint: 'search', autocapitalize: 'off', spellcheck: false, autofocus: true, id: 'q' }],
  'field month + datetime-local': ['td_field', 'm', '2026-09', { type: 'month', id: 'mo' }],
  'field textarea rows maxlength size lg': ['td_field', 'bio', 'a\nb', { type: 'textarea', rows: 5, max_length: 200, size: 'lg', id: 'bio' }],
  'field number min/max/step readonly disabled': ['td_field', 'n', '3', { type: 'number', min: 1, max: 9, step: 2, readonly: true, disabled: true, id: 'n' }],
  'dropdown required + label': ['td_dropdown', 'city', { hn: 'Hà Nội', sg: 'Sài Gòn' }, 'sg', { label: 'Thành phố', required: true, id: 'city' }],
  'dropdown placeholder searchable auto + disabled option': ['td_dropdown', 'n', [...Array(9)].map((_, i) => ({ value: i, label: `Mục ${i}`, disabled: i === 2 })), null, { placeholder: '— chọn —', id: 'n' }],
  'toggle checked': ['td_toggle', 'wifi', true, 'Wifi', {}],
  'toggle lg value required disabled': ['td_toggle', 'x', false, '', { size: 'lg', value: '1', required: true, disabled: true, aria_label: 'Bật X', id: 'tx' }],
  'checkbox sm class input_attrs': ['td_checkbox', '', false, '', { size: 'sm', class: 'td-frame-check', input_attrs: { 'aria-label': 'Chọn khung 1', 'data-x': '1' } }],
  'checkbox checked value': ['td_checkbox', 'agree', true, 'Đồng ý', { value: 'yes' }],
  'icon m decorative': ['td_icon', 'check'],
  'icon l labelled': ['td_icon', 'info', 'l', 'Thông tin'],
  'icon alias x → close': ['td_icon', 'x', 's'],
  'icon unknown → empty': ['td_icon', 'no-such-icon'],
  'icon alias external-link → external': ['td_icon', 'external-link'],
  'link bare (F7)': ['td_link', 'Xem site', '/docs?a=1&b=2', { bare: true, class: 'nav-link active', target: '_blank', icon: 'external-link', variant: 'primary', size: 'lg', loading: true }],
  'link bare download + id + attrs': ['td_link', 'Tải', '/f/a.pdf', { bare: true, download: 'báo cáo.pdf', id: 'dl', attrs: { 'data-x': '1' } }],
  'link bare rejected href': ['td_link', 'Xấu', 'javascript:alert(1)', { bare: true }],
  'badge default neutral': ['td_badge', 'Mới'],
  'badge success outline + id/class/attrs': ['td_badge', 'Đã duyệt', { variant: 'success', outline: true, id: 'b1', class: 'app-x', attrs: { title: 'Duyệt' } }],
  'badge danger stamp': ['td_badge', 'Huỷ', { variant: 'danger', stamp: true }],
  'badge info glass (v0.76.0)': ['td_badge', 'Mới', { variant: 'info', glass: true, class: 'app-x' }],
  'badge bad variant → neutral': ['td_badge', 'x', { variant: 'evil"' }],
  'alert default info': ['td_alert', 'Đã gửi yêu cầu.'],
  'alert success heading dismissible': ['td_alert', 'Đã lưu thay đổi.', { variant: 'success', heading: 'Thành công', dismissible: true, id: 'flash', class: 'app-flash' }],
  'alert warning': ['td_alert', 'Sắp hết hạn.', { variant: 'warning', attrs: { 'data-flash': '1' } }],
  'alert danger → role alert': ['td_alert', 'Không lưu được.', { variant: 'danger' }],
  'stylesheet tag + nonce': ['td_stylesheet_tag', 'abc123'],
};

describe('php/td.php', opts, () => {
  test('snapshots', () => {
    const names = Object.keys(CASES);
    const res = runPhp(names.map((n) => ({ fn: CASES[n][0], args: CASES[n].slice(1) })));
    const got = Object.fromEntries(names.map((n, i) => [n, res[i].error ? `THROWS ${res[i].error}` : res[i].out]));
    const file = join(HERE, 'snapshots.json');
    if (process.env.TD_UPDATE_SNAPSHOTS || !existsSync(file)) writeFileSync(file, `${JSON.stringify(got, null, 2)}\n`);
    const want = JSON.parse(readFileSync(file, 'utf8'));
    assert.deepEqual(got, want);
    for (const n of names) if (typeof got[n] === 'string') assertSafe(got[n]);
  });

  test('button: variants, sizes, native submit, 135 defaults', () => {
    assert.match(php1('td_button', 'A'), /^<button class="td-btn td-btn--secondary td-btn--md" type="button">/);
    assert.match(php1('td_button', 'A', { variant: 'ghost' }), /class="td-btn td-btn--ghost td-btn--md"/);
    assert.match(php1('td_button', 'A', { variant: 'evil"x', size: 'huge', type: 'image' }), /class="td-btn td-btn--secondary td-btn--md" type="button"/);
    const sub = php1('td_button', 'A', { type: 'submit', name: 'act', value: 'go' });
    assert.match(sub, /type="submit" name="act" value="go"/);
    const busy = php1('td_button', 'A', { loading: true });
    assert.match(busy, /disabled aria-busy="true" aria-disabled="true"/);
    assert.match(busy, /td-btn__spinner td-spinner td-spinner--sm" aria-hidden="true"><svg/, 'spinner visible');
  });

  test('v0.69.0 plain: td_button / td_link accept it; unknown variants still fall back (secondary / ghost)', () => {
    assert.match(php1('td_button', 'A', { variant: 'plain' }), /^<button class="td-btn td-btn--plain td-btn--md" type="button">/);
    assert.match(php1('td_button', 'A', { variant: 'plain', size: 'xs' }), /^<button class="td-btn td-btn--plain td-btn--sm" type="button">/);
    assert.match(php1('td_button', 'A', { variant: 'plain', href: '/a' }), /^<a class="td-btn td-btn--plain td-btn--md" href="\/a">/);
    assert.match(php1('td_link', 'A', '/a', { variant: 'plain', size: 'sm' }), /^<a class="td-btn td-btn--plain td-btn--sm" href="\/a">/);
    // the closed set is exact and case-sensitive: anything else keeps the old defaults (td_button secondary, td_link ghost)
    for (const v of ['PLAIN', 'Plain', 'plain ', 'plains', 'plain" onclick="x', '', null]) {
      assert.match(php1('td_button', 'A', { variant: v }), /^<button class="td-btn td-btn--secondary td-btn--md" type="button">/, String(v));
      assert.match(php1('td_link', 'A', '/a', { variant: v }), /^<a class="td-btn td-btn--ghost td-btn--md" href="\/a">/, String(v));
    }
    assert.match(php1('td_link', 'A', '/a'), /^<a class="td-btn td-btn--ghost td-btn--md"/);
    assert.match(php1('td_button', 'A'), /^<button class="td-btn td-btn--secondary td-btn--md"/);
    // a plain button is plain markup: no inline style, no custom-colour class (PHP has no colour option at all)
    const out = php1('td_button', 'A', { variant: 'plain', size: 'sm', icon: 'rotate-cw', attrs: { 'data-x': '1' } });
    assert.ok(!/ style=|td-btn--custom/.test(out), out);
    // element mode (v0.25.0): the host carries variant="plain" and the control the same class (the JS VARIANTS list must know it)
    const el = php1('td_button', 'A', { variant: 'plain', element: true });
    assert.match(el, /^<td-button data-td-ssr="button@1" variant="plain" size="md" /);
    assert.match(el, /<button class="td-btn td-btn--plain td-btn--md" type="button">/);
  });

  test('button href → <a> (E3 link contract)', () => {
    const a = php1('td_button', 'Mở', { href: 'https://x.vn/a?b=1&c=2', target: '_blank' });
    assert.match(a, /^<a class="td-btn td-btn--secondary td-btn--md" href="https:\/\/x.vn\/a\?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">/);
    assert.ok(!/ type=/.test(a), 'no type on a link');
    assert.match(a, /<\/a>$/);
    const dis = php1('td_button', 'Mở', { href: '/x', disabled: true });
    assert.ok(!dis.includes('href='));
    assert.match(dis, /aria-disabled="true" tabindex="-1"/);
    const load = php1('td_button', 'Mở', { href: '/x', loading: true });
    assert.ok(!load.includes('href='));
    assert.match(load, /aria-disabled="true" aria-busy="true" tabindex="0"/);
    assert.match(php1('td_button', 'x', { href: '/f', download: true }), / download>/);
    assert.match(php1('td_button', 'x', { href: '/f', download: '../../etc/pa:ss*wd?.txt' }), / download="etcpasswd\.txt"/);
    assert.ok(!php1('td_button', 'x', { href: '/f', target: 'javascript:x' }).includes('target='));
    assert.equal(php1('td_link', 'x', '/a', { target: '_self' }).slice(0, 60), '<a class="td-btn td-btn--ghost td-btn--md" href="/a" target=');
  });

  test('URL allowlist (href)', () => {
    const calls = [];
    const bad = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)',
      'java\nscript:x', '\x01javascript:x', 'data:text/html,<script>alert(1)</script>', 'vbscript:x', 'blob:https://a/b',
      'file:///etc/passwd', 'a:b/c', 'http://a.vn' /* no HTTPS→HTTP downgrade by default */];
    const good = ['https://a.vn/x', '/p?q=1#h', 'p/q', '../x', '#top', '?a=1', 'mailto:a@b.vn', 'tel:+8412',
      '//cdn.vn/a.js', '/a:b'];
    for (const u of [...bad, ...good]) calls.push({ fn: 'td_button', args: ['x', { href: u }] });
    const res = runPhp(calls);
    bad.forEach((u, i) => assert.ok(!res[i].out.includes('href='), `blocked: ${JSON.stringify(u)}`));
    good.forEach((u, i) => assert.ok(res[bad.length + i].out.includes('href="'), `allowed: ${u}`));
  });

  test('http: links only after Td::allowHttpLinks(); a rejected href renders a disabled link (review v0.17.0)', () => {
    const [def, , allowed] = runPhp([
      { fn: 'td_button', args: ['x', { href: 'http://legacy.vn/a' }] },
      { fn: 'Td::allowHttpLinks', args: [true] },
      { fn: 'td_button', args: ['x', { href: 'http://legacy.vn/a' }] },
    ]).map((r) => r.out);
    assert.ok(!def.includes('href='), def);
    assert.match(def, /role="link" aria-disabled="true" tabindex="-1"/);
    assert.match(allowed, /href="http:\/\/legacy\.vn\/a"/);
    const bad = php1('td_button', 'x', { href: 'javascript:alert(1)' });
    assert.ok(!bad.includes('href='));
    assert.match(bad, /role="link" aria-disabled="true" tabindex="-1"/);
  });

  test('Td::configure accepts an absolute http: asset base without allowHttpLinks (review v0.17.0 ISSUE-6)', () => {
    const [res] = runPhp([{ fn: 'td_stylesheet_tag', args: [] }], { baseUrl: 'http://cdn.local/td/0.17.0' });
    assert.ok(!res.error, `${res.error}: ${res.message}`);
    assert.match(res.out, /href="http:\/\/cdn\.local\/td\/0\.17\.0\/dist\/td\.css"/); // v0.65.0: default assets 'dist'
  });

  test('attrs: positive allowlist — form-owner / submitter overrides are dropped (security review v0.17.0)', () => {
    const out = php1('td_button', 'Đăng nhập', { type: 'submit', attrs: {
      formmethod: 'get', formnovalidate: true, form: 'victim', formenctype: 'text/plain', formtarget: '_blank',
      dirname: 'x', popovertarget: 'p', commandfor: 'c', 'aria-label': 'ok', 'data-x': '1', tabindex: '-1', title: 't',
    } });
    const names = tokenize(out)[0].attrs.map(([n]) => n);
    for (const bad of ['formmethod', 'formnovalidate', 'form', 'formenctype', 'formtarget', 'dirname', 'popovertarget', 'commandfor']) {
      assert.ok(!names.includes(bad), `${bad} must be dropped: ${out}`);
    }
    for (const ok of ['aria-label', 'data-x', 'tabindex', 'title']) assert.ok(names.includes(ok), `${ok} kept: ${out}`);
    const field = php1('td_field', 'q', '', { attrs: { pattern: '\\d*', inputmode: 'numeric', minlength: '8', min: '1', max: '9', autofocus: 'autofocus', formaction: '/x' } });
    assert.ok(!field.includes('formaction'));
    for (const ok of ['pattern=', 'inputmode=', 'minlength=', 'min=', 'max=', 'autofocus']) assert.ok(field.includes(ok), `${ok} kept (135 uses it): ${field}`);
  });

  test('XSS payloads are escaped everywhere', () => {
    const P = '"><script>alert(1)</script><img src=x onerror=alert(2)>\'';
    const calls = [
      ['td_button', P, { name: P, value: P, id: P, tooltip: P, aria_label: P, class: P, icon: P }],
      ['td_button', P, { href: P, target: P, download: P }],
      ['td_button', 'x', { attrs: { onclick: 'alert(1)', ONMOUSEOVER: 'x', style: 'color:red', href: 'javascript:x', src: 'x', formaction: 'javascript:x', srcdoc: P, 'x" onfocus="a': '1', '"><b': '1', 'data-safe': P, class: 'evil', type: 'submit' } }],
      ['td_link', P, `javascript:${P}`, { class: P, attrs: { onclick: 'x' } }],
      ['td_field', P, P, { label: P, hint: P, error: P, placeholder: P, id: P, pattern: P, min: P, max: P, autocomplete: P, inputmode: P, class: P, attrs: { onfocus: 'x', 'data-safe': P, inputmode: P } }],
      ['td_field', P, P, { type: 'textarea', label: P, rows: P }],
      ['td_field', 'n', 'v', { type: P }],
      ['td_dropdown', P, { [P]: P, a: 'b' }, P, { label: P, placeholder: P, id: P, class: P, aria_label: P, attrs: { onchange: 'x', 'data-safe': P } }],
      ['td_toggle', P, true, P, { value: P, id: P, aria_label: P, class: P, attrs: { onclick: 'x' }, input_attrs: { onchange: 'x', 'data-safe': P } }],
      ['td_checkbox', P, true, P, { value: P, id: P, class: P, size: P, attrs: { style: 'x' }, input_attrs: { onclick: 'x' } }],
      ['td_icon', P, P, P],
      ['td_icon', 'info', 'm', P],
      ['td_stylesheet_tag', P],
      ['td_link', P, P, { bare: true, class: P, id: P, target: P, download: P, attrs: { onclick: 'x', 'data-safe': P } }],
      ['td_badge', P, { variant: P, class: P, id: P, attrs: { onmouseover: 'x', style: 'x', 'data-safe': P } }],
      ['td_alert', P, { variant: P, heading: P, class: P, id: P, dismissible: P, attrs: { onclick: 'x', role: P, 'data-safe': P } }],
    ];
    const res = runPhp(calls.map(([fn, ...args]) => ({ fn, args })));
    res.forEach((r, i) => {
      assert.ok(!r.error, `${calls[i][0]} threw ${r.error}: ${r.message}`);
      assertSafe(r.out);
      assert.ok(!/<script|<img/i.test(r.out), `payload leaked in ${calls[i][0]}: ${r.out}`);
    });
    // the escaped payload is present as text (not dropped silently) in labels
    assert.ok(res[0].out.includes('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(res[0].out.includes('&#039;'));
    // attrs: blocked names never printed, allowed data-* kept (escaped), helper-owned names not duplicated
    const attrOut = res[2].out;
    const printed = tokenize(attrOut)[0].attrs.map(([n]) => n);
    assert.deepEqual(printed, ['class', 'type', 'data-safe'], attrOut);
    assert.match(attrOut, /type="button"/);
    assert.match(attrOut, / data-safe="&quot;&gt;&lt;script&gt;/);
    // unknown class tokens dropped (class stays within the allowlist)
    assert.match(res[9].out, /^<label class="td-checkbox td-checkbox--md">/);
  });

  test('E1 native attributes: whitelisted values, attrs passthrough goes through the whitelist', () => {
    const res = runPhp([
      { fn: 'td_field', args: ['a', '', { autocomplete: 'Current-Password', inputmode: 'numeric', enterkeyhint: 'send', autocapitalize: 'words', spellcheck: 'true', id: 'a' }] },
      { fn: 'td_field', args: ['b', '', { autocomplete: 'x";y', inputmode: 'keyboard', enterkeyhint: 'jump', autocapitalize: 'yes', spellcheck: 'maybe', id: 'b' }] },
      { fn: 'td_field', args: ['c', '', { attrs: { autofocus: 'autofocus', inputmode: 'numeric', autocomplete: 'bad<', pattern: '\\d*' }, id: 'c' }] },
      { fn: 'td_field', args: ['d', '', { inputmode: 'text', attrs: { inputmode: 'numeric' }, id: 'd' }] },
    ]).map((r) => r.out);
    assert.match(res[0], /autocomplete="current-password" inputmode="numeric" enterkeyhint="send" autocapitalize="words" spellcheck="true"/);
    for (const k of ['autocomplete', 'inputmode', 'enterkeyhint', 'autocapitalize', 'spellcheck']) assert.ok(!res[1].includes(`${k}=`), k);
    assert.match(res[2], / inputmode="numeric" autofocus/);
    assert.ok(!res[2].includes('autocomplete='));
    assert.match(res[2], /pattern="\\d\*"/);
    assert.match(res[3], /inputmode="text"/);
    assert.ok(!res[3].includes('inputmode="numeric"'), 'option wins over attrs');
  });

  test('td_dropdown: host + native select (E2 contract)', () => {
    const html = php1('td_dropdown', 'city', { hn: 'Hà Nội', sg: 'Sài Gòn', 7: 'Bảy' }, 7, { label: 'TP', id: 'c' });
    assert.match(html, /^<td-dropdown id="c" name="city" label="TP" searchable="false" allow-clear="false"><label class="td-field__label" for="c-select">TP<\/label><select id="c-select" name="city">/);
    assert.match(html, /<option value="7" selected>Bảy<\/option>/);
    assert.match(html, /<\/select><\/td-dropdown>$/);
    assert.equal((html.match(/ selected/g) || []).length, 1);
    assert.ok(!/<td-dropdown[^>]* (value|required)=/.test(html), 'value/required live on the select only');
    assert.equal((html.match(/ name="city"/g) || []).length, 2, 'v0.92.0: name on the host AND on the select');
    const ph = php1('td_dropdown', 'x', { a: 'A' }, '', { placeholder: 'Chọn', required: true });
    assert.match(ph, /<select id="dd-x-1-select" name="x" required><option value="">Chọn<\/option><option value="a">A<\/option>/);
    assert.ok(!ph.includes(' allow-clear='), 'placeholder = clearable');
    assert.ok(!ph.includes(' selected'));
    const many = php1('td_dropdown', 'x', Object.fromEntries([...Array(9)].map((_, i) => [`k${i}`, `v${i}`])), 'k1');
    assert.ok(!many.includes('searchable='), '> 8 options → searchable (default on)');
    assert.ok(php1('td_dropdown', 'x', { a: 'A' }, 'a', { searchable: true }).indexOf('searchable=') < 0);
  });

  test('td_dropdown create_label → create-label on the host, escaped (v0.22.0)', () => {
    const html = php1('td_dropdown', 'film', { k: 'Kodak' }, '', { id: 'f', create_label: 'Thêm film mới' });
    assert.match(html, /^<td-dropdown id="f" name="film" searchable="false" allow-clear="false" create-label="Thêm film mới"><select id="f-select" name="film">/);
    const P = '"><img src=x onerror=alert(1)>\'';
    const evil = php1('td_dropdown', 'film', { k: 'Kodak' }, '', { id: 'f', create_label: P });
    assert.ok(evil.includes(' create-label="&quot;&gt;&lt;img src=x onerror=alert(1)&gt;&#039;"'), evil);
    assert.ok(!evil.includes('<img'));
    for (const off of [undefined, '', null, ['x']]) {
      const o = off === undefined ? { id: 'f' } : { id: 'f', create_label: off };
      assert.ok(!php1('td_dropdown', 'film', { k: 'Kodak' }, '', o).includes('create-label'), JSON.stringify(off));
    }
    // a caller `attrs` entry can't smuggle it past the allowlist either (it is an own attribute only)
    assert.ok(!php1('td_dropdown', 'film', { k: 'K' }, '', { attrs: { 'create-label': 'x' } }).includes('create-label'));
  });

  test('td_link bare => true: plain <a>, no td-btn classes / button children, same URL rules (F7)', () => {
    const a = php1('td_link', 'Tài liệu', 'https://x.vn/a?b=1&c=2', { bare: true, class: 'nav-link', target: '_blank', icon: 'download', loading: true, full_width: true });
    assert.equal(a, '<a class="nav-link" href="https://x.vn/a?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">Tài liệu</a>');
    const plain = php1('td_link', 'x', '/a', { bare: true });
    assert.equal(plain, '<a href="/a">x</a>', 'no class at all without a site class');
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'http://legacy.vn']) {
      const out = php1('td_link', 'x', bad, { bare: true });
      assert.ok(!out.includes('href='), bad);
      assert.match(out, /role="link" aria-disabled="true" tabindex="-1"/);
    }
    const dis = php1('td_link', 'x', '/a', { bare: true, disabled: true });
    assert.ok(!dis.includes('href='));
    assert.match(php1('td_link', 'x', '/f', { bare: true, download: '../a:b.pdf' }), /^<a href="\/f" download="ab\.pdf">x<\/a>$/);
    // td_button ignores `bare` (td_link only); bare false keeps the button link
    assert.match(php1('td_button', 'x', { href: '/a', bare: true }), /^<a class="td-btn td-btn--secondary td-btn--md" href="\/a"><span class="td-btn__label">/);
    assert.match(php1('td_link', 'x', '/a', { bare: false }), /^<a class="td-btn td-btn--ghost td-btn--md" href="\/a">/);
  });

  test('td_dropdown searchable normalisation (F8)', () => {
    const few = { a: 'A', b: 'B' };
    const many = Object.fromEntries([...Array(9)].map((_, i) => [`k${i}`, `v${i}`]));
    const on = (html) => !html.includes('searchable=');
    const call = (opts, list = few) => ({ fn: 'td_dropdown', args: ['x', list, '', opts] });
    // absent / null → auto (> 8 options)
    const auto = runPhp([call({}), call({}, many), call({ searchable: null }), call({ searchable: null }, many)]).map((r) => r.out);
    assert.deepEqual(auto.map(on), [false, true, false, true]);
    // off: false, 0 and the "false" strings (trimmed, any case) — even with > 8 options
    const offVals = [false, 0, 'false', 'FALSE', ' False ', '0', ' 0 ', 'off', 'OFF', 'no', 'No', '', '  '];
    runPhp(offVals.map((v) => call({ searchable: v }, many))).forEach((r, i) => {
      assert.ok(!r.error, r.message);
      assert.match(r.out, / searchable="false"/, `off: ${JSON.stringify(offVals[i])}`);
    });
    // everything else keeps PHP truthiness (unchanged behaviour): on even with few options
    const onVals = [true, 1, 2, '1', 'true', 'TRUE', 'yes', 'on', 'auto', 'y', [1]];
    runPhp(onVals.map((v) => call({ searchable: v }))).forEach((r, i) => assert.ok(on(r.out), `on: ${JSON.stringify(onVals[i])}`));
    // a PHP-falsy value outside the list ([]) stays off — truthiness kept
    assert.ok(!on(php1('td_dropdown', 'x', many, '', { searchable: [] })));
  });

  test('icon aliases come from icons.json `aliases` (F6), the ALIASES constant is only the fallback', () => {
    const json = JSON.parse(readFileSync(join(ROOT, 'src/icons/icons.json'), 'utf8'));
    assert.deepEqual(json.aliases, {
      x: 'close', 'chevron-left': 'prev', 'chevron-right': 'next', 'chevron-up': 'up', 'chevron-down': 'down',
      ellipsis: 'more', 'external-link': 'external', expand: 'fullscreen', pen: 'pencil',
      // v0.56.0
      'archive-restore': 'restore', 'folder-tree': 'category', tag: 'brand', trademark: 'brand', package: 'product',
      banknote: 'price', // v0.59.0
      command: 'key-command', option: 'key-option', 'arrow-big-up': 'key-shift', // v0.101.0 (dcms2)
    });
    const names = Object.keys(json.aliases);
    const res = runPhp([...names.map((n) => ({ fn: 'td_icon', args: [n] })), { fn: 'Td::iconAliases', args: [] }]);
    names.forEach((n, i) => assert.match(res[i].out, new RegExp(`^<svg class="td-icon td-icon--m" data-icon="${json.aliases[n]}"`), n));
    assert.deepEqual(res[names.length].out, json.aliases);
    // a kit dir whose icons.json has its OWN aliases: those are used (the constant is not merged in)
    const dir = mkdtempSync(join(tmpdir(), 'td-php-icons-'));
    try {
      mkdirSync(join(dir, 'src', 'icons'), { recursive: true });
      mkdirSync(join(dir, 'dist'));
      writeFileSync(join(dir, 'dist', 'td.css'), ''); // v0.65.0: the default assets 'dist' needs dist/ in kitDir
      writeFileSync(join(dir, 'package.json'), '{"name":"@dazzxq/td-components","exports":{}}');
      writeFileSync(join(dir, 'src', 'icons', 'icons.json'), JSON.stringify({ icons: json.icons, aliases: { 'old-tick': 'check', 'Bad Name': 'check', 'x-evil': 1 } }));
      const own = runPhp([
        { fn: 'td_icon', args: ['old-tick'] }, { fn: 'td_icon', args: ['x'] }, { fn: 'Td::iconAliases', args: [] },
      ], { baseUrl: '/v', kitDir: dir });
      assert.match(own[0].out, /data-icon="check"/);
      assert.equal(own[1].out, '', 'icons.json aliases replace the constant');
      assert.deepEqual(own[2].out, { 'old-tick': 'check' }, 'invalid entries dropped');
      // an OLD icons.json without `aliases` → the ALIASES constant
      writeFileSync(join(dir, 'src', 'icons', 'icons.json'), JSON.stringify({ icons: json.icons }));
      const old = runPhp([{ fn: 'td_icon', args: ['x'] }, { fn: 'td_icon', args: ['pen'] }], { baseUrl: '/v', kitDir: dir });
      assert.match(old[0].out, /data-icon="close"/);
      assert.match(old[1].out, /data-icon="pencil"/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('td_badge: CSS-only span, variants / outline / stamp, text escaped (F5)', () => {
    const variants = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'];
    const res = runPhp([
      { fn: 'td_badge', args: ['Mới'] },
      ...variants.map((v) => ({ fn: 'td_badge', args: ['x', { variant: v }] })),
      { fn: 'td_badge', args: ['<b>1</b> & 2', { variant: 'info', outline: true, stamp: true }] },
      // v0.76.0 `glass`: one fixed class (bool); falsy / absent prints nothing; glass + outline keeps both (CSS: outline wins)
      { fn: 'td_badge', args: ['g', { variant: 'success', glass: true }] },
      { fn: 'td_badge', args: ['g', { variant: 'success', glass: false }] },
      { fn: 'td_badge', args: ['g', { variant: 'success', glass: 'evil" onclick="x', outline: true }] },
    ]).map((r) => r.out);
    assert.equal(res[0], '<span class="td-badge td-badge--neutral">Mới</span>');
    variants.forEach((v, i) => assert.equal(res[i + 1], `<span class="td-badge td-badge--${v}">x</span>`));
    assert.equal(res[7], '<span class="td-badge td-badge--info td-badge--outline td-badge--stamp">&lt;b&gt;1&lt;/b&gt; &amp; 2</span>');
    assert.equal(res[8], '<span class="td-badge td-badge--success td-badge--glass">g</span>');
    assert.equal(res[9], '<span class="td-badge td-badge--success">g</span>');
    assert.equal(res[10], '<span class="td-badge td-badge--success td-badge--outline td-badge--glass">g</span>');
  });

  test('td_alert: ONE SSR contract — host + full styled markup, role by variant, no close button (F5)', () => {
    const variants = { info: ['status', 'info'], success: ['status', 'success'], warning: ['status', 'warning'], danger: ['alert', 'error'] };
    const res = runPhp(Object.keys(variants).map((v) => ({ fn: 'td_alert', args: ['Nội dung', { variant: v, heading: 'Tiêu đề', dismissible: true }] })));
    Object.entries(variants).forEach(([v, [role, icon]], i) => {
      const html = res[i].out;
      assert.match(html, new RegExp(`^<td-alert variant="${v}" dismissible heading="Tiêu đề"><div class="td-alert td-alert--${v}" role="${role}">`
        + `<span class="td-alert__icon" aria-hidden="true"><svg class="td-icon td-icon--m" data-icon="${icon}" `));
      assert.match(html, /<\/svg><\/span><div class="td-alert__body"><p class="td-alert__heading">Tiêu đề<\/p><div class="td-alert__message">Nội dung<\/div><\/div><\/div><\/td-alert>$/);
      assert.ok(!html.includes('<button'), 'no close button without JS');
    });
    const plain = php1('td_alert', 'a < b & "c"', { variant: 'nope', heading: '   ' });
    assert.match(plain, /^<td-alert variant="info"><div class="td-alert td-alert--info" role="status">/);
    assert.ok(!plain.includes('td-alert__heading'), 'blank heading → none');
    assert.match(plain, /<div class="td-alert__message">a &lt; b &amp; &quot;c&quot;<\/div>/);
    const xss = php1('td_alert', '<script>alert(1)</script>', { heading: '"><img src=x onerror=alert(1)>', attrs: { onclick: 'x', 'data-flash': '1' } });
    assert.ok(!/<script|<img/.test(xss), xss);
    assert.match(xss, /^<td-alert variant="info" heading="&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;" data-flash="1">/);
  });

  test('toggle / checkbox contract', () => {
    const t = php1('td_toggle', 'w', true, 'Wifi');
    assert.match(t, /^<label class="td-switch td-switch--md"><input type="checkbox" role="switch" class="td-switch__input" name="w" checked>/);
    assert.ok(!t.includes('value='), 'default submits native "on" like <td-toggle>');
    assert.match(t, /td-switch__icon td-switch__icon--off"><svg class="td-icon td-icon--m" data-icon="close"/);
    const c = php1('td_checkbox', 'a', false, 'OK', { size: 'lg', value: '1', required: true });
    assert.match(c, /^<label class="td-checkbox td-checkbox--lg"><input type="checkbox" class="td-checkbox__input" name="a" value="1" required>/);
    assert.match(c, /<svg class="td-icon td-icon--m td-checkbox__svg" data-icon="check"/);
  });

  test('ids: explicit or unique per request', () => {
    const res = runPhp([
      { fn: 'td_field', args: ['name', ''] },
      { fn: 'td_field', args: ['name', ''] },
      { fn: 'td_dropdown', args: ['na me', {}, ''] },
    ]).map((r) => r.out);
    assert.match(res[0], /id="f-name-1"/);
    assert.match(res[1], /id="f-name-2"/);
    assert.match(res[2], /id="dd-name-3"/);
  });

  test('icons: full geometry from icons.json, registerIcons validation', () => {
    const icons = JSON.parse(readFileSync(join(ROOT, 'src/icons/icons.json'), 'utf8')).icons;
    const names = Object.keys(icons);
    assert.equal(names.length, 241); // v0.94.0: 75 + 113; v0.101.0: + 4 key icons; v0.103.0: + 30 (app icon standardization); v0.104.0: + 4 outline + 15 filled
    const res = runPhp(names.map((n) => ({ fn: 'td_icon', args: [n] })));
    names.forEach((n, i) => {
      const svg = res[i].out;
      assert.match(svg, new RegExp(`^<svg class="td-icon td-icon--m" data-icon="${n}" viewBox="${icons[n].viewBox}"`));
      assert.equal((svg.match(/<(path|circle|rect|line|polyline|polygon|ellipse) /g) || []).length, icons[n].nodes.length, n);
      // v0.94.0 (ADR 0039): owner-drawn icons are painted with fill, Lucide icons with the 2px stroke
      if (icons[n].paint === 'fill') assert.match(svg, / fill="currentColor" aria-hidden="true"/, n);
      else assert.match(svg, / fill="none" stroke="currentColor" stroke-width="2"/, n);
    });
    assert.equal(res[names.indexOf('align-none')].out, '<svg class="td-icon td-icon--m" data-icon="align-none" viewBox="0 0 24 24" '
      + 'fill="currentColor" aria-hidden="true" focusable="false"><path d="M19 5.5H5V4h14v1.5ZM19 20H5v-1.5h14V20ZM5 9h14v6H5V9Z"/></svg>');
    const def = { viewBox: '0 0 24 24', paint: 'fill', nodes: [['circle', { cx: 12, cy: 12, r: 4 }]] };
    const out = runPhp([
      { fn: 'Td::registerIcons', args: [{ 'site-dot': def }] },
      { fn: 'td_icon', args: ['site-dot', 'l'] },
      { fn: 'Td::registerIcons', args: [{ check: def }] },
      { fn: 'Td::registerIcons', args: [{ 'site-dot': def }] },
      { fn: 'Td::registerIcons', args: [{ 'Bad Name': def }] },
      { fn: 'Td::registerIcons', args: [{ 'site-x': { nodes: [['script', {}]] } }] },
      { fn: 'Td::registerIcons', args: [{ 'site-y': { nodes: [['path', { d: 'M0 0" onload="x' }]] } }] },
      { fn: 'Td::registerIcons', args: [{ 'site-z': { nodes: [['path', { style: 'x' }]] } }] },
      { fn: 'Td::registerIcons', args: [{ 'site-v': { viewBox: '0 0 24 24"', nodes: [['path', { d: 'M0 0' }]] } }] },
      { fn: 'Td::siteIcons', args: [] },
      { fn: 'Td::hasIcon', args: ['site-dot'] },
    ]);
    assert.equal(out[1].out, '<svg class="td-icon td-icon--l" data-icon="site-dot" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/></svg>');
    for (const i of [2, 3, 4, 5, 6, 7, 8]) assert.equal(out[i].error, 'InvalidArgumentException', `case ${i}`);
    assert.deepEqual(Object.keys(out[9].out), ['site-dot']);
    assert.equal(out[10].out, true);
  });

  test('import map: kit entries from package.json exports, extra merged after, collisions throw', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    const res = runPhp([
      { fn: 'td_import_map', args: [{ app: '/assets/app.js', dompurify: '/v/purify.es.js' }] },
      { fn: 'td_import_map', args: [{ '@dazzxq/td-components/button': '/evil.js' }] },
      { fn: 'td_import_map', args: [{ '@dazzxq/td-components': '/evil.js' }] },
      { fn: 'td_import_map', args: [{ '': '/x.js' }] },
      { fn: 'td_import_map', args: [[1, 2]] },
      { fn: 'Td::importMap', args: [] },
    ], { baseUrl: '/vendor/td/0.17.0/' });
    const map = res[0].out;
    // v0.116.0: ./embed (dist/embed/td-embed.js, a standalone userscript bundle) is never an import-map entry
    const kit = Object.entries(pkg.exports).filter(([, t]) => typeof t === 'string' && t.endsWith('.js') && !t.startsWith('./dist/'));
    assert.ok(Object.entries(pkg.exports).some(([s, t]) => s === './embed' && t === './dist/embed/td-embed.js'));
    assert.ok(!Object.keys(map).includes(`${pkg.name}/embed`), 'no embed entry in the import map');
    const keys = Object.keys(map);
    assert.deepEqual(keys.slice(0, kit.length), kit.map(([s]) => (s === '.' ? pkg.name : `${pkg.name}/${s.slice(2)}`)), 'kit first, exports order');
    assert.deepEqual(keys.slice(kit.length), ['app', 'dompurify'], 'extra after');
    // v0.65.0: the default assets is 'dist' — the kit entries point at the minified mirror {base}/dist
    for (const [s, t] of kit) assert.equal(map[s === '.' ? pkg.name : `${pkg.name}/${s.slice(2)}`], `/vendor/td/0.17.0/dist/${t.slice(2)}`);
    assert.ok(!keys.some((k) => /td\.css|icons\.json|package\.json/.test(map[k])), 'only .js entries');
    for (const i of [1, 2, 3, 4]) assert.equal(res[i].error, 'InvalidArgumentException', `case ${i}`);
    assert.deepEqual(res[5].out, Object.fromEntries(Object.entries(map).slice(0, kit.length)));
    // v0.148.0 (ADR 0054): the icon runtime without the full registry is an import-map entry too
    assert.equal(map['@dazzxq/td-components/icons/runtime'], '/vendor/td/0.17.0/dist/src/icons/runtime.js');
  });

  test('v0.148.0 parity: core-names.js = icons.json keys; its aliases = Td::iconAliases()', async () => {
    const json = JSON.parse(readFileSync(join(ROOT, 'src', 'icons', 'icons.json'), 'utf8'));
    const { CORE_NAMES, aliases } = await import('../../src/icons/core-names.js');
    assert.deepEqual([...CORE_NAMES], Object.keys(json.icons));
    const [res] = runPhp([{ fn: 'Td::iconAliases', args: [] }]);
    assert.deepEqual(aliases, res.out);
  });

  test('import map tag: HEX-escaped JSON, nonce escaped, parses back to the same map', () => {
    const extra = { app: '/a.js?x=</script><script>alert(1)</script>&y=\'"' };
    const [tag, plain, noNonce, css] = runPhp([
      { fn: 'td_import_map_tag', args: [extra, 'n"><script>'] },
      { fn: 'td_import_map', args: [extra] },
      { fn: 'td_import_map_tag', args: [] },
      { fn: 'td_stylesheet_tag', args: ['"><x'] },
    ]).map((r) => r.out);
    const m = /^<script type="importmap" nonce="n&quot;&gt;&lt;script&gt;">(.*)<\/script>$/s.exec(tag);
    assert.ok(m, tag.slice(0, 120));
    assert.ok(!/<|>|&|'/.test(m[1]), 'HEX flags: no < > & \' inside the script');
    assert.ok(m[1].includes('/vendor/td/0.17.0/dist/index.js'), 'slashes unescaped');
    assert.deepEqual(JSON.parse(m[1]), { imports: plain });
    assert.match(noNonce, /^<script type="importmap">\{"imports":\{/);
    assert.equal(css, '<link rel="stylesheet" href="/vendor/td/0.17.0/dist/td.css" nonce="&quot;&gt;&lt;x">');
  });

  test('configure: required for import map / stylesheet, validates baseUrl', () => {
    const r = runPhp([{ fn: 'td_import_map', args: [] }, { fn: 'td_stylesheet_tag', args: [] }], {});
    assert.equal(r[0].error, 'LogicException');
    assert.equal(r[1].error, 'LogicException');
    const bad = runPhp([
      { fn: 'Td::configure', args: ['javascript:alert(1)', ROOT] },
      { fn: 'Td::configure', args: ['/ok', join(ROOT, 'no-such-dir')] },
      { fn: 'Td::configure', args: ['https://cdn.example/td/0.17.0', ROOT] },
      { fn: 'td_stylesheet_tag', args: [] },
    ], {});
    assert.equal(bad[0].error, 'InvalidArgumentException');
    assert.equal(bad[1].error, 'InvalidArgumentException');
    assert.equal(bad[3].out, '<link rel="stylesheet" href="https://cdn.example/td/0.17.0/dist/td.css">');
  });

  test('global namespace: only td_* functions + TdComponents\\Td (+ TdComponents\\TdTrustedHtml)', () => {
    const r = spawnPhpCode(`$before = get_defined_functions()['user']; $cls = get_declared_classes();
      require ${JSON.stringify(join(ROOT, 'php/td.php'))};
      echo json_encode(['f' => array_values(array_diff(get_defined_functions()['user'], $before)), 'c' => array_values(array_diff(get_declared_classes(), $cls))]);`);
    const { f, c } = JSON.parse(r);
    assert.ok(f.length > 0);
    for (const fn of f) assert.match(fn, /^td_/);
    // v0.50.0 (Codex review S1): + TdComponents\\TdTrustedHtml (Td::html() — the explicit raw-HTML opt-in), namespaced too
    assert.deepEqual(c.sort(), ['TdComponents\\Td', 'TdComponents\\TdTrustedHtml']);
  });

  test('PHP syntax (php -l; CI job php80 runs it on PHP 8.0) and fixture test/php/fixtures/ssr.html is up to date', () => {
    const lint = spawnPhpArgs(['-l', join(ROOT, 'php/td.php')]);
    assert.match(lint, /No syntax errors/);
    assert.equal(readFileSync(FIXTURE_FILE, 'utf8'), renderFixture(), 'stale fixture: run `node test/php/build-fixture.mjs`');
  });
});

function spawnPhpArgs(args) {
  const r = spawnSync(PHP_BIN, args, { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  return r.stdout;
}
function spawnPhpCode(code) {
  return spawnPhpArgs(['-r', code]);
}
