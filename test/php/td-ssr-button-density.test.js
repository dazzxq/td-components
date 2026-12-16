// ADR 0059 — PHP side of `density` (td_button / td_action_button): the host attribute in element mode only, exactly 'compact' | 'field',
// owned (attrs cannot put it on the control), nothing in native mode. Pattern: test/php/td-ssr-multiselect.test.js (ADR 0051 density).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { HAS_PHP, runPhp } from './php.mjs';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const opts = { skip: !HAS_PHP && 'php >= 8.0 CLI not found' };
const BASE = '/vendor/td/0.28.0';
const OTHER = ['COMPACT', 'Field', 'comfortable', ' compact', '', true, 1, null, ['compact']];

function many(calls) {
  return runPhp(calls, { baseUrl: BASE }).map((r, i) => {
    assert.equal(r.error, undefined, `call ${i}: ${r.message}`);
    return r.out;
  });
}
const host = (out, tag) => out.match(new RegExp(`^<${tag}[^>]*>`))?.[0] ?? '';

describe('php/td.php — density (ADR 0059)', opts, () => {
  test('td_button element mode: compact / field on the host after size; default and other values print nothing', () => {
    const calls = [
      { fn: 'td_button', args: ['Lọc', { element: true, id: 'b', density: 'compact' }] },
      { fn: 'td_button', args: ['Lọc', { element: true, id: 'b', density: 'field', size: 'lg' }] },
      { fn: 'td_button', args: ['Lọc', { element: true, id: 'b' }] },
      ...OTHER.map((density) => ({ fn: 'td_button', args: ['Lọc', { element: true, id: 'b', density }] })),
    ];
    const outs = many(calls);
    assert.match(host(outs[0], 'td-button'), /^<td-button id="b" data-td-ssr="button@1" variant="secondary" size="md" density="compact"[ >]/);
    assert.match(host(outs[1], 'td-button'), / size="lg" density="field"[ >]/);
    assert.ok(!outs[2].includes('density'), outs[2]);
    OTHER.forEach((v, i) => assert.ok(!outs[3 + i].includes('density'), `${JSON.stringify(v)}: ${outs[3 + i]}`));
    // the control inside keeps the exact button@1 structure (hydrate adopts it in place), with and without density
    const ctl = (o) => o.slice(o.indexOf('>') + 1);
    assert.equal(ctl(outs[0]), ctl(outs[2]));
  });

  test('td_button: native mode prints no density; attrs cannot set it (any case) — host or control', () => {
    const outs = many([
      { fn: 'td_button', args: ['Lọc', { density: 'compact' }] },
      { fn: 'td_button', args: ['Lọc', { element: true, attrs: { density: 'compact', DENSITY: 'field' } }] },
      { fn: 'td_button', args: ['Lọc', { element: true, density: 'field', attrs: { density: 'compact' } }] },
    ]);
    assert.ok(!outs[0].includes('density'), outs[0]);
    assert.ok(!/density/i.test(outs[1]), outs[1]);
    assert.equal((outs[2].match(/density=/g) || []).length, 1, outs[2]);
    assert.match(host(outs[2], 'td-button'), /density="field"/);
  });

  test('td_link element mode shares the button helper: density on its host', () => {
    const [out] = many([{ fn: 'td_link', args: ['Xem', '/x', { element: true, density: 'compact' }] }]);
    assert.match(host(out, 'td-button'), /density="compact"/);
  });

  test('td_action_button element mode: host attribute only; other values / native mode / attrs print nothing', () => {
    const calls = [
      { fn: 'td_action_button', args: ['edit', { element: true, density: 'compact' }] },
      { fn: 'td_action_button', args: ['edit', { element: true, density: 'field', size: 'sm' }] },
      { fn: 'td_action_button', args: ['edit', { element: true }] },
      ...OTHER.map((density) => ({ fn: 'td_action_button', args: ['edit', { element: true, density }] })),
      { fn: 'td_action_button', args: ['edit', { element: false, density: 'compact' }] },
      { fn: 'td_action_button', args: ['edit', { element: true, attrs: { density: 'compact', DENSITY: 'field' } }] },
    ];
    const outs = many(calls);
    assert.match(host(outs[0], 'td-action-button'), /^<td-action-button data-td-ssr="action-button@1" action="edit" density="compact"[ >]/);
    assert.match(host(outs[1], 'td-action-button'), / size="sm" density="field"[ >]/);
    assert.ok(!outs[2].includes('density'), outs[2]);
    OTHER.forEach((v, i) => assert.ok(!outs[3 + i].includes('density'), `${JSON.stringify(v)}: ${outs[3 + i]}`));
    assert.ok(!outs[3 + OTHER.length].includes('density'), 'native mode');
    assert.ok(!/density/i.test(outs[4 + OTHER.length]), 'attrs cannot set it');
    const ctl = (o) => o.slice(o.indexOf('>') + 1);
    assert.equal(ctl(outs[0]), ctl(outs[2]));
  });
});
