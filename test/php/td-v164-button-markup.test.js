// v0.164.0 (garagesale) — native td_button() prints exactly the markup of the shared cases that tdButton()
// (src/form/button-markup.js) builds: src/form/button-markup-cases.fixture.js (JS side: td-v164-button-markup.test.js in
// node, td-v164-button-markup.engines.browser-test.js in Chromium / Firefox / WebKit).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HAS_PHP, runPhp } from './php.mjs';
import { BUTTON_MARKUP_CASES, phpButtonOpts } from '../../src/form/button-markup-cases.fixture.js';

if (!HAS_PHP && process.env.TD_REQUIRE_PHP) throw new Error('TD_REQUIRE_PHP=1 but no php >= 8.0 CLI on PATH');
const skip = !HAS_PHP && 'php >= 8.0 CLI not found';

test('td_button (native) = the shared tdButton cases, byte for byte', { skip }, () => {
  const out = runPhp(BUTTON_MARKUP_CASES.map(([label, o]) => ({ fn: 'td_button', args: [label, phpButtonOpts(o)] })));
  out.forEach((r, i) => {
    assert.equal(r.error, undefined, r.message);
    assert.equal(r.out, BUTTON_MARKUP_CASES[i][2], `case ${i}: ${BUTTON_MARKUP_CASES[i][0]}`);
  });
});
