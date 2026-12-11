// td-classes.json (scripts/build-classes.mjs): class names defined by td.css, for host collision checks.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractClasses, renderClasses } from '../../scripts/build-classes.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const json = JSON.parse(readFileSync(join(ROOT, 'td-classes.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

describe('extractClasses', () => {
  test('selectors only: nested pseudo functions yes; comments, strings, url(), numbers, attribute values no', () => {
    const css = `/* .in-comment */ .a:is(.b, .c) > .d:not(.e):has(.f), .g[data-x=".h"]::before { content: ".str"; margin: .5rem; background: url(x.png) }
@media (min-width: 600px) { .i { width: 1.5px } }
@layer td.component { .j { color: red } }
.k { background: url("a.b.png") }`;
    assert.deepEqual(extractClasses(css), ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'i', 'j', 'k']);
  });
});

describe('td-classes.json', () => {
  test('shape, sorted, unique, valid identifiers', () => {
    assert.deepEqual(Object.keys(json), ['$comment', 'classes']);
    assert.ok(json.classes.length > 100);
    assert.deepEqual(json.classes, [...new Set(json.classes)].sort());
    for (const n of json.classes) assert.match(n, /^[A-Za-z_-][A-Za-z0-9_-]*$/);
  });
  test('contains known kit classes', () => {
    for (const n of ['td-btn', 'td-field', 'td-icon', 'td-card', 'td-pagination']) assert.ok(json.classes.includes(n), n);
  });
  test('is in sync with td.css (stale check)', () => {
    assert.equal(readFileSync(join(ROOT, 'td-classes.json'), 'utf8'), renderClasses(readFileSync(join(ROOT, 'td.css'), 'utf8')));
    const r = spawnSync('node', [join(ROOT, 'scripts', 'build-classes.mjs'), '--check'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  });
  test('exports + files ship it', () => {
    assert.equal(pkg.exports['./classes.json'], './td-classes.json');
    assert.ok(pkg.files.includes('td-classes.json'));
  });
});
