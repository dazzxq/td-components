import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));

/** Every shipped src module (tests and stories are not shipped). */
async function srcModules(dir = join(ROOT, 'src'), out = []) {
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) await srcModules(p, out);
    else if (p.endsWith('.js') && !/\.(test|browser-test|stories)\.js$/.test(p)) out.push(p);
  }
  return out;
}

/** Source without comments (a `customElements.define` inside a JSDoc example is not a side effect). */
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

test('package.json#sideEffects lists every src module that calls customElements.define (v0.17.0 E7)', async () => {
  const listed = new Set(pkg.sideEffects);
  const definers = [];
  for (const file of await srcModules()) {
    if (/customElements\s*\.\s*define\s*\(/.test(stripComments(await readFile(file, 'utf8')))) {
      definers.push(`./${relative(ROOT, file).split('\\').join('/')}`);
    }
  }
  assert.ok(definers.length >= 15, `found ${definers.length} defining modules`);
  const missing = definers.filter((f) => !listed.has(f));
  assert.deepEqual(missing, [], `missing from sideEffects: ${missing.join(', ')}`);
  for (const f of ['./src/form/td-password-meter.js', './src/feedback/td-scroll-top.js']) assert.ok(definers.includes(f), f);
});

/** v0.150.0 (dcms2): a sideEffects glob (`*` = one path segment, no `/`) → RegExp over `./`-relative paths. */
const sideEffectRe = (p) => new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);

test('v0.150.0: every ./src sideEffects pattern has its ./dist/src twin (hosts importing dist/ keep the side effects)', () => {
  const listed = new Set(pkg.sideEffects);
  const src = pkg.sideEffects.filter((p) => p.startsWith('./src/'));
  assert.ok(src.length >= 15, `found ${src.length} src patterns`);
  const missing = src.map((p) => `./dist${p.slice(1)}`).filter((p) => !listed.has(p));
  assert.deepEqual(missing, [], `missing dist twins: ${missing.join(', ')}`);
  // and no dist pattern without its src original (a stale twin after a rename)
  const orphans = pkg.sideEffects.filter((p) => p.startsWith('./dist/src/') && !listed.has(`.${p.slice('./dist'.length)}`));
  assert.deepEqual(orphans, [], `dist patterns without a src pattern: ${orphans.join(', ')}`);
});

test('v0.150.0: every dist/src module that calls customElements.define is covered by sideEffects', async () => {
  const res = pkg.sideEffects.map(sideEffectRe);
  const definers = [];
  async function walk(dir) {
    for (const ent of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, ent.name);
      if (ent.isDirectory()) await walk(p);
      else if (p.endsWith('.js') && /customElements\s*\.\s*define\s*\(/.test(await readFile(p, 'utf8'))) {
        definers.push(`./${relative(ROOT, p).split('\\').join('/')}`);
      }
    }
  }
  await walk(join(ROOT, 'dist', 'src'));
  assert.ok(definers.length >= 15, `found ${definers.length} dist definers`);
  const missing = definers.filter((p) => !res.some((re) => re.test(p)));
  assert.deepEqual(missing, [], `dist definers missing from sideEffects: ${missing.join(', ')}`);
});

test('v0.150.0: every file under dist/src/icons/uses matches a sideEffects pattern (0.148.0 regression: lightbox icons tree-shaken)', async () => {
  const dir = join(ROOT, 'dist', 'src', 'icons', 'uses');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.js'));
  assert.ok(files.length > 0, 'dist/src/icons/uses has modules');
  const res = pkg.sideEffects.map(sideEffectRe);
  const unmatched = files.map((f) => `./dist/src/icons/uses/${f}`).filter((p) => !res.some((re) => re.test(p)));
  assert.deepEqual(unmatched, [], `not side-effectful: ${unmatched.join(', ')}`);
  // the matcher itself: a sibling directory is not covered by the one-segment glob
  assert.ok(!res.some((re) => re.test('./dist/src/icons/uses/x/y.js')), 'one-segment glob');
});

test('package.json#exports: v0.17.0 subpaths resolve to the component modules', () => {
  assert.equal(pkg.exports['./password-meter'], './src/form/td-password-meter.js');
  assert.equal(pkg.exports['./scroll-top'], './src/feedback/td-scroll-top.js');
});

test('package.json#exports + sideEffects: v0.18.0 td-progress / td-dropzone', () => {
  assert.equal(pkg.exports['./progress'], './src/feedback/td-progress.js');
  assert.equal(pkg.exports['./dropzone'], './src/form/td-dropzone.js');
  for (const f of ['./src/feedback/td-progress.js', './src/form/td-dropzone.js']) assert.ok(pkg.sideEffects.includes(f), f);
});

test('index.js re-exports the icon API and dom-utils by explicit name (no export *)', async () => {
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.ok(!/export\s*\*/.test(src), 'no export *');
  for (const name of ['TdPasswordMeter', 'TdScrollTop', 'TdProgress', 'TdDropzone', 'tdIcon', 'registerIcons', 'hasIcon', 'listIcons', 'fillIconSlots',
    'slugify', 'formatFileSize', 'formatNumber', 'debounce', 'throttle', 'parseColorToRgb', 'relativeLuminance',
    'contrastRatio', 'getAccessibleTextColor']) {
    assert.match(src, new RegExp(`\\b${name}\\b`), name);
  }
});

test('v0.18.0 F5: ./alert export, sideEffects, barrel TdAlert, badge + alert CSS in the td.css manifest', async () => {
  assert.equal(pkg.exports['./alert'], './src/feedback/td-alert.js');
  assert.ok(pkg.sideEffects.includes('./src/feedback/td-alert.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdAlert \} from '\.\/src\/feedback\/td-alert\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  for (const f of ['components/badge.css', 'components/alert.css']) {
    assert.ok(files.includes(f), f);
    assert.ok(files.indexOf(f) < files.indexOf('utilities.css'), `${f} before utilities.css`);
  }
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-badge--stamp', '.td-badge--outline', '.td-alert--danger', '.td-alert__close']) assert.ok(css.includes(sel), sel);
});

test('v0.18.0 F5: npm pack ships td-alert.js, badge.css and alert.css (not its tests / stories)', { timeout: 60000 }, () => {
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const paths = JSON.parse(r.stdout)[0].files.map((f) => f.path);
  for (const f of ['src/feedback/td-alert.js', 'src/styles/components/badge.css', 'src/styles/components/alert.css', 'php/td.php', 'td.css']) {
    assert.ok(paths.includes(f), f);
  }
  assert.ok(!paths.some((p) => /td-v018-alert|td-alert\.stories/.test(p)), 'tests / stories not shipped');
});

test('v0.23.0: ./media-grid export, sideEffects, barrel TdMediaGrid, media-grid.css in the td.css manifest', async () => {
  assert.equal(pkg.exports['./media-grid'], './src/display/td-media-grid.js');
  assert.ok(pkg.sideEffects.includes('./src/display/td-media-grid.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdMediaGrid \} from '\.\/src\/display\/td-media-grid\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  assert.ok(files.includes('components/media-grid.css'));
  assert.ok(files.indexOf('components/media-grid.css') < files.indexOf('utilities.css'), 'media-grid.css before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-media-grid__tick', '.td-media-grid__item[data-selected]', '--td-media-grid-tick-on-bg']) assert.ok(css.includes(sel), sel);
});

test('v0.23.0: npm pack ships td-media-grid.js and media-grid.css (not its tests / stories)', { timeout: 60000 }, () => {
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const paths = JSON.parse(r.stdout)[0].files.map((f) => f.path);
  for (const f of ['src/display/td-media-grid.js', 'src/styles/components/media-grid.css']) assert.ok(paths.includes(f), f);
  assert.ok(!paths.some((p) => /td-v023-media-grid|td-media-grid\.stories/.test(p)), 'tests / stories not shipped');
});

test('v0.27.0: ./otp-input ./drawer ./copy exports, sideEffects, barrel, CSS (otp / drawer / copy / skeleton) in the td.css manifest', async () => {
  assert.equal(pkg.exports['./otp-input'], './src/form/td-otp-input.js');
  assert.equal(pkg.exports['./drawer'], './src/feedback/td-drawer.js');
  assert.equal(pkg.exports['./copy'], './src/display/td-copy.js');
  for (const f of ['./src/form/td-otp-input.js', './src/feedback/td-drawer.js', './src/display/td-copy.js']) assert.ok(pkg.sideEffects.includes(f), f);
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdOtpInput \} from '\.\/src\/form\/td-otp-input\.js';/);
  assert.match(src, /export \{ TdDrawer \} from '\.\/src\/feedback\/td-drawer\.js';/);
  assert.match(src, /export \{ TdCopy \} from '\.\/src\/display\/td-copy\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  for (const f of ['components/skeleton.css', 'components/otp-input.css', 'components/drawer.css', 'components/copy.css']) {
    assert.ok(files.includes(f), f);
    assert.ok(files.indexOf(f) < files.indexOf('utilities.css'), `${f} before utilities.css`);
  }
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-skeleton--text', '.td-skeleton--circle', '.td-skeleton--rect', '--td-skeleton-bg', '--td-skeleton-shine',
    '.td-otp__cell', '.td-drawer-root', '.td-drawer__panel', '.td-copy__source', 'td-copy:not(:defined)', 'td-drawer:not(:defined)']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.54.0: ./hint export, sideEffects, barrel TdHint, hint.css in the td.css manifest (after field.css, before switch.css), import map', async () => {
  assert.equal(pkg.exports['./hint'], './src/form/td-hint.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-hint.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdHint \} from '\.\/src\/form\/td-hint\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const at = files.indexOf('components/hint.css');
  assert.ok(at > files.indexOf('components/field.css'), 'after field.css');
  assert.ok(at < files.indexOf('components/checkbox.css') && at < files.indexOf('components/switch.css'), 'before checkbox / switch');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['td-hint:not([hidden])', 'td-hint[data-td-suppressed]', '.td-switch__state', '--td-switch-state-fg']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.27.0: npm pack ships the new modules + CSS (not their tests / stories)', { timeout: 60000 }, () => {
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const paths = JSON.parse(r.stdout)[0].files.map((f) => f.path);
  for (const f of ['src/form/td-otp-input.js', 'src/feedback/td-drawer.js', 'src/feedback/dialog-layer.js', 'src/display/td-copy.js',
    'src/styles/components/skeleton.css', 'src/styles/components/otp-input.css', 'src/styles/components/drawer.css',
    'src/styles/components/copy.css']) assert.ok(paths.includes(f), f);
  assert.ok(!paths.some((p) => /\.(engines|ssr)\.browser-test\.js$|td-(otp-input|drawer|copy)\.stories/.test(p)), 'tests / stories not shipped');
});

test('v0.29.0: ./tree + ./tree-select exports, sideEffects, barrel, tree CSS in the td.css manifest before utilities', async () => {
  assert.equal(pkg.exports['./tree'], './src/form/td-tree.js');
  assert.equal(pkg.exports['./tree-select'], './src/form/td-tree-select.js');
  for (const f of ['./src/form/td-tree.js', './src/form/td-tree-select.js']) assert.ok(pkg.sideEffects.includes(f), f);
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdTree \} from '\.\/src\/form\/td-tree\.js';/);
  assert.match(src, /export \{ TdTreeSelect \} from '\.\/src\/form\/td-tree-select\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  for (const f of ['components/tree.css', 'components/tree-select.css']) {
    assert.ok(files.includes(f), f);
    assert.ok(files.indexOf(f) > files.indexOf('components/copy.css') && files.indexOf(f) < files.indexOf('utilities.css'), f);
  }
});

test('v0.30.0: ./repeater export, sideEffects, barrel, repeater CSS in the td.css manifest before utilities', async () => {
  assert.equal(pkg.exports['./repeater'], './src/form/td-repeater.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-repeater.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdRepeater \} from '\.\/src\/form\/td-repeater\.js';/);
  assert.ok(!/ordered-collection/.test(src), 'OrderedCollectionModel stays internal');
  assert.ok(!Object.values(pkg.exports).some((t) => /ordered-collection/.test(t)), 'no ordered-collection export');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  assert.ok(files.includes('components/repeater.css'));
  assert.ok(files.indexOf('components/repeater.css') > files.indexOf('components/tree-select.css')
    && files.indexOf('components/repeater.css') < files.indexOf('utilities.css'));
});

test('v0.30.0: ./number-input export, sideEffects, barrel, number-input CSS before repeater / utilities, number-format internal', async () => {
  assert.equal(pkg.exports['./number-input'], './src/form/td-number-input.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-number-input.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdNumberInput \} from '\.\/src\/form\/td-number-input\.js';/);
  assert.ok(!Object.values(pkg.exports).some((t) => /number-format/.test(t)), 'number-format stays internal');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/number-input.css');
  assert.ok(i > files.indexOf('components/tree-select.css') && i < files.indexOf('components/repeater.css') && i < files.indexOf('utilities.css'));
});

test('v0.31.0: ./sortable export, sideEffects, barrel, sortable CSS after repeater (and media-grid) before utilities; controller / geometry internal', async () => {
  assert.equal(pkg.exports['./sortable'], './src/display/td-sortable.js');
  assert.ok(pkg.sideEffects.includes('./src/display/td-sortable.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdSortable \} from '\.\/src\/display\/td-sortable\.js';/);
  assert.ok(!/sortable-(controller|geometry)/.test(src), 'controller / geometry stay internal');
  assert.ok(!Object.values(pkg.exports).some((t) => /sortable-(controller|geometry)/.test(t)), 'no controller / geometry export');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/sortable.css');
  assert.ok(i > files.indexOf('components/repeater.css') && i > files.indexOf('components/media-grid.css') && i < files.indexOf('utilities.css'));
});

test('v0.31.0: ./masked-value export, sideEffects, barrel, masked-value CSS after sortable before utilities', async () => {
  assert.equal(pkg.exports['./masked-value'], './src/display/td-masked-value.js');
  assert.ok(pkg.sideEffects.includes('./src/display/td-masked-value.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdMaskedValue \} from '\.\/src\/display\/td-masked-value\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/masked-value.css');
  assert.ok(i > files.indexOf('components/sortable.css') && i < files.indexOf('utilities.css'));
});

test('v0.35.0: ./cropper export, sideEffects, barrel TdCropper, cropper CSS in the td.css manifest before utilities; crop dialog / geometry internal', async () => {
  assert.equal(pkg.exports['./cropper'], './src/form/td-cropper.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-cropper.js'));
  assert.ok(!pkg.sideEffects.includes('./src/feedback/crop-dialog.js'), 'crop-dialog defines no element');
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdCropper \} from '\.\/src\/form\/td-cropper\.js';/);
  assert.ok(!/crop-(dialog|geometry)/.test(src), 'crop dialog / geometry stay internal');
  assert.ok(!Object.values(pkg.exports).some((t) => /crop-(dialog|geometry)/.test(t)), 'no crop-dialog / crop-geometry export');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/cropper.css');
  assert.ok(i > files.indexOf('components/modal.css') && i < files.indexOf('utilities.css'), 'cropper.css after modal.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['td-cropper:not(:defined)', '.td-cropper__box', '.td-cropper__handle--corner', '.td-cropper__focal',
    '@container td-cropper (width < 480px)', '.td-crop-dialog__cropper', '--td-cropper-h', '--td-cropper-dim', '--td-cropper-line-contrast',
    // v0.73.0: pan mode (fixed frame) + the round frame + the public inset token
    'td-cropper[data-mode="pan"] .td-cropper__stage', 'td-cropper[data-mode="pan"] .td-cropper__handle',
    'td-cropper[data-mode="pan"] .td-cropper__zoom', 'td-cropper[data-shape="circle"] .td-cropper__box', '--td-cropper-pan-inset: 24px']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.36.0: ./action-button export, sideEffects, barrel TdActionButton, action-button CSS right after button.css; button-structure internal', async () => {
  assert.equal(pkg.exports['./action-button'], './src/form/td-action-button.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-action-button.js'));
  assert.ok(!pkg.sideEffects.includes('./src/form/button-structure.js'), 'button-structure defines no element');
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdActionButton \} from '\.\/src\/form\/td-action-button\.js';/);
  assert.ok(!/button-structure/.test(src), 'button-structure stays internal');
  assert.ok(!Object.values(pkg.exports).some((t) => /button-structure/.test(t)), 'no button-structure export');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/action-button.css');
  assert.ok(i > files.indexOf('components/button.css') && i < files.indexOf('utilities.css'), 'action-button.css after button.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-btn.td-btn--action', '.td-btn--action-warning', '.td-btn--action-danger', '.td-action-group',
    'td-action-button:not(:defined)', '--td-action-btn-size-md', '--td-action-btn-danger-hover-bg']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.38.0: ./scan-input export, sideEffects, barrel TdScanInput, scan-input CSS before utilities; scan-burst / beep internal', async () => {
  assert.equal(pkg.exports['./scan-input'], './src/form/td-scan-input.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-scan-input.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdScanInput \} from '\.\/src\/form\/td-scan-input\.js';/);
  assert.ok(!/scan-burst|utils\/beep/.test(src), 'scan-burst / beep stay internal');
  assert.ok(!Object.values(pkg.exports).some((t) => /scan-burst|utils\/beep/.test(t)), 'no scan-burst / beep export');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/scan-input.css');
  assert.ok(i > files.indexOf('components/field.css') && i < files.indexOf('utilities.css'), 'scan-input.css after field.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-scan__input', '.td-scan__status[data-state="ready"]', '.td-scan__list', '@container td-scan-input (width < 480px)',
    'td-scan-input:defined .td-scan__fallback', '--td-scan-list-max', '--td-scan-ready']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.39.0: ./filter-chips export, sideEffects, barrel TdFilterChips, filter-chips CSS before utilities; model internal', async () => {
  assert.equal(pkg.exports['./filter-chips'], './src/display/td-filter-chips.js');
  assert.ok(pkg.sideEffects.includes('./src/display/td-filter-chips.js'));
  assert.ok(!Object.values(pkg.exports).includes('./src/utils/filter-chips-model.js'), 'the model stays internal');
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdFilterChips \} from '\.\/src\/display\/td-filter-chips\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/filter-chips.css');
  assert.ok(i > 0 && i < files.indexOf('utilities.css'));
});

test('v0.40.0: ./datetime-range export, sideEffects, barrel TdDatetimeRange, datetime-range CSS before utilities; panel / presets internal', async () => {
  assert.equal(pkg.exports['./datetime-range'], './src/form/td-datetime-range.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-datetime-range.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdDatetimeRange \} from '\.\/src\/form\/td-datetime-range\.js';/);
  const internal = /datetime-panel|date-presets|calendar-model|calendar-grid|calendar-labels|time-wheels|time-step|range-selection/;
  assert.ok(!internal.test(src), 'date-presets / calendar-* / time-wheels / range-selection stay internal (v0.61.0: datetime-panel is gone)');
  assert.ok(!Object.values(pkg.exports).some((t) => internal.test(t)), 'no export of an internal calendar module');
  assert.equal(existsSync(join(ROOT, 'src/form/datetime-panel.js')), false, 'the legacy one-moment editor was removed in v0.61.0');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/datetime-range.css');
  assert.ok(i > files.indexOf('components/datetime-picker.css') && i < files.indexOf('utilities.css'), 'datetime-range.css after datetime-picker.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-dtr__trigger', '.td-dtr-panel__preset[aria-pressed="true"]', '.td-dtr-panel__switch',
    'td-datetime-range:not(:defined) .td-dtr__trigger', '--td-dtr-preset-on-bg']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.48.0: ./color-picker export, sideEffects, barrel TdColorPicker, color-picker CSS before utilities; the model stays internal', async () => {
  assert.equal(pkg.exports['./color-picker'], './src/form/td-color-picker.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-color-picker.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdColorPicker \} from '\.\/src\/form\/td-color-picker\.js';/);
  assert.ok(!/color-picker-model/.test(src), 'color-picker-model stays internal');
  assert.ok(!Object.values(pkg.exports).some((t) => /color-picker-model/.test(t)), 'no color-picker-model export');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/color-picker.css');
  assert.ok(i > files.indexOf('components/check.css') && i < files.indexOf('utilities.css'), 'color-picker.css after check.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-color__box', '.td-color__swatch[data-state="filled"]', '.td-color-panel__area', '.td-color-panel__thumb',
    '.td-color-panel__preset[aria-pressed="true"] > .td-check', '--td-color-picker-width', '--td-color-swatch-border']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.136.0: ./color-panel export, sideEffects, barrel TdColorPanel; its CSS lives in color-picker.css; the swatch helper stays internal', async () => {
  assert.equal(pkg.exports['./color-panel'], './src/form/td-color-panel.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-color-panel.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdColorPanel \} from '\.\/src\/form\/td-color-panel\.js';/);
  assert.ok(!Object.values(pkg.exports).some((t) => /color-swatches/.test(t)), 'no color-swatches export');
  const css = await readFile(join(ROOT, 'src/styles/components/color-picker.css'), 'utf8');
  assert.ok(css.includes('td-color-panel {'), 'host rule for td-color-panel');
});

test('v0.94.0: ./icon-picker export, sideEffects, barrel TdIconPicker + registerIconSearchData, icon-picker CSS after color-picker; the search data stays lazy', async () => {
  assert.equal(pkg.exports['./icon-picker'], './src/form/td-icon-picker.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-icon-picker.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdIconPicker, registerIconSearchData \} from '\.\/src\/form\/td-icon-picker\.js';/);
  // the metadata (icons-search.js) is a dynamic import of the default loader only: never a static import of the picker
  const picker = await readFile(join(ROOT, 'src/form/td-icon-picker.js'), 'utf8');
  assert.ok(!/^import[^;]*icons-search/m.test(picker), 'icons-search.js is not statically imported');
  assert.match(picker, /import\('\.\.\/icons\/icons-search\.js'\)/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/icon-picker.css');
  assert.equal(i, files.indexOf('components/color-picker.css') + 1, 'icon-picker.css right after color-picker.css');
  assert.ok(i < files.indexOf('utilities.css'));
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-icon-picker__box', '.td-icon-picker__text[data-state="unknown"]', '.td-icon-picker-panel__cell[aria-selected="true"]',
    'td-icon-picker:not(:defined):not([data-td-ssr])', '--td-icon-picker-cell', '--td-icon-picker-columns', '--td-icon-picker-max-height']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.42.0: ./theme subpath (pure: not in sideEffects); the palette golden is not shipped from src', () => {
  assert.equal(pkg.exports['./theme'], './src/theme/index.js');
  assert.ok(!pkg.sideEffects.some((f) => f.startsWith('./src/theme/')), 'theme modules have no side effect');
});

test('v0.42.0: the td-theme bin is declared and shipped (executable, not its test)', { timeout: 60000 }, async () => {
  assert.deepEqual(pkg.bin, { 'td-theme': 'bin/td-theme.mjs' });
  const { statSync } = await import('node:fs');
  assert.ok(statSync(join(ROOT, 'bin', 'td-theme.mjs')).mode & 0o111, 'executable');
  assert.match(await readFile(join(ROOT, 'bin', 'td-theme.mjs'), 'utf8'), /^#!\/usr\/bin\/env node\n/);
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const paths = JSON.parse(r.stdout)[0].files.map((f) => f.path);
  for (const f of ['bin/td-theme.mjs', 'src/theme/index.js', 'src/theme/palette.js', 'src/theme/color.js', 'src/theme/serialize.js',
    'src/theme/presets.js', 'src/theme/selectors.js', 'src/theme/tokens.js']) assert.ok(paths.includes(f), f);
  assert.ok(!paths.some((p) => /\.test\.(m?js)$/.test(p)), 'no tests shipped');
});

test('v0.44.0: trackFormDirty is a named export of ./form-validation and of index.js', async () => {
  assert.equal(pkg.exports['./form-validation'], './src/utils/form-validation.js');
  const fv = await readFile(join(ROOT, 'src/utils/form-validation.js'), 'utf8');
  assert.match(fv, /export \{ trackFormDirty \} from '\.\/form-dirty\.js';/);
  const index = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(index, /export \{ TdFormValidation, trackFormDirty \} from '\.\/src\/utils\/form-validation\.js';/);
});

test('v0.45.0: ./steps + ./timeline exports, sideEffects, barrel TdSteps / TdTimeline, CSS before utilities; models internal', async () => {
  assert.equal(pkg.exports['./steps'], './src/display/td-steps.js');
  assert.equal(pkg.exports['./timeline'], './src/display/td-timeline.js');
  for (const f of ['./src/display/td-steps.js', './src/display/td-timeline.js']) assert.ok(pkg.sideEffects.includes(f), f);
  for (const m of ['steps-model', 'timeline-model', 'ssr-tree']) {
    assert.ok(!Object.values(pkg.exports).includes(`./src/utils/${m}.js`), `${m} stays internal`);
  }
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdSteps \} from '\.\/src\/display\/td-steps\.js';/);
  assert.match(src, /export \{ TdTimeline \} from '\.\/src\/display\/td-timeline\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  for (const f of ['components/steps.css', 'components/timeline.css']) {
    const i = files.indexOf(f);
    assert.ok(i > files.indexOf('components/skeleton.css') && i < files.indexOf('utilities.css'), f);
  }
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-steps__marker', '@container td-steps (width < 480px)', '--td-steps-marker', '.td-timeline__summary',
    '@container td-timeline (width < 480px)', '--td-timeline-connector']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.46.0: ./diff export, sideEffects, barrel TdDiff, diff CSS before utilities; model + markup internal', async () => {
  assert.equal(pkg.exports['./diff'], './src/display/td-diff.js');
  assert.ok(pkg.sideEffects.includes('./src/display/td-diff.js'));
  for (const m of ['./src/utils/diff-model.js', './src/utils/diff-markup.js']) assert.ok(!Object.values(pkg.exports).includes(m), `${m} stays internal`);
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdDiff \} from '\.\/src\/display\/td-diff\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/diff.css');
  assert.ok(i > 0 && i < files.indexOf('utilities.css'));
});
test('v0.47.0: ./check-matrix export, sideEffects, barrel TdCheckMatrix, check-matrix CSS before utilities; model / render internal', async () => {
  assert.equal(pkg.exports['./check-matrix'], './src/form/td-check-matrix.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-check-matrix.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdCheckMatrix \} from '\.\/src\/form\/td-check-matrix\.js';/);
  assert.ok(!/check-matrix-(model|render)/.test(src), 'model / render stay internal');
  assert.ok(!Object.values(pkg.exports).some((t) => /check-matrix-(model|render)/.test(t)), 'no model / render export');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/check-matrix.css');
  assert.ok(i > files.indexOf('components/check.css') && i < files.indexOf('utilities.css'), 'check-matrix.css after check.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-check-matrix__grid', '.td-check-matrix__input:checked ~ .td-check', '.td-check--drawn::before',
    '@container td-check-matrix (width < 720px)', '--td-check-matrix-max-height', '--td-check-matrix-changed']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.49.0: ./choice-group export, sideEffects, barrel TdChoiceGroup, choice-group CSS before utilities; choice-options internal', async () => {
  assert.equal(pkg.exports['./choice-group'], './src/form/td-choice-group.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-choice-group.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdChoiceGroup \} from '\.\/src\/form\/td-choice-group\.js';/);
  assert.ok(!/choice-options/.test(src), 'choice-options stays internal');
  assert.ok(!Object.values(pkg.exports).some((t) => /choice-options/.test(t)), 'no choice-options export');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/choice-group.css');
  assert.ok(i > files.indexOf('components/field.css') && i < files.indexOf('utilities.css'), 'choice-group.css after field.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-choice__options', '.td-choice--swatch .td-choice__face', '.td-choice__option:is(:active, [data-td-pressed])',
    '--td-choice-selected', '--td-choice-swatch-size']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.50.0: ./rating export, sideEffects, barrel TdRating, rating CSS before utilities; model internal', async () => {
  assert.equal(pkg.exports['./rating'], './src/display/td-rating.js');
  assert.ok(pkg.sideEffects.includes('./src/display/td-rating.js'));
  assert.ok(!Object.values(pkg.exports).includes('./src/utils/rating-model.js'), 'the model stays internal');
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdRating \} from '\.\/src\/display\/td-rating\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/rating.css');
  assert.ok(i > files.indexOf('components/icon.css') && i < files.indexOf('utilities.css'), 'rating.css after icon.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-rating__star[data-fill="50"]', '.td-rating__on', '.td-rating__star:dir(rtl) > .td-rating__on', '--td-rating-stroke']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.50.0: ./carousel export, sideEffects, barrel TdCarousel, carousel CSS before utilities; model / scroll internal', async () => {
  assert.equal(pkg.exports['./carousel'], './src/display/td-carousel.js');
  assert.ok(pkg.sideEffects.includes('./src/display/td-carousel.js'));
  assert.ok(!Object.values(pkg.exports).some((t) => /carousel-(model|scroll)/.test(t)), 'model / scroll helpers stay internal');
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ TdCarousel \} from '\.\/src\/display\/td-carousel\.js';/);
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/carousel.css');
  assert.ok(i > files.indexOf('components/button.css') && i < files.indexOf('utilities.css'), 'carousel.css after button.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-carousel__viewport', 'td-carousel:not(:defined):not([data-td-ssr])', '@container td-carousel (width >= 480px)',
    'td-carousel[data-td-rows-wide="inline"] .td-carousel__dots', '.td-carousel__dot:is(:active, [data-td-pressed])', '--td-carousel-per-view-xl']) {
    assert.ok(css.includes(sel), sel);
  }
  // C12: the strip never takes touch-action (vertical swipes on it scroll the page)
  assert.ok(!/td-carousel[^{]*\{[^}]*touch-action/.test(css), 'no touch-action in carousel rules');
});

test('v0.88.0: ./rich-text export + sideEffects, NOT in the root barrel; rich-text CSS before utilities', async () => {
  assert.equal(pkg.exports['./rich-text'], './src/form/td-rich-text.js');
  assert.ok(pkg.sideEffects.includes('./src/form/td-rich-text.js'));
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.ok(!/td-rich-text/.test(src), 'the ProseMirror engine never loads with the root barrel');
  const { files } = JSON.parse(await readFile(join(ROOT, 'src/styles/manifest.json'), 'utf8'));
  const i = files.indexOf('components/rich-text.css');
  assert.ok(i > files.indexOf('components/field.css') && i > files.indexOf('components/action-button.css')
    && i < files.indexOf('utilities.css'), 'rich-text.css after field.css / action-button.css, before utilities.css');
  const css = await readFile(join(ROOT, 'td.css'), 'utf8');
  for (const sel of ['.td-rich-text__editor[data-empty][data-placeholder]::before', '.td-rich-text__tool[aria-pressed="true"]',
    '--td-rich-text-min-height', '--td-rich-text-tool-on-bg']) {
    assert.ok(css.includes(sel), sel);
  }
});

test('v0.88.0: npm pack ships the rich-text engine, policy JSON + PHP helper (not fixtures / Symfony test project)', { timeout: 60000 }, () => {
  assert.equal(pkg.exports['./rich-text-policy.json'], './src/form/rich-text/rich-text-policy.json');
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const paths = JSON.parse(r.stdout)[0].files.map((f) => f.path);
  for (const f of ['src/vendor/td-rich-text-engine.js', 'src/form/td-rich-text.js', 'src/form/rich-text/rich-text-policy.js',
    'src/form/rich-text/rich-text-policy.json', 'php/td-rich-text-policy.php', 'src/styles/components/rich-text.css']) assert.ok(paths.includes(f), f);
  assert.ok(!paths.some((p) => /^test\/|td-rich-text\.(stories|browser-test)\.js$|rich-text-policy\.test\.js$/.test(p)), 'tests / fixtures not shipped');
});

test('v0.96.0: ./button-busy export (pure module: NOT in sideEffects), setButtonBusy / runWithButton in the root barrel', async () => {
  assert.equal(pkg.exports['./button-busy'], './src/form/button-busy.js');
  assert.ok(!pkg.sideEffects.includes('./src/form/button-busy.js'), 'no customElements.define → no side effect');
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ setButtonBusy, runWithButton, setButtonLabel \} from '\.\/src\/form\/button-busy\.js';/);
  assert.doesNotMatch(src, /syncButtonState/, 'the internal writer is not exported');
});

test('ADR 0058: ./field-error export (pure module: NOT in sideEffects), setFieldError / clearFieldError / setFieldNote in the root barrel', async () => {
  assert.equal(pkg.exports['./field-error'], './src/form/field-error.js');
  assert.ok(!pkg.sideEffects.includes('./src/form/field-error.js'), 'no customElements.define → no side effect');
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ setFieldError, clearFieldError, setFieldNote \} from '\.\/src\/form\/field-error\.js';/);
});

test('v0.111.0: ./thumb-loader export (pure module: NOT in sideEffects) resolves through the package name; barrel names', async () => {
  assert.equal(pkg.exports['./thumb-loader'], './src/utils/thumb-loader.js');
  assert.ok(!pkg.sideEffects.includes('./src/utils/thumb-loader.js'), 'no customElements.define → no side effect');
  assert.ok(!Object.values(pkg.exports).some((t) => /thumb-budget/.test(t)), 'the broker module has no subpath of its own');
  const mod = await import(`${pkg.name}/thumb-loader`); // package self-reference: resolved through the exports map
  for (const k of ['createThumbLoader', 'configureThumbBudget', 'getThumbBudget']) assert.equal(typeof mod[k], 'function', k);
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(src, /export \{ createThumbLoader, configureThumbBudget, getThumbBudget \} from '\.\/src\/utils\/thumb-loader\.js';/);
});

test('v0.116.0: ./embed export is the generated self-contained bundle (dist/embed/), src/embed has no subpath; side effects', async () => {
  assert.equal(pkg.exports['./embed'], './dist/embed/td-embed.js');
  assert.ok(!Object.values(pkg.exports).some((t) => typeof t === 'string' && t.startsWith('./src/embed/')), 'src/embed is internal');
  assert.ok(pkg.sideEffects.includes('./src/embed/suppress.js'), 'suppress.js flips the auto-define switch on import');
  // package self-reference resolves through the exports map (evaluating it needs a DOM: test/embed/embed-bundle.test.js)
  assert.equal(import.meta.resolve(`${pkg.name}/embed`), new URL('../dist/embed/td-embed.js', import.meta.url).href);
  const src = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.doesNotMatch(src, /src\/embed\//, 'the root barrel never pulls the embed in');
});

test('v0.130.0: ./theme-bridge export (pure re-export: NOT in sideEffects), barrel bridgeTheme, layers.js stays internal', async () => {
  assert.equal(pkg.exports['./theme-bridge'], './src/utils/theme-bridge.js');
  assert.ok(!pkg.sideEffects.includes('./src/utils/theme-bridge.js'), 'no customElements.define → no side effect');
  assert.ok(!Object.values(pkg.exports).some((t) => /utils\/layers/.test(t)), 'layers.js has no subpath of its own');
  const src = await readFile(join(ROOT, 'src', 'utils', 'theme-bridge.js'), 'utf8');
  assert.match(src, /export \{ bridgeTheme, BRIDGE_TOKENS, BRIDGE_TOKENS_VERSION \} from '\.\/layers\.js';/);
  const barrel = await readFile(join(ROOT, 'index.js'), 'utf8');
  assert.match(barrel, /export \{ bridgeTheme \} from '\.\/src\/utils\/theme-bridge\.js';/);
});

test('v0.148.0 (ADR 0054): ./icons/runtime export → an existing module, explicit re-exports, no side effect; uses/ modules are side effects', async () => {
  assert.equal(pkg.exports['./icons/runtime'], './src/icons/runtime.js');
  assert.ok(existsSync(join(ROOT, 'src/icons/runtime.js')));
  const src = stripComments(await readFile(join(ROOT, 'src/icons/runtime.js'), 'utf8'));
  assert.ok(!/export\s*\*/.test(src), 'no export *');
  assert.ok(!/^\s*import\s/m.test(src), 'no import (re-exports only)');
  for (const name of ['tdIcon', 'registerIcons', 'hasIcon', 'listIcons', 'resolveIconName', 'fillIconSlots']) assert.match(src, new RegExp(`\\b${name}\\b`), name);
  assert.ok(pkg.sideEffects.includes('./src/icons/uses/*.js'), 'uses/ modules install icons on import');
  assert.ok(pkg.sideEffects.includes('./src/icons/td-icon.js'), 'the facade installs the full registry on import');
  assert.ok(!pkg.sideEffects.includes('./src/icons/runtime.js'));
  assert.ok(!Object.keys(pkg.exports).some((s) => /icons\/(core|uses)/.test(s)), 'core/ and uses/ stay internal');
});
