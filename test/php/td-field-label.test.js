// K-DSU-25 (ADR 0058) — td_field_label(): the label of a `.td-field` on its own (composite control). Same markup as the label td_field()
// prints (parity test), `span` + id for a group (aria-labelledby), text escaped, class tokens filtered, nothing else changes.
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

describe('php/td.php — td_field_label (K-DSU-25)', opts, () => {
  test('for => label[for]; same markup as the label td_field() prints (with and without required)', () => {
    for (const required of [false, true]) {
      const mine = call('td_field_label', ['Tên', { for: 'f-control', id: 'f-label', required }]);
      const field = call('td_field', ['n', '', { id: 'f', label: 'Tên', required }]);
      const theirs = /<label class="td-field__label".*?<\/label>/s.exec(field)[0];
      assert.equal(mine, theirs);
    }
  });

  test('without for => span.td-field__label with an id (given, else generated) for aria-labelledby', () => {
    assert.equal(call('td_field_label', ['Địa chỉ', { id: 'addr-label' }]), '<span class="td-field__label" id="addr-label">Địa chỉ</span>');
    assert.match(call('td_field_label', ['Địa chỉ']), /^<span class="td-field__label" id="f-label-\d+">Địa chỉ<\/span>$/);
    assert.match(call('td_field_label', ['A', { required: true, id: 'a' }]),
      /^<span class="td-field__label" id="a">A<span class="td-field__required" aria-hidden="true"> \*<\/span><\/span>$/);
  });

  test('label with for and no id prints no id attribute; class tokens filtered; whitespace ids dropped', () => {
    assert.equal(call('td_field_label', ['X', { for: 'c', class: 'mb-2 bad!tok' }]), '<label class="td-field__label mb-2" for="c">X</label>');
    assert.equal(call('td_field_label', ['X', { for: 'a b', id: 'c d' }]).startsWith('<span class="td-field__label" id="f-label-'), true);
  });

  test('the text is escaped, never HTML', () => {
    const out = call('td_field_label', ['<img src=x onerror=alert(1)> & "q"', { for: 'c' }]);
    assert.equal(out, '<label class="td-field__label" for="c">&lt;img src=x onerror=alert(1)&gt; &amp; &quot;q&quot;</label>');
    assert.ok(!out.includes('<img'));
  });
});
