#!/usr/bin/env node
/**
 * Touch lane (v0.36.2, ADR 0019). Deterministic, no pixel diff, no sleeps (CDP timestamps drive gesture
 * speed; waits are rAF / attribute / animation signals).
 *
 * (a) Chromium 390×844 hasTouch + isMobile — semantics: a tap acts once; hover never sticks after a tap; the pressed
 *     state (data-td-pressed + the pressed token) while a finger is down, cleared on release / cancel / moving past the
 *     slop; tooltip never opens on a tap; sortable slop (touch 8 px no lift, 14 px drag + click swallowed, mouse 5 px
 *     drag, a swipe on the item body scrolls the page); copy double tap = one state change; table / tabs swiped
 *     sideways scroll without sorting / switching. v0.47.0: td-check-matrix — a tap toggles one cell, a swipe on the grid
 *     scrolls its box without toggling, a tap on a locked cell shows its note, the pressed look of a cell.
 *     v0.49.0: a choice-group option selects on one tap (pressed while down, nothing stuck), a swipe starting on the
 *     options scrolls; five quick taps on the stepper + = +5, no zoom. v0.55.0: affix boxes ≥ 44 px / text ≥ 16 px, a tap on
 *     an affix focuses the control, a tap on a page [slot] button does not (it gets its click), number inputmode.
 *     v0.58.0: floating fields ≥ 44 px / value ≥ 16 px, a tap on the resting and on the raised label focuses the control,
 *     the raised label's hit box stays above the value line. v0.59.0: the date clear button ≥ 44 × 44, pressed while the
 *     finger is down, a tap clears (one change, focus on the trigger, no dialog); the "Không hạn" toggle of the range
 *     dialog ≥ 44 px tall and a tap empties the end. v0.59.1: label-position="start" — the label + control box ≥ 44 px, a
 *     tap on the label (now on the start side) flips the toggle / ticks the checkbox once, pressed while the finger is down.
 *     v0.95.0: td-selection-bar — ×, action, danger, "…" pressed looks; a tap on grid B extends the group selection; an
 *     action tap acts once + clears, no stuck hover. .td-card — pressed layer over the image, a drag past the slop lifts it
 *     and scrolls the page. td-check-matrix mode="override" — two quick taps on a cell = two steps + two changes, no zoom
 *     (also in the WebKit smoke).
 * (b) Chromium CDP Input.dispatchTouchEvent — continuous swipes and two-finger pinches: lightbox swipe-follow
 *     (commit / spring / flick / RTL / one item rubber band / edge / zoomed / cancel / reduced motion / settle races),
 *     cropper pinch + touchcancel.
 * (c) WebKit `devices['iPhone 13']` smoke — lightbox phone rail next / prev, dropdown inside the viewport, sheet modal
 *     body scroll does not chain to the page, close buttons reachable, hover not sticky, pressed state (synthetic
 *     touch pointer events: state machine only — WebKit Playwright is not Safari, QĐ 24).
 * v0.50.0 td-carousel (ADR 0024): a sideways swipe on the strip scrolls it (page still), a vertical swipe STARTING on the
 *   strip scrolls the PAGE (no pan-x trap), a tap on "next" moves exactly one page, buttons / dots show the pressed state,
 *   touch-action of the viewport stays auto; WebKit smoke: next / prev by tap.
 * v0.56.0: a disabled td-repeater's buttons show no pressed state (the readonly one has no button at all).
 * v0.88.0: a td-rich-text toolbar button — hover not sticky after a tap, pressed while the finger is down.
 * v0.141.0: td-chip-input density="compact" (ADR 0051) — default 44px vs compact desktop metrics, remove 24 × 24, a tap
 *   removes one chip (Chromium and WebKit iPhone).
 * ADR 0059: td-button / td-action-button density="compact|field" — default 44px, compact desktop metrics (≥ 24 × 24), field max(field, 44px), a tap
 *   clicks once (Chromium and WebKit iPhone).
 * v0.141.0: createSortable on an app table — a touch drag on the row's app button moves the row + its error row (one
 *   onOrderChange), a vertical swipe on the row body scrolls the page.
 * Firefox is not in this lane (no reliable touch emulation). Synthetic pointer events only test state machines.
 *
 *   node test/touch/touch.spec.mjs            (npm run test:touch; TOUCH_ONLY=<case substring> for a subset)
 */
import { chromium, webkit, devices } from 'playwright-core';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { cdpFor, touchDown, touchMoveTo, touchUp, touchCancel, touchDrag, pinch, doubleTap } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ORIGIN = 'http://touch.local';
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.css': 'text/css', '.png': 'image/png' };
const ONLY = process.env.TOUCH_ONLY || '';

const PAGE = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${ORIGIN}/td.css"><link rel="stylesheet" href="${ORIGIN}/test/fixtures/responsive-page.css">
<style>body{margin:0;background:var(--td-color-surface-muted)} #touch-extra{padding:16px;display:flex;gap:12px;flex-wrap:wrap}</style>
<script>
  // timer ledger (no sleeps in the race checks): every setTimeout gets a sequence number and a state
  // pending → fired | cleared; a check waits until every timer created after a mark has settled
  (() => {
    const st = window.setTimeout.bind(window); const ct = window.clearTimeout.bind(window);
    const led = new Map(); let seq = 0;
    window.__timers = led;
    window.__timerSeq = () => seq;
    window.setTimeout = (fn, ms, ...a) => {
      const rec = { seq: ++seq, state: 'pending' };
      const id = st(() => { rec.state = 'fired'; if (typeof fn === 'function') fn(...a); }, ms);
      led.set(id, rec);
      return id;
    };
    window.clearTimeout = (id) => { const rec = led.get(id); if (rec && rec.state === 'pending') rec.state = 'cleared'; ct(id); };
  })();
</script>
<script type="module">
  import { mountResponsiveFixture } from '${ORIGIN}/test/fixtures/responsive-page.js';
  const extra = document.getElementById('touch-extra');
  extra.innerHTML = '<button type="button" class="td-btn td-btn--primary" id="t-primary"><span class="td-btn__label">Lưu</span></button>'
    + '<button type="button" class="td-btn td-btn--ghost" id="t-ghost"><span class="td-btn__label">Bỏ qua</span></button>'
    + '<button type="button" class="td-btn td-btn--plain" id="t-plain"><span class="td-btn__label">Gợi ý lại</span></button>'
    + '<td-action-button id="t-action" action="edit"></td-action-button>'
    // v0.88.0: td-rich-text toolbar buttons (.td-btn--action: hover gate + pressed state)
    + '<td-rich-text id="t-rt" label="Bình luận" value="&lt;p&gt;x&lt;/p&gt;"></td-rich-text>';
  await import('${ORIGIN}/src/form/td-action-button.js');
  await import('${ORIGIN}/src/form/td-rich-text.js');
  const { openers } = mountResponsiveFixture(document.getElementById('root'));
  window.__openers = openers;
  window.__ready = true;
</script></head><body><div id="touch-extra"></div><main id="root"></main></body></html>`;

const failures = [];
const notes = [];
let checks = 0;
let cases = 0;

async function launchOptions(name, launcher) {
  if (existsSync(launcher.executablePath())) return {};
  const env = { webkit: process.env.TD_WEBKIT_PATH }[name];
  if (env) return { executablePath: env };
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const rel = { webkit: 'pw_run.sh' }[name];
  if (!rel || !existsSync(cache)) return {};
  const dirs = (await readdir(cache)).filter((d) => d.startsWith(`${name}-`)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const d of dirs) {
    const exe = join(cache, d, rel);
    if (existsSync(exe)) { notes.push(`${name}: using cached build ${d}`); return { executablePath: exe }; }
  }
  return {};
}

const tdCss = await readFile(join(ROOT, 'td.css'), 'utf8');

async function newPage(browser, contextOptions) {
  const context = await browser.newContext(contextOptions);
  await context.route(`${ORIGIN}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html', body: PAGE });
    if (url.pathname === '/td.css') return route.fulfill({ status: 200, contentType: 'text/css', body: tdCss });
    if (/^\/(src|test\/fixtures)\//.test(url.pathname) && !url.pathname.includes('..')) {
      const ext = url.pathname.slice(url.pathname.lastIndexOf('.'));
      try {
        return route.fulfill({ status: 200, contentType: MIME[ext] || 'application/octet-stream', body: await readFile(join(ROOT, url.pathname)) });
      } catch { /* 404 below */ }
    }
    return route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(Number(process.env.TOUCH_TIMEOUT) || 8000); // TOUCH_TIMEOUT: only for a heavily loaded machine
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
  return { context, page, errors };
}

async function load(page) {
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => window.__ready === true);
  await frames(page, 2);
}

/** n animation frames in the page (a real rendering signal) */
const frames = (page, n = 2) => page.evaluate((k) => new Promise((r) => { const f = (i) => (i ? requestAnimationFrame(() => f(i - 1)) : r()); f(k); }), n);

/** mark the timer ledger; `timersSettled(page, mark)` waits until every timer created after it fired or was cleared */
const markTimers = (page) => page.evaluate(() => window.__timerSeq());
const timersSettled = (page, mark) => page.waitForFunction(
  (m) => [...window.__timers.values()].every((r) => r.seq <= m || r.state !== 'pending'), mark, { polling: 'raf', timeout: 5000 });

/** run one case; a throw or a false check is a failure */
async function it(tag, name, fn) {
  if (ONLY && !`${tag} ${name}`.includes(ONLY)) return;
  cases += 1;
  try {
    await fn();
  } catch (e) {
    failures.push(`${tag} ${name}: ${String(e && e.message).split('\n')[0]}`);
  }
}
function expect(cond, msg) {
  checks += 1;
  if (!cond) throw new Error(msg);
}

/** centre of the first element matching `sel` (scrolled into view) */
async function centre(page, sel) {
  const loc = page.locator(sel).first();
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  if (!b) throw new Error(`no box for ${sel}`);
  return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), bb: b };
}


/** a token resolved in the page (a probe element's computed colour) */
const tokenColour = (page, token) => page.evaluate((t) => {
  const p = document.createElement('span');
  p.style.setProperty('background-color', t.startsWith('--') ? `var(${t})` : t); // a token, or (v0.79.0) a literal colour
  document.body.append(p);
  const c = getComputedStyle(p).backgroundColor;
  p.remove();
  return c;
}, token);

/* ------------------------------------------------------------------ the 8 control types (A3 / A4) */

/** v0.96.1: #g-icon with two groups (the first one a one-letter label: the narrowest filter button), popup open */
async function iconFilterOpen(page) {
  await page.evaluate(() => {
    document.querySelector('#g-icon').groups = [
      { key: 'a', label: 'A', icons: ['trash', 'home'] },
      { key: 'b', label: 'Điều hướng', icons: ['search', 'settings'] },
    ];
  });
  await page.tap('#g-icon .td-icon-picker__trigger');
  await page.locator('.td-icon-picker-panel[data-state="open"] .td-icon-picker-panel__filter').first().waitFor();
  await settle(page, '.td-icon-picker-panel');
}

const PRESS_TYPES = [
  { name: 'button', sel: '#t-primary', token: '--td-btn-primary-pressed' },
  { name: 'ghost', sel: '#t-ghost', token: '--td-btn-ghost-pressed' },
  // v0.69.0 plain: no fill in any state — its pressed look is the LABEL colour (the ghost hover tokens), so `prop: 'color'`
  { name: 'plain', sel: '#t-plain', token: '--td-btn-ghost-hover-fg', prop: 'color' },
  { name: 'action', sel: '#t-action .td-btn--action', token: '--td-action-btn-standard-pressed-bg' },
  // v0.88.0: a td-rich-text toolbar button (a tap toggles the mark: aria-pressed, same state after the tap away)
  { name: 'rich-text tool', sel: '#t-rt .td-rich-text__tool[data-feature="italic"]', token: '--td-action-btn-standard-pressed-bg' },
  { name: 'tab', sel: '#rsp-tabs .td-tabs__tab[aria-selected="true"]', token: '--td-color-pressed' },
  { name: 'page', sel: 'td-pagination .td-pagination__nav:not([aria-disabled="true"])', token: '--td-color-pressed' },
  // v0.37.0 review ISSUE-5: td-table row selection — the row checkbox and the "select all on this page" chip (card mode at 390)
  { name: 'row select', sel: '#rsp-table-density .td-table__select', token: '--td-color-pressed' },
  { name: 'select all chip', sel: '#rsp-table-density .td-table__select-all', token: '--td-color-pressed' },
  { name: 'tree row', sel: '#g-tree .td-tree__row', token: '--td-option-pressed-bg' },
  // v0.57.0: td-table tree toggle (a tap opens / closes the branch — pressed only)
  { name: 'table tree toggle', sel: '#rsp-table-tree .td-table__tree-toggle', token: '--td-color-pressed', noTap: true },
  // v0.45.0: a clickable td-steps step (navigation="back") and a td-timeline details summary
  { name: 'step', sel: '#rsp-steps button.td-steps__step', token: '--td-color-pressed' },
  { name: 'timeline summary', sel: '#rsp-timeline .td-timeline__summary', token: '--td-color-pressed' },
  { name: 'option', sel: '.td-dropdown__menu[data-state="open"] .td-dropdown__option', token: '--td-option-pressed-bg',
    open: async (page) => { await page.tap('#g-dd .td-dropdown__trigger'); await page.locator('.td-dropdown__menu[data-state="open"] .td-dropdown__option').first().waitFor(); } },
  // v0.86.0: the "Thử lại" button of a failed `load` (a tap retries and removes it — pressed only)
  { name: 'dropdown retry', sel: '.td-dropdown__menu[data-state="open"] .td-dropdown__retry', token: '--td-option-pressed-bg', noTap: true,
    open: async (page) => { await page.evaluate(() => { const d = document.createElement('td-dropdown'); d.id = 'g-dd-load'; d.setAttribute('aria-label', 'Tải'); document.body.prepend(d); window.scrollTo(0, 0); d.load = () => Promise.reject(new Error('x')); d.open(); }); await page.locator('.td-dropdown__menu[data-state="open"] .td-dropdown__retry').waitFor(); } },
  // the card's media opener is the innermost control under the finger: its ::after tints the image
  { name: 'picker card', sel: '.td-media-picker__card .td-media-grid__open', token: '--td-color-pressed', pseudo: '::after',
    open: async (page) => { await page.evaluate(() => { window.__openers.picker(); }); await page.locator('.td-media-picker__card').first().waitFor(); await settle(page, '.td-media-picker'); } },
  // v0.74.0: an album card — the pressed state is on the button, the tint is the ::after of its cover (`look`); a tap enters the album
  { name: 'picker collection', sel: '.td-media-picker__coll', look: '.td-media-picker__coll .td-media-picker__coll-cover', token: '--td-color-pressed', pseudo: '::after',
    open: async (page) => { await page.evaluate(() => { window.__openers.pickerCollections(); }); await page.locator('.td-media-picker__coll').first().waitFor(); await settle(page, '.td-media-picker'); } },
  // v0.36.2 review ISSUE-1: tap-to-act surfaces (a tap opens the file picker / dismisses) — pressed only (noTap)
  // the zone's top padding (its centre holds the browse button, a control of its own)
  { name: 'dropzone', sel: 'td-dropzone .td-dropzone__zone', token: '--td-dropzone-bg-pressed', noTap: true, top: true },
  // v0.43.0: td-media-gallery tile button (Gỡ — pressed only: a tap removes the image); v0.81.0: the red round X, pressed = the danger hover fill
  { name: 'gallery button', sel: '#rsp-gallery .td-media-gallery__remove', token: '--td-solid-danger-hover', noTap: true },
  // v0.81.0: the dark round tool chips (handle / Mô tả) over the picture — pressed = rgb(0 0 0 / 80%)
  { name: 'gallery tool', sel: '#rsp-gallery .td-media-gallery__edit', token: 'rgb(0 0 0 / 80%)', noTap: true },
  // v0.79.0: td-media-field corner tools (X = the pressed danger token, crop icon = a deeper black) — pressed only (a tap removes / opens the cropper)
  { name: 'media-field remove', sel: 'td-media-field[name="og"] .td-media-field__remove', token: '--td-btn-danger-pressed', noTap: true },
  { name: 'media-field crop', sel: 'td-media-field[name="og"] .td-media-field__crop-btn', token: 'rgb(0 0 0 / 75%)', noTap: true },
  { name: 'toast', sel: '.td-toast--error', token: '--td-toast-error-pressed-bg', noTap: true,
    open: async (page) => { await page.evaluate(() => window.__openers.toast()); await page.locator('.td-toast--error[data-state="open"]').waitFor(); await settle(page, '.td-toast--error'); } },
  // v0.46.0: td-diff <summary> (native <details>: a tap toggles it — pressed only)
  { name: 'diff summary', sel: '#rsp-diff .td-diff__json > .td-diff__summary', token: '--td-color-pressed', noTap: true },
  // v0.94.0: td-icon-picker — the trigger (a tap opens the popup; the tap away closes it) and a grid cell (a tap picks
  // and closes the popup — pressed only)
  { name: 'icon-picker trigger', sel: '#g-icon .td-icon-picker__trigger', token: '--td-color-pressed' },
  { name: 'icon-picker cell', sel: '.td-icon-picker-panel[data-state="open"] [data-group="all"] .td-icon-picker-panel__cell:not([aria-selected="true"])',
    token: '--td-option-pressed-bg', noTap: true,
    open: async (page) => { await page.tap('#g-icon .td-icon-picker__trigger'); await page.locator('.td-icon-picker-panel[data-state="open"] .td-icon-picker-panel__cell').first().waitFor(); await settle(page, '.td-icon-picker-panel'); } },
  // v0.96.1: a group filter button of the popup (groups set on the picker; a tap filters — pressed only here, the tap is a
  // case of its own in chromiumSemantics)
  { name: 'icon-picker filter', sel: '.td-icon-picker-panel[data-state="open"] .td-icon-picker-panel__filter[aria-pressed="false"]',
    token: '--td-color-pressed', noTap: true, open: (page) => iconFilterOpen(page) },
  // v0.95.0 td-selection-bar (CHANGELOG v0.95.0): 3 selected across the two grouped grids → the bar shows; ×,
  // an action and "…" (6 actions overflow at 390) take the ghost pressed fill, the danger action its own pressed fill (the
  // site hides 3 actions by permission so it stays in the tray). Pressed only: a tap clears / acts (auto-clear) / opens the menu.
  { name: 'selection-bar ×', sel: '#rsp-selbar .td-selection-bar__clear', token: '--td-btn-ghost-pressed', noTap: true, open: (page) => selBarOpen(page) },
  { name: 'selection-bar action', sel: '#rsp-selbar .td-selection-bar__action:not(.td-selection-bar__action--danger)', token: '--td-btn-ghost-pressed', noTap: true, open: (page) => selBarOpen(page) },
  { name: 'selection-bar "…"', sel: '#rsp-selbar .td-selection-bar__more', token: '--td-btn-ghost-pressed', noTap: true, open: (page) => selBarOpen(page) },
  { name: 'selection-bar danger', sel: '#rsp-selbar .td-selection-bar__action--danger', token: '--td-selection-bar-danger-pressed-bg', noTap: true, open: (page) => selBarOpen(page, true) },
  // v0.95.0 .td-card (CHANGELOG v0.95.0): the whole-card link — pressed = the --td-color-pressed layer over the image
  // (the ::after of .td-card__media); a tap follows the link (an in-page hash)
  { name: 'card', sel: '#rsp-card-link', look: '#rsp-card-link .td-card__media', token: '--td-color-pressed', pseudo: '::after' },
];

/** v0.95.0: select a1, a2 (grid A) + b1 (grid B) of the `rsp-lib` group; `danger` → the site hides 3 actions so the danger one fits. */
async function selBarOpen(page, danger = false) {
  await page.evaluate((d) => {
    if (d) for (const a of ['album', 'share', 'move']) document.querySelector(`#rsp-selbar [data-td-action="${a}"]`).hidden = true;
    document.getElementById('rsp-sel-a').select(['a1', 'a2'], { emit: true });
    document.getElementById('rsp-sel-b').select(['b1'], { emit: true });
  }, danger);
  await page.waitForFunction((d) => {
    const bar = document.getElementById('rsp-selbar');
    if (!bar || bar.hasAttribute('data-empty') || bar.count !== 3) return false;
    const more = bar.querySelector('.td-selection-bar__more');
    const dz = bar.querySelector('.td-selection-bar__action--danger');
    return d ? !dz.hasAttribute('data-td-overflow') && more.hidden : !more.hidden;
  }, danger, { polling: 'raf', timeout: 4000 });
  await settle(page, '#rsp-selbar');
}

/**
 * The control-type matrix (A3 hover not sticky, A4 pressed) for one engine. `input` abstracts the finger: CDP touch in
 * Chromium, synthetic touch pointer events in WebKit (state machine only, QĐ 24 — accepted for the smoke engine).
 */
async function controlMatrix(tag, page, input) {
  // A3: hover never sticks — after a tap (once the pressed state is over) the fill equals the one after tapping a
  // neutral spot (same state, the finger elsewhere)
  for (const t of PRESS_TYPES.filter((x) => x.name !== 'option' && !x.noTap)) {
    await it(tag, `hover not sticky: ${t.name}`, async () => {
      await load(page);
      if (t.open) await t.open(page);
      const pt = await centre(page, t.sel);
      if (t.name === 'picker card' || t.name === 'picker collection') { await input.down(pt); await input.cancel(); } // a tap would open the detail / the album
      else await input.tap(pt);
      await quiet(page, t.sel);
      const after = await lookOf(page, t);
      const h = await centre(page, t.name === 'picker card' || t.name === 'picker collection' ? '.td-media-picker .td-modal__title' : '#root h2');
      await input.tap(h);
      await quiet(page, t.sel);
      const away = await lookOf(page, t);
      expect(after === away, `${after} ≠ ${away} (a hover style stuck after the tap)`);
    });
  }
  await it(tag, 'hover not sticky: option (finger down + cancel leaves the resting fill)', async () => {
    await load(page);
    const t = PRESS_TYPES.find((x) => x.name === 'option');
    await t.open(page);
    await settle(page, '.td-dropdown__menu[data-state="open"]');
    const rest = await bgOf(page, t.sel);
    const pt = await centre(page, t.sel);
    await input.down(pt);
    await input.cancel();
    await quiet(page, t.sel);
    expect(await bgOf(page, t.sel) === rest, 'option fill differs from rest after the finger left');
  });

  // A4: pressed while the finger is down (data-td-pressed + the pressed token), back to rest after a cancel
  for (const t of PRESS_TYPES) {
    await it(tag, `pressed: ${t.name}`, async () => {
      await load(page);
      if (t.open) await t.open(page);
      const c = await centre(page, t.sel);
      const pt = t.top ? { x: c.x, y: Math.round(c.bb.y + 6) } : c;
      await quiet(page, t.sel);
      const rest = await lookOf(page, t);
      await input.down(pt);
      await frames(page, 2);
      const m = await pressedMatches(page, t);
      expect(m.ok, `pressed look missing: attr ${m.got.attr}, bg ${m.got.bg}${t.prop ? `, ${t.prop} ${m.got.prop}, shadow ${m.got.shadow}` : ''} (want ${m.want})`);
      await input.cancel();
      await quiet(page, t.sel);
      expect(await lookOf(page, t) === rest, 'not back to the resting fill');
    });
  }

  // v0.69.0 plain on a REAL coarse pointer (the engines suite can only switch the td.css media rule on): ≥ 44 px tall (--td-touch-min),
  // the box is still its content (no padding / border: the width follows the label), the icon / label start on the column edge,
  // the host of the element form is as wide as its button — native markup and <td-button>
  await it(tag, 'plain: coarse pointer — ≥ 44 px tall, width = content, on the column edge (native and element)', async () => {
    await load(page);
    const m = await page.evaluate(async () => {
      await import('/src/form/td-button.js');
      const col = document.createElement('div');
      col.style.setProperty('width', '300px');
      col.innerHTML = '<p>Địa chỉ bài viết trên trang web.</p>'
        + '<button type="button" class="td-btn td-btn--sm td-btn--plain" id="p-native"><span class="td-btn__label">Gợi ý lại theo tên</span></button><br>'
        + '<td-button variant="plain" size="sm" icon="rotate-cw" id="p-el">Gợi ý lại theo tên</td-button>';
      col.firstElementChild.style.setProperty('margin', '0');
      document.body.appendChild(col);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const edge = col.firstElementChild.getBoundingClientRect().left;
      const read = (b, ink) => {
        const cs = getComputedStyle(b);
        const r = b.getBoundingClientRect();
        const kids = [...b.children].filter((c) => c.getBoundingClientRect().width > 0 && getComputedStyle(c).position !== 'absolute');
        const content = kids.reduce((n, c) => n + c.getBoundingClientRect().width, 0) + parseFloat(cs.columnGap) * (kids.length - 1);
        return { minH: cs.minHeight, h: r.height, w: r.width, content, pad: cs.paddingLeft + cs.paddingRight, border: cs.borderLeftWidth + cs.borderRightWidth,
          dLeft: ink.getBoundingClientRect().left - edge, boxLeft: r.left - edge };
      };
      const nb = col.querySelector('#p-native');
      const eb = col.querySelector('#p-el .td-btn');
      const host = col.querySelector('#p-el');
      const out = { coarse: matchMedia('(pointer: coarse)').matches, native: read(nb, nb.querySelector('.td-btn__label')),
        element: read(eb, eb.querySelector('.td-btn__icon')), hostW: host.getBoundingClientRect().width, lines: 0 };
      const range = document.createRange();
      range.selectNodeContents(eb.querySelector('.td-btn__label'));
      out.lines = range.getClientRects().length;
      col.remove();
      return out;
    });
    expect(m.coarse, 'the emulated page is a coarse pointer');
    for (const k of ['native', 'element']) {
      const b = m[k];
      expect(b.minH === '44px' && b.h >= 43.5, `${k}: min-height ${b.minH}, height ${b.h}`);
      expect(b.pad === '0px0px' && b.border === '0px0px', `${k}: padding ${b.pad}, border ${b.border}`);
      expect(Math.abs(b.w - b.content) <= 0.5, `${k}: width ${b.w} vs content ${b.content}`);
      expect(Math.abs(b.dLeft) <= 0.5 && Math.abs(b.boxLeft) <= 0.5, `${k}: icon / label ${b.dLeft}, box ${b.boxLeft} from the column edge`);
    }
    expect(Math.abs(m.hostW - m.element.w) <= 0.5, `host ${m.hostW} vs button ${m.element.w}`);
    expect(m.lines === 1, `the element label broke into ${m.lines} lines`);
  });

  // ISSUE-1: no pressed fill on a disabled dropzone or during a drag over it
  for (const [what, setup] of [
    ['disabled', (h) => h.setAttribute('disabled', '')],
    ['dragover', (h) => h.querySelector('.td-dropzone').setAttribute('data-state', 'dragover')],
  ]) {
    await it(tag, `pressed: dropzone ${what} keeps its own fill`, async () => {
      await load(page);
      await page.evaluate((src) => { const h = document.querySelector('td-dropzone'); new Function('h', `(${src})(h)`)(h); }, setup.toString());
      const sel = 'td-dropzone .td-dropzone__zone';
      await quiet(page, sel);
      const rest = await bgOf(page, sel);
      const pt = await centre(page, sel);
      await input.down({ x: pt.x, y: pt.bb.y + 6 });
      await frames(page, 2);
      const now = await bgOf(page, sel);
      await input.cancel();
      expect(now === rest, `${what}: ${now} ≠ ${rest}`);
    });
  }

  // v0.56.0: a button of a `disabled` repeater has no pressed look (it is disabled like in a fieldset)
  await it(tag, 'pressed: disabled td-repeater button keeps its own fill', async () => {
    await load(page);
    const sel = '#rsp-rep-dis .td-repeater__btn--remove';
    await quiet(page, sel);
    const rest = await bgOf(page, sel);
    const pt = await centre(page, sel);
    await input.down(pt);
    await frames(page, 2);
    const now = await bgOf(page, sel);
    await input.cancel();
    expect(now === rest, `disabled repeater button: ${now} ≠ ${rest}`);
  });
}

/** CDP touch (Chromium) */
const cdpInput = (page, cdp) => ({
  down: (pt) => touchDown(cdp, pt),
  cancel: () => touchCancel(cdp),
  tap: (pt) => page.touchscreen.tap(pt.x, pt.y),
});

/** synthetic touch pointer events on the element under the point (WebKit; the tap itself is the real touchscreen) */
const syntheticInput = (page) => ({
  down: (pt) => page.evaluate(({ x, y }) => {
    const t = document.elementFromPoint(x, y);
    window.__synth = t;
    t.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', pointerId: 31, isPrimary: true, bubbles: true, composed: true, clientX: x, clientY: y }));
  }, pt),
  cancel: () => page.evaluate(() => {
    const t = window.__synth || document.body;
    t.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'touch', pointerId: 31, isPrimary: true, bubbles: true, composed: true }));
  }),
  tap: (pt) => page.touchscreen.tap(pt.x, pt.y),
});

/** every animation / transition under `sel` (and the element itself) is over */
async function settle(page, sel) {
  await page.evaluate((s) => Promise.all([...document.querySelectorAll(s)].flatMap((el) => el.getAnimations({ subtree: true }))
    // v0.111.0: skip looping animations (the thumbnail shimmer), their `finished` never resolves
    .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))), sel);
  await frames(page, 2);
}

/** the control is at rest: not :active, no data-td-pressed, no transition running (signals, not a sleep) */
async function quiet(page, sel) {
  await page.waitForFunction((s) => {
    const el = document.querySelector(s);
    return !!el && !el.matches(':active') && !el.hasAttribute('data-td-pressed') && !el.getAnimations().length;
  }, sel, { polling: 'raf', timeout: 4000 });
  await frames(page, 2);
}

/** computed background (colour + image; or of a pseudo-element) */
const bgOf = (page, sel, pseudo = null) => page.evaluate(([s, ps]) => {
  const cs = getComputedStyle(document.querySelector(s), ps);
  return `${cs.backgroundColor} | ${cs.backgroundImage}`;
}, [sel, pseudo]);

/**
 * What a control type looks like for the matrix: its background (colour + image), or — for a type without a fill (`prop`, v0.69.0
 * plain) — that computed property (its label colour). Always followed by the background so a wash appearing on a plain button fails.
 */
const lookOf = (page, t) => (t.prop
  ? page.evaluate(([s, p]) => { const cs = getComputedStyle(document.querySelector(s)); return `${cs[p]} | ${cs.backgroundColor} | ${cs.boxShadow}`; }, [t.sel, t.prop])
  : bgOf(page, t.look || t.sel, t.pseudo));

async function pressedMatches(page, t) {
  const want = await tokenColour(page, t.token);
  const got = await page.evaluate(([s, ps, prop, look]) => {
    const el = document.querySelector(s);
    const cs = getComputedStyle(look ? document.querySelector(look) : el, ps);
    return { attr: el.hasAttribute('data-td-pressed'), bg: cs.backgroundColor, img: cs.backgroundImage, prop: prop ? cs[prop] : null, shadow: cs.boxShadow };
  }, [t.sel, t.pseudo || null, t.prop || null, t.look || null]);
  // a type without a fill: the pressed look is `prop` (the label colour) and NOTHING else — no wash, no shadow
  if (t.prop) return { want, got, ok: got.attr && got.prop === want && got.bg === 'rgba(0, 0, 0, 0)' && got.shadow === 'none' };
  return { want, got, ok: got.attr && got.bg === want };
}

/* ------------------------------------------------------------------ (a) Chromium semantics */

/** v0.95.0 td-check-matrix mode="override" (CHANGELOG v0.95.0): two quick taps on one inherit cell =
 * two steps (inherit → grant → deny) + two `change`, never a double-tap zoom (`.td-check-matrix__tri` touch-action
 * manipulation, visualViewport.scale stays 1). Chromium semantics + WebKit iPhone smoke. */
const ovCell = '#rsp-matrix-ov tr[data-r="3"] .td-check-matrix__cell[data-col-active]';
async function ovDoubleTap(page) {
  await load(page);
  await page.evaluate(() => {
    window.__ov = [];
    document.querySelector('#rsp-matrix-ov').addEventListener('change', (e) => {
      if (e instanceof CustomEvent) window.__ov.push(e.detail.changes.map((c) => c.slice(2).join('>')).join(';'));
    });
  });
  const pt = await centre(page, ovCell);
  const st0 = await page.evaluate((s) => ({ state: document.querySelector(s).dataset.state,
    ta: getComputedStyle(document.querySelector(s).querySelector('.td-check-matrix__tri')).touchAction }), ovCell);
  expect(st0.state === 'inherit' && st0.ta === 'manipulation', `before: ${JSON.stringify(st0)}`);
  await page.touchscreen.tap(pt.x, pt.y);
  await page.touchscreen.tap(pt.x, pt.y);
  await page.waitForFunction((s) => document.querySelector(s).dataset.state === 'deny', ovCell, { timeout: 3000 }).catch(() => {});
  await frames(page, 2);
  const st = await page.evaluate((s) => ({ state: document.querySelector(s).dataset.state, changes: window.__ov,
    scale: window.visualViewport ? window.visualViewport.scale : 1 }), ovCell);
  expect(st.state === 'deny' && st.changes.join(',') === 'inherit>grant,grant>deny', `taps: ${JSON.stringify(st)}`);
  expect(Math.abs(st.scale - 1) < 0.01, `zoomed: scale ${st.scale}`);
}

async function chromiumSemantics(browser) {
  const tag = 'chromium-390';
  const { context, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const cdp = await cdpFor(page);
  const has = (sel) => page.evaluate((s) => document.querySelector(s).hasAttribute('data-td-pressed'), sel);
  try {
    await controlMatrix(tag, page, cdpInput(page, cdp));
    await chipDensity(tag, page); // v0.141.0
    await buttonDensity(tag, page); // ADR 0059

    // v0.79.0: td-media-field corner tools on a real coarse pointer
    const mfTools = async () => {
      await load(page);
      await page.evaluate(() => {
        const host = document.getElementById('touch-extra');
        const f = document.createElement('td-media-field');
        f.id = 't-mf';
        for (const [k, v] of Object.entries({ name: 'mf', label: 'Ảnh bìa', usage: '', croppable: '', 'aspect-ratio': '3/2', value: 'm1', 'preview-src': '/test/fixtures/crop-large.png' })) f.setAttribute(k, v);
        f.style.inlineSize = '320px';
        host.append(f);
        window.__mf = { changes: 0 };
        f.addEventListener('change', () => { window.__mf.changes += 1; });
      });
      await page.waitForFunction(() => { const c = document.querySelector('#t-mf .td-media-field__crop-btn'); return c && !c.hidden; }, null, { timeout: 5000 });
      await frames(page, 2);
    };
    // the area of a tool = its 44 px ::before, centred on the button
    const mfAreas = () => page.evaluate(() => {
      const one = (sel) => {
        const b = document.querySelector(sel);
        const r = b.getBoundingClientRect();
        const cs = getComputedStyle(b, '::before');
        const w = parseFloat(cs.width); const h = parseFloat(cs.height);
        const cx = r.x + r.width / 2; const cy = r.y + r.height / 2;
        return { cx, cy, w, h, left: cx - w / 2, right: cx + w / 2, top: cy - h / 2, bottom: cy + h / 2, opacity: parseFloat(getComputedStyle(b).opacity) };
      };
      return { crop: one('#t-mf .td-media-field__crop-btn'), remove: one('#t-mf .td-media-field__remove') };
    });
    await it(tag, 'media-field: the X shows without hover, each tool area ≥ 44 × 44 and the two do not overlap', async () => {
      await mfTools();
      await page.locator('#t-mf').scrollIntoViewIfNeeded();
      const a = await mfAreas();
      expect(a.crop.opacity === 1 && a.remove.opacity === 1, `tools opacity ${a.crop.opacity}/${a.remove.opacity} on a touch pointer`);
      for (const k of ['crop', 'remove']) expect(a[k].w >= 43.5 && a[k].h >= 43.5, `${k} area ${a[k].w}×${a[k].h}`);
      const overlap = a.crop.left < a.remove.right - 0.5 && a.remove.left < a.crop.right - 0.5 && a.crop.top < a.remove.bottom - 0.5 && a.remove.top < a.crop.bottom - 0.5;
      expect(!overlap, `crop and remove areas overlap: ${JSON.stringify(a)}`);
    });
    await it(tag, 'media-field: a tap at the inner edge of the remove area removes (one change), not the opener', async () => {
      await mfTools();
      await page.locator('#t-mf').scrollIntoViewIfNeeded();
      const a = await mfAreas();
      // 2 px inside the expanded area, on the side facing the crop icon (outside the 28 px circle, inside the 44 px area)
      await page.touchscreen.tap(a.remove.left + 2, a.remove.cy);
      await page.waitForFunction(() => document.getElementById('t-mf').value === '', null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ v: document.getElementById('t-mf').value, ch: window.__mf.changes, dlg: !!document.querySelector('td-media-picker, .td-crop-dialog') }));
      expect(st.v === '' && st.ch === 1 && !st.dlg, `remove edge tap: ${JSON.stringify(st)}`);
    });
    await it(tag, 'media-field: a tap at the inner edge of the crop area opens the cropper, not remove', async () => {
      await mfTools();
      await page.locator('#t-mf').scrollIntoViewIfNeeded();
      const a = await mfAreas();
      await page.touchscreen.tap(a.crop.right - 2, a.crop.cy);
      await page.locator('.td-crop-dialog').first().waitFor({ timeout: 5000 });
      const st = await page.evaluate(() => ({ v: document.getElementById('t-mf').value, ch: window.__mf.changes }));
      expect(st.v === 'm1' && st.ch === 0, `crop edge tap changed the field: ${JSON.stringify(st)}`);
    });
    await it(tag, 'media-field: a tap on the extended area below the X (over the opener) removes, one change', async () => {
      await mfTools();
      await page.locator('#t-mf').scrollIntoViewIfNeeded();
      const a = await mfAreas();
      await page.touchscreen.tap(a.remove.cx, a.remove.bottom - 2);
      await page.waitForFunction(() => document.getElementById('t-mf').value === '', null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ v: document.getElementById('t-mf').value, ch: window.__mf.changes }));
      expect(st.v === '' && st.ch === 1, `lower edge tap: ${JSON.stringify(st)}`);
    });
    await it(tag, 'media-field: a finger down on each tool sets data-td-pressed, a cancel clears it', async () => {
      await mfTools();
      await page.locator('#t-mf').scrollIntoViewIfNeeded();
      const a = await mfAreas();
      for (const k of ['crop', 'remove']) {
        await touchDown(cdp, { x: Math.round(a[k].cx), y: Math.round(a[k].cy) });
        await frames(page, 2);
        const on = await page.evaluate((sel) => document.querySelector(sel).hasAttribute('data-td-pressed'), `#t-mf .td-media-field__${k === 'crop' ? 'crop-btn' : 'remove'}`);
        await touchCancel(cdp);
        await frames(page, 2);
        const off = await page.evaluate((sel) => !document.querySelector(sel).hasAttribute('data-td-pressed'), `#t-mf .td-media-field__${k === 'crop' ? 'crop-btn' : 'remove'}`);
        expect(on && off, `${k}: pressed ${on}, cleared ${off}`);
      }
    });

    await it(tag, 'pressed: 6 px keeps it, 12 px clears it (touch slop 10); one holder at a time', async () => {
      await load(page);
      const pt = await centre(page, '#t-ghost');
      await touchDown(cdp, pt);
      await touchMoveTo(cdp, { x: pt.x + 6, y: pt.y });
      await frames(page, 2);
      expect(await has('#t-ghost'), 'cleared at 6 px');
      await touchMoveTo(cdp, { x: pt.x + 12, y: pt.y });
      await frames(page, 2);
      expect(!(await has('#t-ghost')), 'kept at 12 px');
      await touchUp(cdp);
      const p2 = await centre(page, '#t-primary');
      await touchDown(cdp, pt);
      await touchUp(cdp);
      await touchDown(cdp, p2);
      await frames(page, 1);
      const holders = await page.evaluate(() => [...document.querySelectorAll('[data-td-pressed]')].map((e) => e.id));
      expect(holders.length === 1 && holders[0] === 't-primary', `holders: ${holders.join(',')}`);
      await touchUp(cdp);
    });

    await it(tag, 'a mouse press does not set data-td-pressed (native :active only)', async () => {
      await load(page);
      const pt = await centre(page, '#t-primary');
      await page.mouse.move(pt.x, pt.y);
      await page.mouse.down();
      const attr = await has('#t-primary');
      await page.mouse.up();
      expect(!attr, 'mouse press set the attribute');
    });

    await it(tag, 'a tap acts once: button click, tab change, page change, option pick', async () => {
      await load(page);
      await page.evaluate(() => {
        const c = { click: 0, tab: 0, page: 0, change: 0 };
        document.querySelector('#t-primary').addEventListener('click', () => { c.click += 1; });
        document.querySelector('#rsp-tabs').addEventListener('tab-change', () => { c.tab += 1; });
        document.querySelector('td-pagination').addEventListener('page-change', () => { c.page += 1; });
        document.querySelector('#g-dd').addEventListener('change', () => { c.change += 1; });
        window.__counts = c;
      });
      const tap = async (sel) => { const p = await centre(page, sel); await page.touchscreen.tap(p.x, p.y); await frames(page, 2); };
      await tap('#t-primary');
      await tap('#rsp-tabs .td-tabs__tab:not([aria-selected="true"])');
      await tap('td-pagination .td-pagination__nav:not([aria-disabled="true"])');
      await tap('#g-dd .td-dropdown__trigger');
      await page.locator('.td-dropdown__menu[data-state="open"] .td-dropdown__option').first().waitFor();
      await settle(page, '.td-dropdown__menu[data-state="open"]');
      await tap('.td-dropdown__menu[data-state="open"] .td-dropdown__option');
      const c = await page.evaluate(() => window.__counts);
      expect(c.click === 1 && c.tab === 1 && c.page === 1 && c.change === 1, `counts ${JSON.stringify(c)}`);
    });

    await it(tag, 'tooltip: a tap never opens it', async () => {
      await load(page);
      const pt = await centre(page, '#rsp-tooltip');
      await page.touchscreen.tap(pt.x, pt.y);
      await frames(page, 4);
      expect(await page.locator('.td-tooltip[data-state="open"]').count() === 0, 'tooltip opened on a tap');
    });

    // v0.48.0 td-color-picker: the 2-D area is touch-action: none (a drag picks, the page stays); the rest of the popup
    // (presets) keeps the normal vertical scroll
    const openColor = async () => {
      await load(page);
      const pt = await centre(page, '#g-color .td-color__trigger');
      await page.touchscreen.tap(pt.x, pt.y);
      await page.locator('body > .td-color-panel[data-state="open"]').waitFor();
      await page.evaluate(() => {
        window.__cp = { change: 0 };
        document.querySelector('#g-color').addEventListener('change', (e) => { if (e.detail) window.__cp.change += 1; });
      });
    };
    await it(tag, 'color picker: a touch drag on the 2-D area picks a colour, the page does not scroll, one change', async () => {
      await openColor();
      const b = await page.locator('.td-color-panel__area').boundingBox();
      const v0 = await page.evaluate(() => document.querySelector('#g-color').value);
      const y0 = await page.evaluate(() => window.scrollY);
      await touchDrag(cdp, [{ x: b.x + 10, y: b.y + 10 }, { x: b.x + b.width - 10, y: b.y + b.height - 10 }], { durationMs: 200 });
      await frames(page, 3);
      const st = await page.evaluate(() => ({ v: document.querySelector('#g-color').value, y: window.scrollY, c: window.__cp.change,
        open: !!document.querySelector('body > .td-color-panel') }));
      expect(st.v !== v0 && /^#[0-9a-f]{6}$/.test(st.v), `value ${v0} → ${st.v}`);
      expect(st.y === y0, `page scrolled ${y0} → ${st.y}`);
      expect(st.c === 1, `${st.c} change events`);
      expect(st.open, 'the popup closed on a drag');
    });
    await it(tag, 'color picker: a vertical swipe starting on the presets pans natively (the popup scrolls, nothing picked)', async () => {
      await openColor();
      // a short popup (forced through CSSOM) that has to scroll; its scroll is contained (overscroll-behavior), the page stays
      const top0 = await page.evaluate(() => {
        const p = document.querySelector('body > .td-color-panel');
        p.style.setProperty('max-block-size', '140px');
        p.scrollTop = document.querySelector('.td-color-panel__presets').offsetTop - 8;
        return p.scrollTop;
      });
      await frames(page, 2);
      const ta = await page.evaluate(() => getComputedStyle(document.querySelector('.td-color-panel__preset')).touchAction);
      const b = await page.locator('.td-color-panel__preset').first().boundingBox();
      const x = b.x + b.width / 2;
      await touchDrag(cdp, [{ x, y: b.y + 4 }, { x, y: b.y + 100 }], { durationMs: 200 });
      await frames(page, 4);
      const top1 = await page.evaluate(() => document.querySelector('body > .td-color-panel').scrollTop);
      expect(ta === 'auto', `preset touch-action ${ta}`);
      expect(top1 < top0, `the popup did not scroll (${top0} → ${top1})`);
      expect(await page.evaluate(() => window.__cp.change) === 0, 'a swipe picked a preset');
    });

    await it(tag, 'dropdown (v0.140.0): a vertical swipe on a grouped list scrolls it, picks nothing, never re-places the menu, page still', async () => {
      await load(page);
      await page.evaluate(() => {
        const d = document.createElement('td-dropdown');
        d.id = 't-dd-groups';
        d.setAttribute('aria-label', 'Font');
        d.setAttribute('search', '');
        d.groups = [{ key: 'page', label: '' }, { key: 'serif', label: 'Serif' }, { key: 'sans', label: 'Sans serif' }];
        const opts = [{ value: '_page', label: 'Mặc định trang', group: 'page' }];
        for (const g of ['serif', 'sans']) for (let i = 0; i < 10; i++) opts.push({ value: g + i, label: g + ' ' + i, group: g });
        d.options = opts;
        d.value = '_page';
        window.__ddChange = 0;
        d.addEventListener('change', () => { window.__ddChange++; });
        document.body.prepend(d);
        window.scrollTo(0, 0);
      });
      await page.tap('#t-dd-groups .td-dropdown__trigger');
      const sc = '.td-dropdown__menu[data-state="open"] .td-dropdown__scroller';
      await page.locator(sc).waitFor();
      await settle(page, '.td-dropdown__menu[data-state="open"]');
      const s0 = await page.evaluate((s) => {
        const d = document.getElementById('t-dd-groups');
        window.__ddPlace = 0;
        const orig = d._placeMenu;
        d._placeMenu = function (...a) { window.__ddPlace++; return orig.apply(this, a); };
        const el = document.querySelector(s);
        return { top: el.scrollTop, room: el.scrollHeight - el.clientHeight, y: window.scrollY, measured: d._measured };
      }, sc);
      expect(s0.measured && s0.room > 40, `not a measured scrolling list (${JSON.stringify(s0)})`);
      const b = await page.locator(sc).boundingBox();
      const x = b.x + b.width / 2;
      await touchDrag(cdp, [{ x, y: b.y + b.height - 12 }, { x, y: b.y + 12 }], { durationMs: 240 });
      await frames(page, 4);
      const s1 = await page.evaluate((s) => ({ top: document.querySelector(s)?.scrollTop ?? -1, y: window.scrollY,
        v: document.getElementById('t-dd-groups').value, c: window.__ddChange, place: window.__ddPlace,
        open: !!document.querySelector('.td-dropdown__menu[data-state="open"]') }), sc);
      await page.evaluate(() => document.getElementById('t-dd-groups')?.remove());
      expect(s1.open, 'the swipe closed the menu');
      expect(s1.top > s0.top, `the list did not scroll (${s0.top} → ${s1.top})`);
      expect(s1.y === s0.y, `page scrolled ${s0.y} → ${s1.y}`);
      expect(s1.v === '_page' && s1.c === 0, `a swipe picked ${s1.v} (${s1.c} change events)`);
      expect(s1.place === 0, `the in-menu scroll re-placed the menu ${s1.place}×`);
    });

    // A6: sortable slop
    const list = 'td-sortable[label="Thứ tự section"]';
    const handle = `${list} [data-td-sort-item] .td-sortable__handle`;
    const sortState = () => page.evaluate((s) => [...document.querySelectorAll(`${s} [data-td-sort-item]`)].map((i) => i.getAttribute('data-td-sort-state') || '-').join(','), list);
    await it(tag, 'sortable: touch 8 px does not lift; the tap still lifts (tap-to-move)', async () => {
      await load(page);
      const pt = await centre(page, handle);
      await touchDown(cdp, pt);
      await touchMoveTo(cdp, { x: pt.x, y: pt.y + 4 });
      await touchMoveTo(cdp, { x: pt.x, y: pt.y + 8 });
      await frames(page, 2);
      expect(!(await sortState()).includes('dragging'), 'dragging under the touch slop');
      await touchUp(cdp);
      await page.waitForFunction((s) => !!document.querySelector(`${s} [data-td-sort-state="lifted"]`), list, { timeout: 2000 }).catch(() => {});
      expect((await sortState()).includes('lifted'), `the tap did not lift (${await sortState()})`);
      await page.keyboard.press('Escape');
    });
    await it(tag, 'sortable: touch 14 px drags; the click after it is swallowed (no lift)', async () => {
      await load(page);
      const pt = await centre(page, handle);
      await touchDown(cdp, pt);
      await touchMoveTo(cdp, { x: pt.x, y: pt.y + 7 });
      await touchMoveTo(cdp, { x: pt.x, y: pt.y + 14 });
      await frames(page, 2);
      expect((await sortState()).includes('dragging'), `not dragging at 14 px (${await sortState()})`);
      await touchUp(cdp);
      await frames(page, 4);
      expect(!(await sortState()).includes('lifted'), 'the drag\'s click lifted the item');
    });
    await it(tag, 'sortable: mouse 5 px drags (mouse slop 4, unchanged)', async () => {
      await load(page);
      const pt = await centre(page, handle);
      await page.mouse.move(pt.x, pt.y);
      await page.mouse.down();
      await page.mouse.move(pt.x, pt.y + 5);
      await frames(page, 2);
      const s = await sortState();
      await page.mouse.up();
      expect(s.includes('dragging'), `mouse 5 px did not drag (${s})`);
    });
    await it(tag, 'sortable: a vertical swipe on the item BODY scrolls the page, never lifts', async () => {
      await load(page);
      const item = `${list} [data-td-sort-item]`;
      await page.locator(item).first().scrollIntoViewIfNeeded();
      const b = await page.locator(item).first().boundingBox();
      const y0 = await page.evaluate(() => window.scrollY);
      const pt = { x: Math.round(b.x + b.width * 0.75), y: Math.round(b.y + b.height / 2) };
      await touchDrag(cdp, [pt, { x: pt.x, y: Math.min(pt.y + 260, 830) }], { durationMs: 300 }); // finger down → page up
      await page.waitForFunction((y) => window.scrollY < y - 50, y0, { timeout: 3000 }).catch(() => {});
      const y1 = await page.evaluate(() => window.scrollY);
      const s = await sortState();
      expect(y1 < y0 - 50, `page did not scroll (${y0} → ${y1})`);
      expect(!s.includes('dragging') && !s.includes('lifted'), `item state ${s}`);
    });

    // v0.141.0: createSortable on an app table (dsuite): a touch drag on the row's app button reorders the unit (item +
    // attached error row), ONE onOrderChange; a vertical swipe on the row body scrolls the page (touch-action only on
    // the handle)
    const mountFacade = () => page.evaluate(async () => {
      const { createSortable } = await import('/src/display/td-sortable.js');
      document.getElementById('t-facade')?.remove();
      const wrap = document.createElement('div');
      wrap.id = 't-facade';
      wrap.style.setProperty('padding-bottom', '1200px'); // room to centre the table (the page ends here)
      const row = (id, err) => `<tr class="ds-offer__row" data-id="${id}"><td><button class="ds-drag" aria-label="Kéo ${id}">≡</button></td><td>Dòng ${id} — nội dung</td></tr>`
        + (err ? `<tr class="ds-offer__row-error"><td colspan="2">Lỗi ${id}</td></tr>` : '');
      wrap.innerHTML = `<table><tbody>${row('a', true)}${row('b')}${row('c')}</tbody></table>`;
      document.body.appendChild(wrap);
      window.__facade = [];
      window.__facadeInst = createSortable(wrap.querySelector('tbody'), {
        item: 'tr.ds-offer__row', attached: 'tr.ds-offer__row-error', handle: 'button.ds-drag',
        onOrderChange: (c) => window.__facade.push(`${c.item.dataset.id}:${c.from}>${c.to}:${c.source}`),
      });
    });
    const facadeSeq = () => page.evaluate(() => [...document.querySelectorAll('#t-facade tbody > tr')]
      .map((r) => (r.classList.contains('ds-offer__row-error') ? '!' : r.dataset.id)).join(''));
    await it(tag, 'createSortable sortable (v0.141.0): a touch drag on a table row handle moves the row + its error row, ONE onOrderChange', async () => {
      await load(page);
      await mountFacade();
      const from = await centre(page, '#t-facade tr[data-id="a"] .ds-drag');
      const to = await centre(page, '#t-facade tr[data-id="c"] td:nth-child(2)');
      await touchDrag(cdp, [from, { x: from.x, y: from.y + 14 }, { x: from.x, y: to.y }], { durationMs: 400 });
      await frames(page, 4);
      const seq = await facadeSeq();
      const rec = await page.evaluate(() => window.__facade);
      await page.evaluate(() => { window.__facadeInst.destroy(); document.getElementById('t-facade').remove(); });
      expect(seq === 'bca!', `order after the drag: ${seq}`);
      expect(JSON.stringify(rec) === '["a:0>2:pointer"]', `callbacks: ${JSON.stringify(rec)}`);
    });
    await it(tag, 'createSortable sortable (v0.141.0): a vertical swipe on the row body scrolls the page, never drags', async () => {
      await load(page);
      await mountFacade();
      const body = '#t-facade tr[data-id="b"] td:nth-child(2)';
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'start' }), body);
      await frames(page, 2);
      const b = await page.locator(body).boundingBox();
      const y0 = await page.evaluate(() => window.scrollY);
      const pt = { x: Math.round(b.x + b.width * 0.75), y: Math.round(b.y + b.height / 2) };
      await touchDrag(cdp, [pt, { x: pt.x, y: Math.min(pt.y + 260, 830) }], { durationMs: 300 });
      await page.waitForFunction((y) => window.scrollY < y - 50, y0, { timeout: 3000 }).catch(() => {});
      const y1 = await page.evaluate(() => window.scrollY);
      const st = await page.evaluate(() => ({ drag: !!document.querySelector('#t-facade [data-td-dragging], #t-facade [data-td-sort-state]'), rec: window.__facade.length }));
      const seq = await facadeSeq();
      await page.evaluate(() => { window.__facadeInst.destroy(); document.getElementById('t-facade').remove(); });
      expect(y0 > 100, `the page was not scrolled down first (${y0})`);
      expect(y1 < y0 - 50, `page did not scroll (${y0} → ${y1})`);
      expect(!st.drag && st.rec === 0 && seq === 'a!bc', `a swipe dragged (${JSON.stringify(st)} ${seq})`);
    });

    // v0.43.0: td-media-gallery — a touch drag on the handle reorders (one change), tap-to-move, and a
    // vertical swipe on the tile body scrolls the page (touch-action only on the handle)
    const gal = '#rsp-gallery';
    const galIds = () => page.evaluate((s) => document.querySelector(s).value.join(','), gal);
    const galChanges = () => page.evaluate((s) => {
      const g = document.querySelector(s);
      window.__galChanges = [];
      g.addEventListener('change', (e) => window.__galChanges.push(e.detail.reason));
    }, gal);
    await it(tag, 'gallery: a touch drag on the handle (past the slop) reorders, ONE change on drop', async () => {
      await load(page);
      await page.locator(`${gal} .td-media-gallery__item`).first().scrollIntoViewIfNeeded();
      await galChanges();
      const from = await centre(page, `${gal} .td-media-gallery__item:nth-child(1) .td-media-gallery__handle`);
      const to = await centre(page, `${gal} .td-media-gallery__item:nth-child(2) .td-media-gallery__media`);
      await touchDrag(cdp, [from, { x: from.x + 12, y: from.y }, to], { durationMs: 400 });
      await frames(page, 4);
      const ids = await galIds();
      expect(ids.startsWith('m2,m1'), `order after the drag: ${ids}`);
      expect(JSON.stringify(await page.evaluate(() => window.__galChanges)) === '["reorder"]', 'not exactly one change (reorder)');
    });
    // v0.81.0 (E): the usage fields are collapsed — a tap on the picture or on Mô tả opens one tile at a time; a horizontal
    // touch drag on the picture never reorders (touch / pen drag only by the handle)
    await it(tag, 'gallery: a tap on the picture / Mô tả opens a tile (one at a time); a horizontal touch drag on the picture does not reorder', async () => {
      await load(page);
      await page.locator(`${gal} .td-media-gallery__item`).first().scrollIntoViewIfNeeded();
      const open = () => page.evaluate((s) => [...document.querySelectorAll(`${s} .td-media-gallery__item`)].slice(0, 3)
        .map((li) => (li.hasAttribute('data-td-open') ? 'o' : '-')).join(''), gal);
      expect(await open() === '---', `initially ${await open()}`);
      const m1 = await centre(page, `${gal} .td-media-gallery__item:nth-child(1) .td-media-gallery__media`);
      await page.touchscreen.tap(m1.x, m1.y);
      await frames(page, 2);
      expect(await open() === 'o--', `after a tap on the picture: ${await open()}`);
      const e2 = await centre(page, `${gal} .td-media-gallery__item:nth-child(2) .td-media-gallery__edit`);
      await page.touchscreen.tap(e2.x, e2.y);
      await frames(page, 2);
      expect(await open() === '-o-', `after a tap on Mô tả of tile 2: ${await open()}`);
      await galChanges();
      const from = await centre(page, `${gal} .td-media-gallery__item:nth-child(1) .td-media-gallery__media`);
      const to = await centre(page, `${gal} .td-media-gallery__item:nth-child(2) .td-media-gallery__media`);
      await touchDrag(cdp, [from, { x: from.x + 12, y: from.y }, to], { durationMs: 400 });
      await frames(page, 4);
      expect((await galIds()).startsWith('m1,m2'), `order after a touch drag on the picture: ${await galIds()}`);
      expect(JSON.stringify(await page.evaluate(() => window.__galChanges)) === '[]', 'a change was fired');
    });
    await it(tag, 'gallery: tap a handle, tap another handle → moved there (tap-to-move)', async () => {
      await load(page);
      await page.locator(`${gal} .td-media-gallery__item`).first().scrollIntoViewIfNeeded();
      const a = await centre(page, `${gal} .td-media-gallery__item:nth-child(3) .td-media-gallery__handle`);
      await page.touchscreen.tap(a.x, a.y);
      await frames(page, 2);
      const b = await centre(page, `${gal} .td-media-gallery__item:nth-child(1) .td-media-gallery__handle`);
      await page.touchscreen.tap(b.x, b.y);
      await frames(page, 2);
      expect((await galIds()).startsWith('m3,m1,m2'), `order: ${await galIds()}`);
    });
    await it(tag, 'gallery: a vertical swipe on the tile image scrolls the page, never lifts', async () => {
      await load(page);
      const media = `${gal} .td-media-gallery__item:nth-child(1) .td-media-gallery__media`;
      await page.locator(media).scrollIntoViewIfNeeded();
      const b = await page.locator(media).boundingBox();
      const y0 = await page.evaluate(() => window.scrollY);
      const pt = { x: Math.round(b.x + b.width * 0.3), y: Math.round(b.y + b.height * 0.6) };
      await touchDrag(cdp, [pt, { x: pt.x, y: Math.min(pt.y + 260, 830) }], { durationMs: 300 });
      await page.waitForFunction((y) => window.scrollY < y - 50, y0, { timeout: 3000 }).catch(() => {});
      const y1 = await page.evaluate(() => window.scrollY);
      const st = await page.evaluate((s) => [...document.querySelectorAll(`${s} [data-td-sort-state]`)].length, gal);
      expect(y1 < y0 - 50, `page did not scroll (${y0} → ${y1})`);
      expect(st === 0, 'a tile lifted / dragged');
    });

    // v0.49.0 td-choice-group + number stepper
    await it(tag, 'choice: a tap selects at once (one input + change), pressed while the finger is down, hover not sticky', async () => {
      await load(page);
      const sel = '#rsp-choice .td-choice__option[data-td-value="128"]';
      await page.evaluate(() => { window.__cg = []; const el = document.querySelector('#rsp-choice'); for (const t of ['input', 'change']) el.addEventListener(t, (e) => window.__cg.push(`${t}:${e.detail.value}`)); });
      const pt = await centre(page, sel);
      const face = `${sel} .td-choice__face`;
      const rest = await bgOf(page, face);
      await touchDown(cdp, pt);
      await frames(page, 2);
      const pressed = await page.evaluate(([s, f]) => ({ attr: document.querySelector(s).hasAttribute('data-td-pressed'), img: getComputedStyle(document.querySelector(f)).backgroundImage }), [sel, face]);
      const want = await tokenColour(page, '--td-color-pressed');
      expect(pressed.attr && pressed.img.includes(want), `pressed look missing: ${JSON.stringify(pressed)} (want ${want})`);
      await touchUp(cdp);
      await page.waitForFunction(() => document.querySelector('#rsp-choice').value === '128', null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ value: document.querySelector('#rsp-choice').value, log: window.__cg.join(',') }));
      expect(st.value === '128' && st.log === 'input:128,change:128', `tap: ${JSON.stringify(st)}`);
      await quiet(page, sel);
      const h = await centre(page, '#root h2');
      await page.touchscreen.tap(h.x, h.y);
      await quiet(page, sel);
      const unchecked = '#rsp-choice .td-choice__option[data-td-value="512"] .td-choice__face';
      expect(rest.split(' | ')[1] === 'none' && (await bgOf(page, unchecked)).split(' | ')[1] === 'none', 'a pressed / hover layer stuck after the tap');
    });
    // segmented columns="N": on a coarse pointer a narrow container scrolls INSIDE the grid (tracks ≥ 44 px), the radios stay
    // the single Tab stop (the rail is tabindex -1), the focused cell is revealed, the page does not move sideways
    await it(tag, 'choice columns="6" in a narrow box: tracks ≥ 44 px, the grid scrolls inside, tabindex -1, a tap selects, no page overflow', async () => {
      await load(page);
      const st = await page.evaluate(async () => {
        const w = document.createElement('div');
        w.style.cssText = 'inline-size:200px';
        const c = document.createElement('td-choice-group');
        c.id = 'rsp-cols'; c.setAttribute('name', 'cols'); c.setAttribute('aria-label', 'Biểu tượng'); c.setAttribute('variant', 'segmented'); c.setAttribute('columns', '6');
        w.append(c);
        document.querySelector('#rsp-choice').before(w);
        c.options = Array.from({ length: 12 }, (_, i) => ({ value: 'v' + i, label: 'Mục dài ' + (i + 1) }));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        c.scrollIntoView({ block: 'center' });
        const rail = c.querySelector('.td-choice__options');
        return { coarse: matchMedia('(pointer: coarse)').matches, tab: rail.getAttribute('tabindex'), layout: rail.hasAttribute('data-layout'),
          tracks: getComputedStyle(rail).gridTemplateColumns.split(' ').length,
          sizes: [...c.querySelectorAll('.td-choice__face')].map((f) => { const r = f.getBoundingClientRect(); return [r.width, r.height]; }),
          scrolls: rail.scrollWidth > rail.clientWidth, sx: window.scrollX, over: document.documentElement.scrollWidth > window.innerWidth };
      });
      expect(st.coarse && st.tab === '-1' && !st.layout && st.tracks === 6 && st.scrolls && !st.over && st.sx === 0, `grid ${JSON.stringify({ ...st, sizes: undefined })}`);
      expect(st.sizes.every(([w, h]) => w >= 43.5 && h >= 43.5), `cells ${JSON.stringify(st.sizes)}`);
      const sel = '#rsp-cols .td-choice__option[data-td-value="v1"]';
      const pt = await centre(page, sel);
      await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction(() => document.querySelector('#rsp-cols').value === 'v1', null, { timeout: 3000 }).catch(() => {});
      const after = await page.evaluate(() => ({ value: document.querySelector('#rsp-cols').value, sx: window.scrollX }));
      // keyboard: focus the checked radio, walk to an off-screen cell — it is revealed inside the grid's visible box
      const kb = await page.evaluate(async () => {
        const c = document.querySelector('#rsp-cols');
        c.querySelector('input.td-choice__input:checked').focus();
        return { tab: c.querySelector('.td-choice__options').getAttribute('tabindex') };
      });
      for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowRight');
      const vis = await page.evaluate(() => {
        const c = document.querySelector('#rsp-cols');
        const rail = c.querySelector('.td-choice__options').getBoundingClientRect();
        const f = document.activeElement.parentElement.querySelector('.td-choice__face').getBoundingClientRect();
        return { value: document.activeElement.value, inside: f.left >= rail.left - 0.5 && f.right <= rail.right + 0.5, sx: window.scrollX };
      });
      expect(kb.tab === '-1' && vis.value === 'v10' && vis.inside && vis.sx === 0, `keyboard ${JSON.stringify({ kb, vis })}`);
      expect(after.value === 'v1' && after.sx === 0, `tap ${JSON.stringify(after)}`);
    });
    // v0.87.0: variant="tiles" shares the option press / hover-gate rules (mounted for this case only)
    await it(tag, 'choice tile: pressed while the finger is down, a tap selects (one change), hover not sticky', async () => {
      await load(page);
      await page.evaluate(() => {
        const c = document.createElement('td-choice-group');
        c.id = 'rsp-tiles'; c.setAttribute('name', 'kind'); c.setAttribute('aria-label', 'Biểu tượng'); c.setAttribute('variant', 'tiles');
        document.querySelector('#rsp-choice').before(c);
        c.options = [{ value: 'star', label: 'Nổi bật', icon: 'star' }, { value: 'price', label: 'Giảm giá', icon: 'price' }];
        window.__tl = [];
        c.addEventListener('change', (e) => window.__tl.push(e.detail.value));
      });
      const sel = '#rsp-tiles .td-choice__option[data-td-value="price"]';
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
      await frames(page, 2);
      const pt = await centre(page, sel);
      await touchDown(cdp, pt);
      await frames(page, 2);
      const face = `${sel} .td-choice__face`;
      const pressed = await page.evaluate(([s, f]) => ({ attr: document.querySelector(s).hasAttribute('data-td-pressed'), img: getComputedStyle(document.querySelector(f)).backgroundImage }), [sel, face]);
      const want = await tokenColour(page, '--td-color-pressed');
      expect(pressed.attr && pressed.img.includes(want), `tile pressed look missing: ${JSON.stringify(pressed)} (want ${want})`);
      await touchUp(cdp);
      await page.waitForFunction(() => document.querySelector('#rsp-tiles').value === 'price', null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ value: document.querySelector('#rsp-tiles').value, log: window.__tl.join(',') }));
      expect(st.value === 'price' && st.log === 'price', `tile tap: ${JSON.stringify(st)}`);
      await quiet(page, sel);
      const other = '#rsp-tiles .td-choice__option[data-td-value="star"] .td-choice__face';
      expect((await bgOf(page, other)).split(' | ')[1] === 'none', 'a pressed / hover layer stuck on the other tile');
      await page.evaluate(() => document.querySelector('#rsp-tiles').remove());
    });
    await it(tag, 'choice: a vertical swipe starting on the options scrolls the page, selects nothing', async () => {
      await load(page);
      const sel = '#rsp-choice-long .td-choice__option';
      const pt = await centre(page, sel);
      const y0 = await page.evaluate(() => window.scrollY);
      await touchDrag(cdp, [pt, { x: pt.x, y: Math.max(pt.y - 260, 10) }], { durationMs: 300 });
      await page.waitForFunction((y) => window.scrollY > y + 50, y0, { timeout: 3000 }).catch(() => {});
      const y1 = await page.evaluate(() => window.scrollY);
      expect(y1 > y0 + 50, `page did not scroll (${y0} → ${y1})`);
      expect(await page.evaluate(() => document.querySelector('#rsp-choice-long').value) === '', 'a swipe selected an option');
    });
    await it(tag, 'stepper: five quick taps on + = +5, no zoom (touch-action manipulation), the field never takes the focus', async () => {
      await load(page);
      await page.evaluate(() => {
        const el = document.querySelector('#rsp-stepper');
        el.setAttribute('max', '20');
        window.__st = 0;
        el.addEventListener('change', () => { window.__st += 1; });
      });
      const pt = await centre(page, '#rsp-stepper .td-number__step--up');
      const ta = await page.evaluate(() => getComputedStyle(document.querySelector('#rsp-stepper .td-number__step--up')).touchAction);
      expect(ta === 'manipulation', `touch-action ${ta}`);
      for (let i = 0; i < 5; i++) await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction(() => document.querySelector('#rsp-stepper').value === '6', null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ value: document.querySelector('#rsp-stepper').value, changes: window.__st,
        scale: window.visualViewport ? window.visualViewport.scale : 1, focused: document.activeElement?.classList.contains('td-number__control') || false }));
      expect(st.value === '6' && st.changes === 5, `taps: ${JSON.stringify(st)}`);
      expect(Math.abs(st.scale - 1) < 0.01, `zoomed: scale ${st.scale}`);
      expect(!st.focused, 'a tap on + focused the field (virtual keyboard)');
    });

    // v0.55.0 affix boxes (td-input-field + td-number-input)
    await it(tag, 'affix: box ≥ 44 px + text ≥ 16 px; a tap on an affix focuses the control, a tap on a slot button does not; inputmode', async () => {
      await load(page);
      const m = await page.evaluate(() => {
        const px = (el) => parseFloat(getComputedStyle(el).fontSize);
        return ['#rsp-affix-site', '#rsp-affix-pw', '#rsp-affix-num'].map((id) => {
          const el = document.querySelector(id);
          const box = el.querySelector('.td-field__box, .td-number__box');
          const ctl = box.querySelector('input');
          const aff = box.querySelector(':scope > [class*="__affix--"]:not([class*="--slot"])');
          return { id, h: box.getBoundingClientRect().height, ctl: px(ctl), aff: aff ? px(aff) : 16, mode: ctl.getAttribute('inputmode') };
        });
      });
      for (const r of m) expect(r.h >= 44 - 0.5 && r.ctl >= 16 && r.aff >= 16, `affix box on touch: ${JSON.stringify(r)}`);
      expect(m[2].mode === 'decimal', `number inputmode ${m[2].mode}`);
      const pt = await centre(page, '#rsp-affix-site .td-field__affix--prefix');
      await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction(() => document.activeElement?.closest('#rsp-affix-site') != null, null, { timeout: 2000 }).catch(() => {});
      const f1 = await page.evaluate(() => document.activeElement === document.querySelector('#rsp-affix-site .td-field__control'));
      expect(f1, 'a tap on the prefix did not focus the control');
      await page.evaluate(() => {
        document.activeElement?.blur();
        window.__slot = 0;
        document.querySelector('#rsp-affix-pw .rsp-affix-btn').addEventListener('click', () => { window.__slot += 1; });
      });
      const b = await centre(page, '#rsp-affix-pw .rsp-affix-btn');
      await page.touchscreen.tap(b.x, b.y);
      await page.waitForFunction(() => window.__slot === 1, null, { timeout: 2000 }).catch(() => {});
      const st = await page.evaluate(() => ({ clicks: window.__slot,
        control: document.activeElement === document.querySelector('#rsp-affix-pw .td-field__control') }));
      expect(st.clicks === 1 && !st.control, `slot button tap: ${JSON.stringify(st)}`);
    });

    // v0.115.0 revealable (CHANGELOG v0.115.0, Tests "Gates"): the field is added next
    // to #rsp-affix-pw at run time (the shared responsive fixture stays as it is)
    await it(tag, 'revealable: the eye button is ≥ 44 px; a tap shows the password WITHOUT focusing the input (no virtual keyboard)', async () => {
      await load(page);
      await page.evaluate(async () => {
        const el = document.createElement('td-input-field');
        el.id = 'rsp-reveal';
        el.setAttribute('name', 'pw-reveal');
        el.setAttribute('type', 'password');
        el.setAttribute('label', 'Mật khẩu');
        el.setAttribute('revealable', '');
        el.setAttribute('value', 'abc');
        document.querySelector('#rsp-affix-pw').after(el);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        document.activeElement?.blur();
      });
      const m = await page.evaluate(() => {
        const r = document.querySelector('#rsp-reveal .td-field__reveal').getBoundingClientRect();
        return { w: r.width, h: r.height };
      });
      expect(m.w >= 44 - 0.5 && m.h >= 44 - 0.5, `reveal hit area: ${JSON.stringify(m)}`);
      const b = await centre(page, '#rsp-reveal .td-field__reveal');
      await page.touchscreen.tap(b.x, b.y);
      await page.waitForFunction(() => document.querySelector('#rsp-reveal').revealed === true, null, { timeout: 2000 }).catch(() => {});
      const st = await page.evaluate(() => {
        const el = document.querySelector('#rsp-reveal');
        const btn = el.querySelector('.td-field__reveal');
        return { revealed: el.revealed, type: el.querySelector('.td-field__control').type,
          control: document.activeElement === el.querySelector('.td-field__control'), ta: getComputedStyle(btn).touchAction };
      });
      expect(st.revealed && st.type === 'text' && !st.control, `reveal tap: ${JSON.stringify(st)}`);
      expect(st.ta === 'manipulation', `touch-action ${st.ta}`);
    });

    // v0.58.0 floating labels (r2 #5)
    await it(tag, 'floating: field ≥ 44 px + value ≥ 16 px; a tap on the resting / raised label focuses the control; a tap on the value text hits the control', async () => {
      await load(page);
      const m = await page.evaluate(() => ['#rsp-fl-empty', '#rsp-fl-value', '#rsp-fl-date', '#rsp-fl-prefix'].map((id) => {
        const el = document.querySelector(id);
        const ctl = el.querySelector('.td-field__control');
        const field = el.querySelector('.td-field__box') || ctl;
        const label = el.querySelector('.td-field > .td-field__label');
        const cs = getComputedStyle(field);
        const f = field.getBoundingClientRect();
        return { id, h: f.height, fs: parseFloat(getComputedStyle(ctl).fontSize), labelBottom: label.getBoundingClientRect().bottom,
          valueTop: f.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop), raised: getComputedStyle(label).transform !== 'none' };
      }));
      for (const r of m) {
        expect(r.h >= 44 - 0.5 && r.fs >= 16, `floating field on touch: ${JSON.stringify(r)}`);
        if (r.raised) expect(r.labelBottom <= r.valueTop - 0.5, `raised label over the value line on touch: ${JSON.stringify(r)}`);
      }
      for (const id of ['#rsp-fl-empty', '#rsp-fl-value']) {
        await page.evaluate(() => document.activeElement?.blur());
        await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), id);
        const pt = await centre(page, `${id} .td-field > .td-field__label`);
        await page.touchscreen.tap(pt.x, pt.y);
        await page.waitForFunction((s) => document.activeElement === document.querySelector(`${s} .td-field__control`), id, { timeout: 2000 }).catch(() => {});
        const ok = await page.evaluate((s) => document.activeElement === document.querySelector(`${s} .td-field__control`), id);
        expect(ok, `${id}: a tap on the label did not focus the control`);
      }
      const hit = await page.evaluate(() => {
        const el = document.querySelector('#rsp-fl-value');
        const ctl = el.querySelector('.td-field__control');
        const cs = getComputedStyle(ctl);
        const r = ctl.getBoundingClientRect();
        const y = r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) + 2;
        return [0.2, 0.5, 0.8].every((fx) => document.elementFromPoint(r.left + r.width * fx, y) === ctl);
      });
      expect(hit, 'value-line points do not hit the control on touch');
    });

    // v0.59.0 the date clear button + the "Không hạn" toggle
    await it(tag, 'date clear: ≥ 44 × 44, pressed while down, a tap clears (one change, focus on the trigger, no dialog)', async () => {
      await load(page);
      const sel = '#rsp-dtp-clear .td-dtp__clear';
      await page.evaluate((s) => {
        document.querySelector(s).scrollIntoView({ block: 'center' });
        window.__dc = 0;
        document.querySelector('#rsp-dtp-clear').addEventListener('change', () => { window.__dc += 1; });
      }, sel);
      const size = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.width, r.height]; }, sel);
      expect(size[0] >= 43.5 && size[1] >= 43.5, `clear button ${size.join('×')}`);
      const pt = await centre(page, sel);
      await touchDown(cdp, pt);
      await frames(page, 2);
      const pressed = await has(sel);
      await touchUp(cdp);
      expect(pressed, 'no pressed state while the finger is down');
      await page.waitForFunction(() => window.__dc === 1, null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ changes: window.__dc, value: document.querySelector('#rsp-dtp-clear').getValue(),
        focus: document.activeElement === document.querySelector('#rsp-dtp-clear .td-dtp__trigger'),
        dialog: !!document.querySelector('body > .td-modal:not([data-state="closing"])') }));
      expect(st.changes === 1 && st.value === '' && st.focus && !st.dialog, `clear tap: ${JSON.stringify(st)}`);
    });
    // v0.96.1 td-icon-picker group filter: every button ≥ 44 × 44 on a coarse pointer, one tap filters to that group
    await it(tag, 'icon-picker filter: buttons ≥ 44 × 44, a tap shows only that group (aria-pressed)', async () => {
      await load(page);
      await iconFilterOpen(page);
      const sizes = await page.evaluate(() => [...document.querySelectorAll('.td-icon-picker-panel__filter')]
        .map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }));
      expect(sizes.length >= 3 && sizes.every(([w, h]) => w >= 43.5 && h >= 43.5), `filter buttons ${JSON.stringify(sizes)}`);
      const sel = '.td-icon-picker-panel__filter[data-filter="a"]';
      const pt = await centre(page, sel);
      await touchDown(cdp, pt);
      await frames(page, 2);
      const pressed = await has(sel);
      await touchUp(cdp);
      expect(pressed, 'no pressed state while the finger is down');
      await page.waitForFunction((s) => document.querySelector(s)?.getAttribute('aria-pressed') === 'true', sel, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate((s) => ({
        pressed: document.querySelector(s)?.getAttribute('aria-pressed'),
        shown: [...document.querySelectorAll('.td-icon-picker-panel__group:not([hidden])')].map((g) => g.getAttribute('data-key') || g.getAttribute('data-group')),
        open: !!document.querySelector('.td-icon-picker-panel[data-state="open"]'),
        scale: window.visualViewport ? window.visualViewport.scale : 1,
      }), sel);
      expect(st.pressed === 'true' && st.shown.join(',') === 'a' && st.open && Math.abs(st.scale - 1) < 0.01, `filter tap: ${JSON.stringify(st)}`);
    });
    // v0.59.1 label-position="start": one hit box (label + control), a tap on the label changes it once
    await it(tag, 'label-position start: hit box ≥ 44 px, pressed while down on the label, a tap on the label = one change', async () => {
      await load(page);
      for (const [host, part, track] of [['#rsp-lp-head', '.td-switch__label', '.td-switch__track'], ['#rsp-lp-checkbox', '.td-checkbox__label', '.td-checkbox__mark']]) {
        const info = await page.evaluate(([h, p]) => {
          const el = document.querySelector(h);
          el.scrollIntoView({ block: 'center' });
          window.__lp = [];
          el.addEventListener('change', (e) => window.__lp.push(e.detail.checked));
          const box = el.querySelector('label').getBoundingClientRect();
          const l = el.querySelector(p).getBoundingClientRect();
          return { w: box.width, h: box.height, before: el.checked, labelLeft: l.left, boxLeft: box.left };
        }, [host, part]);
        expect(info.w >= 43.5 && info.h >= 43.5, `${host}: hit box ${info.w}×${info.h}`);
        expect(Math.abs(info.labelLeft - info.boxLeft) <= 0.6, `${host}: the label is not on the start edge of the hit box`);
        const pt = await centre(page, `${host} ${part}`);
        await touchDown(cdp, pt);
        await frames(page, 2);
        const pressed = await page.evaluate(([h, t]) => {
          const el = document.querySelector(h);
          return el.querySelector('label').matches(':active, [data-td-pressed]') && getComputedStyle(el.querySelector(t)).backgroundImage.includes('gradient');
        }, [host, track]);
        await touchUp(cdp);
        expect(pressed, `${host}: no pressed look on the control while the finger is on the label`);
        await page.waitForFunction(() => window.__lp.length === 1, null, { timeout: 3000 }).catch(() => {});
        const st = await page.evaluate((h) => ({ changes: window.__lp, checked: document.querySelector(h).checked }), host);
        expect(st.changes.length === 1 && st.checked === !info.before, `${host}: label tap ${JSON.stringify(st)} (was ${info.before})`);
      }
    });
    // v0.155.0 (K-DSU-11) td-checkbox[fit]: visual box = the site's 20 px, the activation target is NOT waived (≥ --td-touch-min)
    await it(tag, 'checkbox fit: 20 px visual box keeps a ≥ 44 px activation target, a tap 10 px outside the box toggles once', async () => {
      await load(page);
      const info = await page.evaluate(() => {
        const w = document.createElement('div');
        w.style.cssText = 'position:relative;margin:80px 100px;inline-size:20px;block-size:20px';
        w.innerHTML = '<td-checkbox fit id="rsp-fit" aria-label="Chọn"></td-checkbox>';
        document.body.append(w);
        w.scrollIntoView({ block: 'center' });
        const el = w.firstElementChild;
        window.__fit = [];
        el.addEventListener('change', (e) => window.__fit.push(e.detail.checked));
        const cs = getComputedStyle(el.querySelector('.td-checkbox'), '::before');
        const m = el.querySelector('.td-checkbox__mark').getBoundingClientRect();
        const b = w.getBoundingClientRect();
        return { before: parseFloat(cs.width), beforeH: parseFloat(cs.height), mark: m.width, x: b.left - 10, y: b.top + b.height / 2 };
      });
      expect(info.before >= 43.5 && info.beforeH >= 43.5 && Math.abs(info.mark - 20) <= 0.6, `fit: ::before ${info.before}×${info.beforeH}, mark ${info.mark}`);
      await page.touchscreen.tap(Math.round(info.x), Math.round(info.y));
      await frames(page, 2);
      const st = await page.evaluate(() => ({ changes: window.__fit, checked: document.getElementById('rsp-fit').checked }));
      expect(st.changes.length === 1 && st.checked === true, `fit: tap outside the 20 px box ${JSON.stringify(st)}`);
    });

    await it(tag, 'calendar sheet: day cells ≥ 44 × 44, ‹ › press without zoom, a day tap commits ONE change and closes, focus back on the trigger', async () => {
      await load(page);
      await page.evaluate(() => {
        const host = document.querySelector('#rsp-dtp-date') || document.querySelector('[id$="-dtp-date"]');
        window.__calHost = host;
        host.scrollIntoView({ block: 'center' });
        window.__cc = [];
        host.addEventListener('change', (e) => window.__cc.push(e.detail));
      });
      const t = await centre(page, '[id$="-dtp-date"] .td-dtp__trigger');
      await page.touchscreen.tap(t.x, t.y);
      await page.waitForSelector('.td-modal[data-state="open"] .td-cal', { timeout: 4000 });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 450)));
      const sizes = await page.evaluate(() => [...document.querySelectorAll('.td-modal[data-state="open"] .td-cal__day[data-date]')].slice(0, 14).map((c) => { const r = c.getBoundingClientRect(); return [r.width, r.height]; }));
      expect(sizes.every(([w, h]) => w >= 43.5 && h >= 43.5), `day cells ${JSON.stringify(sizes.slice(0, 3))}…`);
      const nav = await page.evaluate(() => { const n = document.querySelector('.td-modal[data-state="open"] .td-cal__nav'); const r = n.getBoundingClientRect(); return { w: r.width, h: r.height, ta: getComputedStyle(n).touchAction }; });
      expect(nav.w >= 43.5 && nav.h >= 43.5 && nav.ta === 'manipulation', `nav ${JSON.stringify(nav)}`);
      const next = await centre(page, '.td-modal[data-state="open"] .td-cal__nav[data-dir="next"]');
      await touchDown(cdp, next);
      await frames(page, 2);
      const pressed = await has('.td-modal[data-state="open"] .td-cal__nav[data-dir="next"]');
      await touchUp(cdp);
      expect(pressed, 'no pressed state on ‹ › while the finger is down');
      const day = await centre(page, '.td-modal[data-state="open"] .td-cal__day[data-date$="-20"]:not([data-outside])');
      await page.touchscreen.tap(day.x, day.y);
      await page.waitForFunction(() => !document.querySelector('.td-modal[data-state="open"]'), null, { timeout: 4000 }).catch(() => {});
      const st = await page.evaluate(() => ({ changes: window.__cc.length, focus: document.activeElement === window.__calHost.querySelector('.td-dtp__trigger'),
        dialog: !!document.querySelector('.td-modal[data-state="open"]') })); // (a sheet fading out still holds its tree)
      expect(st.changes === 1 && st.focus && !st.dialog, `day tap: ${JSON.stringify(st)}`);
    });
    await it(tag, 'datetime in two screens (v0.61.0): a day tap opens the TIME screen; a swipe on the hour wheel keeps momentum + snaps, never scrolls the page / chains, no input to focus; "Chọn" commits ONE change', async () => {
      await load(page);
      await page.evaluate(() => {
        const host = document.querySelector('#rsp-dtp-clear');
        host.scrollIntoView({ block: 'center' });
        window.__dtc = [];
        host.addEventListener('change', (e) => window.__dtc.push(e.detail));
      });
      const t = await centre(page, '#rsp-dtp-clear .td-dtp__trigger');
      await page.touchscreen.tap(t.x, t.y);
      await page.waitForSelector('.td-modal[data-state="open"] .td-cal', { timeout: 4000 });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 450)));
      const day = await centre(page, '.td-modal[data-state="open"] .td-cal__day[tabindex="0"]');
      await page.touchscreen.tap(day.x, day.y);
      await page.waitForSelector('.td-modal[data-state="open"] .td-time-step:not([hidden])', { timeout: 3000 });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 200)));
      const before = await page.evaluate(() => {
        const list = document.querySelector('.td-modal[data-state="open"] .td-dtp-wheel__list[data-part="hour"]');
        const opt = list.querySelector('[aria-selected="true"]');
        const back = document.querySelector('.td-modal[data-state="open"] [data-action="back"]').getBoundingClientRect();
        return { hour: Number(opt.dataset.value), optH: opt.getBoundingClientRect().height, ta: getComputedStyle(list).touchAction, oc: getComputedStyle(list).overscrollBehaviorY,
          back: [back.width, back.height], scrollY: window.scrollY, body: document.querySelector('.td-modal[data-state="open"] .td-modal__body').scrollTop, inputs: document.querySelectorAll('.td-modal[data-state="open"] input, .td-modal[data-state="open"] textarea').length };
      });
      expect(before.optH >= 43.5 && before.back[0] >= 43.5 && before.back[1] >= 43.5, `targets: option ${before.optH}, back ${before.back}`);
      expect(before.ta === 'pan-y' && before.oc === 'contain' && before.inputs === 0, `wheel touch-action ${before.ta}, overscroll ${before.oc}, inputs ${before.inputs}`);
      const w = await centre(page, '.td-modal[data-state="open"] .td-dtp-wheel__list[data-part="hour"]');
      await touchDrag(cdp, [{ x: w.x, y: w.y + 50 }, { x: w.x, y: w.y - 50 }], { durationMs: 200 }); // a quick upward flick INSIDE the 3-row wheel (132 px) → momentum
      await page.waitForFunction((h) => {
        const list = document.querySelector('.td-modal[data-state="open"] .td-dtp-wheel__list[data-part="hour"]');
        return Number(list.querySelector('[aria-selected="true"]').dataset.value) !== h;
      }, before.hour, { timeout: 4000 }).catch(() => {});
      await page.evaluate(() => new Promise((r) => setTimeout(r, 500)));
      const after = await page.evaluate(() => {
        const list = document.querySelector('.td-modal[data-state="open"] .td-dtp-wheel__list[data-part="hour"]');
        const o = list.querySelector('[aria-selected="true"]');
        return { hour: Number(o.dataset.value), off: Math.abs(o.offsetTop + o.offsetHeight / 2 - list.scrollTop - list.clientHeight / 2), scrollY: window.scrollY,
          body: document.querySelector('.td-modal[data-state="open"] .td-modal__body').scrollTop, changes: window.__dtc.length, input: ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName) };
      });
      expect(after.hour !== before.hour && after.off < 2, `the hour moved ${before.hour} → ${after.hour}, snapped (off ${after.off})`);
      expect(after.scrollY === before.scrollY && after.body === before.body && after.changes === 0 && !after.input, `no chaining / no change / no keyboard: ${JSON.stringify(after)}`);
      const ok = await centre(page, '.td-modal[data-state="open"] .td-modal__footer [data-action="confirm"]');
      await page.touchscreen.tap(ok.x, ok.y);
      await page.waitForFunction(() => !document.querySelector('.td-modal[data-state="open"]'), null, { timeout: 4000 }).catch(() => {});
      const fin = await page.evaluate(() => ({ changes: window.__dtc.length, open: !!document.querySelector('.td-modal[data-state="open"]') }));
      expect(fin.changes === 1 && !fin.open, `"Chọn" ${JSON.stringify(fin)}`);
    });
    await it(tag, 'range calendar (v0.61.0): day cells ≥ 44 × 44, a tap on Từ then Đến paints the band, "Không hạn" ≥ 44 px tall and a tap empties the end (aria-pressed)', async () => {
      await load(page);
      await page.evaluate(() => document.querySelector('#rsp-dtr-open').setAttribute('end', '05/10/2026'));
      const t = await centre(page, '#rsp-dtr-open .td-dtr__trigger');
      await page.touchscreen.tap(t.x, t.y);
      await page.waitForSelector('.td-dtr-panel__open-end', { state: 'attached', timeout: 4000 });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 450)));
      const sizes = await page.evaluate(() => [...document.querySelectorAll('.td-modal[data-state="open"] .td-cal__day[data-date]')].slice(0, 14).map((c) => { const r = c.getBoundingClientRect(); return [r.width, r.height]; }));
      expect(sizes.every(([w, h]) => w >= 43.5 && h >= 43.5), `range day cells ${JSON.stringify(sizes.slice(0, 3))}…`);
      const a = await centre(page, '.td-modal[data-state="open"] .td-cal__day[data-date="2026-10-06"]');
      await page.touchscreen.tap(a.x, a.y);
      const z = await centre(page, '.td-modal[data-state="open"] .td-cal__day[data-date="2026-10-09"]');
      await page.touchscreen.tap(z.x, z.y);
      const band = await page.evaluate(() => ({
        roles: ['06', '07', '08', '09'].map((d) => document.querySelector(`.td-modal[data-state="open"] .td-cal__day[data-date="2026-10-${d}"]`).getAttribute('data-range')),
        preview: document.querySelectorAll('.td-modal[data-state="open"] .td-cal__day[data-preview]').length,
      }));
      expect(band.roles.join() === 'start,in,in,end' && band.preview === 0, `tap band ${JSON.stringify(band)}`);
      const sel = '.td-dtr-panel__open-end';
      const h = await page.evaluate((s) => document.querySelector(s).getBoundingClientRect().height, sel);
      expect(h >= 43.5, `"Không hạn" ${h} px tall`);
      const pt = await centre(page, sel);
      await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction((s) => document.querySelector(s).getAttribute('aria-pressed') === 'true', sel, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate((s) => ({ pressed: document.querySelector(s).getAttribute('aria-pressed'),
        end: document.querySelector('.td-dtr-panel__tab[data-side="end"] .td-dtr-panel__tab-value').textContent }), sel);
      expect(st.pressed === 'true' && st.end === 'Không hạn', `"Không hạn" tap: ${JSON.stringify(st)}`);
      await page.evaluate(async () => { (await import('/src/feedback/td-modal.js')).TdModal.closeAll(); });
    });

    // v0.52.0 segmented (size sm, icon-only) + locked switch
    // v0.53.1: the sidebar rail (216 px, fit — inline) and the 140 px rail (stacked, overflowing on a coarse pointer)
    for (const [id, want] of [['#rsp-seg-side', 'light'], ['#rsp-seg-140', 'light']]) {
      await it(tag, `segmented ${id} (v0.53.1): every segment ≥ 44 × 44, a tap selects at once, the page does not move sideways`, async () => {
        await load(page);
        const st0 = await page.evaluate((s) => {
          const el = document.querySelector(s);
          el.scrollIntoView({ block: 'center' });
          return { sizes: [...el.querySelectorAll('.td-choice__face')].map((f) => { const r = f.getBoundingClientRect(); return [r.width, r.height]; }),
            layout: el.querySelector('.td-choice__options').getAttribute('data-layout'), sx: window.scrollX };
        }, id);
        expect(st0.sizes.every(([w, h]) => w >= 43.5 && h >= 43.5), `${id} segments ${JSON.stringify(st0.sizes)}`);
        expect(['equal', 'fit', 'stacked'].includes(st0.layout), `${id} data-layout ${st0.layout}`);
        const sel = `${id} .td-choice__option[data-td-value="${want}"]`;
        const pt = await centre(page, sel);
        await page.touchscreen.tap(pt.x, pt.y);
        await page.waitForFunction(([s, v]) => document.querySelector(s).value === v, [id, want], { timeout: 3000 }).catch(() => {});
        const st = await page.evaluate((s) => ({ value: document.querySelector(s).value, sx: window.scrollX,
          over: document.documentElement.scrollWidth > window.innerWidth }), id);
        expect(st.value === want && st.sx === st0.sx && !st.over, `${id} tap: ${JSON.stringify(st)}`);
      });
    }
    await it(tag, 'segmented sm icon-only: every segment ≥ 44 × 44, a tap selects at once (one input + change), nothing stuck', async () => {
      await load(page);
      const sizes = await page.evaluate(() => [...document.querySelectorAll('#rsp-seg-sm .td-choice__face')]
        .map((f) => { const r = f.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }));
      expect(sizes.length === 3 && sizes.every(([w, h]) => w >= 44 && h >= 44), `segments ${JSON.stringify(sizes)}`);
      await page.evaluate(() => { window.__sg = []; const el = document.querySelector('#rsp-seg-sm'); for (const t of ['input', 'change']) el.addEventListener(t, (e) => window.__sg.push(`${t}:${e.detail.value}`)); });
      const sel = '#rsp-seg-sm .td-choice__option[data-td-value="light"]';
      const pt = await centre(page, sel);
      await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction(() => document.querySelector('#rsp-seg-sm').value === 'light', null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ value: document.querySelector('#rsp-seg-sm').value, log: window.__sg.join(',') }));
      expect(st.value === 'light' && st.log === 'input:light,change:light', `tap: ${JSON.stringify(st)}`);
      await quiet(page, sel);
      expect((await bgOf(page, `${sel} .td-choice__face`)).split(' | ')[1] === 'none', 'a pressed layer stuck after the tap');
    });
    await it(tag, 'locked switch: a tap does not flip it, no change, no pressed layer while the finger is down', async () => {
      await load(page);
      await page.evaluate(() => { window.__lk = 0; document.querySelector('#rsp-tfa-locked').addEventListener('change', () => { window.__lk += 1; }); });
      const sel = '#rsp-tfa-locked .td-switch__track';
      const pt = await centre(page, sel);
      await touchDown(cdp, pt);
      await frames(page, 2);
      const img = await page.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundImage, sel);
      await touchUp(cdp);
      await frames(page, 4);
      const st = await page.evaluate(() => ({ on: document.querySelector('#rsp-tfa-locked').checked, changes: window.__lk }));
      expect(img === 'none', `pressed layer on a locked switch: ${img}`);
      expect(st.on === true && st.changes === 0, `locked tap: ${JSON.stringify(st)}`);
    });

    // v0.53.0: the account menu PANEL — segmented row in a TdMenu custom item
    await it(tag, 'menu panel: segmented segments ≥ 44 × 44, a tap selects, the panel stays open, no pressed fill on the row, a tap outside closes', async () => {
      await load(page);
      await page.evaluate(() => document.querySelector('#rsp-menu-panel').scrollIntoView({ block: 'start' }));
      const trig = await centre(page, '#rsp-menu-panel button');
      await page.touchscreen.tap(trig.x, trig.y);
      await page.waitForFunction(() => !!document.querySelector('body > .td-menu--panel td-choice-group .td-choice__face'), null, { timeout: 3000 });
      const sizes = await page.evaluate(() => [...document.querySelectorAll('body > .td-menu--panel .td-choice__face')]
        .map((f) => { const r = f.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }));
      expect(sizes.length === 3 && sizes.every(([w, h]) => w >= 44 && h >= 44), `segments ${JSON.stringify(sizes)}`);
      await page.evaluate(() => { window.__mp = []; document.querySelector('body > .td-menu--panel td-choice-group').addEventListener('change', (e) => window.__mp.push(e.detail.value)); });
      const sel = 'body > .td-menu--panel .td-choice__option[data-td-value="dark"]';
      const pt = await centre(page, sel);
      await touchDown(cdp, pt);
      await frames(page, 2);
      const rowBg = await page.evaluate(() => getComputedStyle(document.querySelector('body > .td-menu--panel .td-menu__custom[data-item="theme"]')).backgroundColor);
      await touchUp(cdp);
      await page.waitForFunction(() => window.__mp.length === 1, null, { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ log: window.__mp.join(','), open: !!document.querySelector('body > .td-menu--panel') }));
      expect(st.log === 'dark' && st.open, `tap: ${JSON.stringify(st)}`);
      expect(rowBg === 'rgba(0, 0, 0, 0)', `custom row got a pressed / hover fill: ${rowBg}`);
      await quiet(page, sel);
      expect((await bgOf(page, `${sel} .td-choice__face`)).split(' | ')[1] === 'none', 'a pressed layer stuck after the tap');
      const box = await page.evaluate(() => { const r = document.querySelector('body > .td-menu--panel').getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
      const outsideY = box.top > 80 ? Math.round(box.top / 2) : Math.round((box.bottom + page.viewportSize().height) / 2);
      await page.touchscreen.tap(8, outsideY);
      await frames(page, 2);
      expect(!(await page.evaluate(() => !!document.querySelector('body > .td-menu--panel'))), 'a tap outside did not close the panel');
    });

    // v0.118.0: a touch-first device gets the drill-down even when a flyout fits
    await it(tag, 'menu submenu: coarse pointer at 800px wide drills down in place; Back row ≥ 44px, a tap goes back; a child tap closes all', async () => {
      await load(page);
      await page.setViewportSize({ width: 800, height: 844 });
      try {
      await page.evaluate(async () => {
        const { TdMenu } = await import('/src/feedback/td-menu.js');
        window.scrollTo(0, 0);
        const b = document.createElement('button'); b.id = 'g-sub-trig'; b.textContent = 'Mở'; document.body.prepend(b);
        window.__sub = [];
        b.addEventListener('click', () => TdMenu.open(b, [
          { label: 'Sửa', onSelect() {} },
          { label: 'Chuyển sang', items: [{ label: 'Album A', onSelect: () => window.__sub.push('A') }, { label: 'Album B', onSelect() {} }] },
        ]));
      });
      await (async () => { const c = await centre(page, '#g-sub-trig'); await page.touchscreen.tap(c.x, c.y); })();
      await page.waitForSelector('body > .td-menu .td-menu__item');
      const parent = 'body > .td-menu:not(.td-menu--sub) .td-menu__item[aria-haspopup="menu"]';
      await (async () => { const c = await centre(page, parent); await page.touchscreen.tap(c.x, c.y); })();
      await page.waitForSelector('body > .td-menu--sub .td-menu__back');
      const st = await page.evaluate(() => {
        const root = document.querySelector('body > .td-menu:not(.td-menu--sub)');
        const sub = document.querySelector('body > .td-menu--sub');
        const back = sub.querySelector('.td-menu__back');
        const rr = root.getBoundingClientRect(); const sr = sub.getBoundingClientRect();
        return { drill: root.getAttribute('data-sub'), sameLeft: Math.abs(rr.left - sr.left) < 1, sameW: Math.abs(rr.width - sr.width) < 1,
          backH: back.getBoundingClientRect().height, backText: back.textContent.trim() };
      });
      expect(st.drill === 'drill' && st.sameLeft && st.sameW, `drill-down in place: ${JSON.stringify(st)}`);
      expect(st.backH >= 44, `Back row height ${st.backH}`);
      expect(st.backText.includes('Chuyển sang'), `Back row label: ${st.backText}`);
      await (async () => { const c = await centre(page, 'body > .td-menu--sub .td-menu__back'); await page.touchscreen.tap(c.x, c.y); })();
      await frames(page, 2);
      expect(await page.evaluate(() => !document.querySelector('body > .td-menu--sub') && !!document.querySelector('body > .td-menu')), 'Back tap did not return to the root');
      await (async () => { const c = await centre(page, parent); await page.touchscreen.tap(c.x, c.y); })();
      await page.waitForSelector('body > .td-menu--sub .td-menu__item:not(.td-menu__back)');
      { const c = await centre(page, 'body > .td-menu--sub .td-menu__item:not(.td-menu__back)'); await page.touchscreen.tap(c.x, c.y); }
      await frames(page, 2);
      const end = await page.evaluate(() => ({ open: !!document.querySelector('body > .td-menu'), log: window.__sub.join(',') }));
      expect(!end.open && end.log === 'A', `child tap: ${JSON.stringify(end)}`);
      } finally {
        await page.evaluate(() => document.querySelector('#g-sub-trig')?.remove());
        await page.setViewportSize({ width: 390, height: 844 });
      }
    });

    await it(tag, 'copy: two quick taps while the copy is pending = one state change', async () => {
      await load(page);
      await page.evaluate(() => {
        window.__copyStates = [];
        const btn = document.querySelector('td-copy .td-copy');
        new MutationObserver(() => {
          const s = btn.getAttribute('data-state') || 'idle';
          if (window.__copyStates[window.__copyStates.length - 1] !== s) window.__copyStates.push(s);
        }).observe(btn, { attributes: true, attributeFilter: ['data-state'] });
      });
      const pt = await centre(page, 'td-copy .td-copy');
      await page.touchscreen.tap(pt.x, pt.y);
      await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction(() => window.__copyStates.length > 0);
      await frames(page, 6);
      const states = await page.evaluate(() => window.__copyStates);
      expect(states.length === 1, `state changes: ${states.join(',')}`);
    });

    await it(tag, 'masked-value: rapid repeated taps while reveal() is pending = one reveal, one state change', async () => {
      await load(page);
      await page.evaluate(() => {
        const el = document.querySelector('td-masked-value');
        window.__reveals = 0; window.__revealedEvents = 0; window.__textStates = [];
        el.reveal = () => { window.__reveals += 1; return new Promise((r) => { window.__resolveReveal = () => r('0912 345 123'); }); };
        el.addEventListener('revealed', () => { window.__revealedEvents += 1; });
        new MutationObserver(() => {
          const st = el.querySelector('.td-masked__text')?.getAttribute('data-state') || 'masked';
          if (window.__textStates[window.__textStates.length - 1] !== st) window.__textStates.push(st);
        }).observe(el, { subtree: true, attributes: true, attributeFilter: ['data-state'] });
      });
      const pt = await centre(page, 'td-masked-value .td-masked__toggle');
      for (let i = 0; i < 3; i++) await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction(() => window.__reveals >= 1 && typeof window.__resolveReveal === 'function');
      await page.evaluate(() => window.__resolveReveal());
      await page.waitForFunction(() => document.querySelector('td-masked-value').revealed);
      await frames(page, 2);
      const r = await page.evaluate(() => [window.__reveals, window.__revealedEvents, window.__textStates.join(',')]);
      expect(r[0] === 1 && r[1] === 1 && r[2] === 'masked,revealed', `reveal() ×${r[0]}, revealed ×${r[1]}, text states ${r[2]}`); // masked → revealed once
    });

    /** wait until a value read in the page stops changing (6 frames) — a scroll / fling is over */
    const stable = (fn, arg) => page.evaluate(async ([src, a]) => {
      const f = new Function('a', `return (${src})(a)`);
      let last = f(a); let same = 0;
      for (let i = 0; i < 240 && same < 6; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        const v = f(a);
        same = v === last ? same + 1 : 0;
        last = v;
      }
      return last;
    }, [fn.toString(), arg]);

    await it(tag, 'table header (v0.137.2): a real 44px sort box, the header no taller than its tallest content (≥ 44px box) + 2 × 2px, plain and sortable labels on one centre line', async () => {
      await load(page);
      const host = '#rsp-table-scroll';
      await page.locator(host).scrollIntoViewIfNeeded();
      const m = await page.evaluate((h) => {
        const ths = [...document.querySelectorAll(`${h} .td-table__th`)];
        const sortTh = ths.find((t) => t.querySelector('.td-table__sort'));
        const plainTh = ths.find((t) => !t.querySelector('.td-table__sort, .td-table__select-all') && t.textContent.trim());
        const mid = (th) => {
          const w = document.createTreeWalker(th, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() ? 1 : 3) });
          const r = document.createRange(); r.selectNodeContents(w.nextNode());
          const b = r.getBoundingClientRect(); return (b.top + b.bottom) / 2;
        };
        const btn = sortTh.querySelector('.td-table__sort').getBoundingClientRect();
        const textH = (th) => { const r = document.createRange(); r.selectNodeContents(th); const lines = new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size; return lines * parseFloat(getComputedStyle(th).lineHeight); }; // line boxes, not glyph boxes
        const tallest = Math.max(44, ...ths.filter((t) => !t.querySelector('.td-table__sort, .td-table__select-all')).map(textH));
        return { tallest, plain: !!plainTh, btnH: btn.height, btnW: btn.width, thH: sortTh.getBoundingClientRect().height,
          d: plainTh ? Math.abs(mid(sortTh) - mid(plainTh)) : 0 };
      }, host);
      expect(m.plain, 'no plain header in the fixture');
      expect(m.btnH >= 44 && m.btnW >= 44, `sort box ${m.btnW} × ${m.btnH} (< 44)`);
      expect(m.thH <= m.tallest + 2 * 2 + 1 + 0.5, `header ${m.thH}px tall (want ≤ ${m.tallest} + 2 × 2px + border: the tallest content, not 44px + the full padding)`);
      expect(m.d <= 1, `plain / sortable label centres ${m.d}px apart`);
    });

    await it(tag, 'table: a sideways swipe starting on a sort header scrolls, never sorts', async () => {
      await load(page);
      const scroller = '#rsp-table-scroll .td-table__scroll';
      await page.locator(scroller).scrollIntoViewIfNeeded();
      await page.evaluate(() => { window.__sorts = 0; document.querySelector('#rsp-table-scroll').addEventListener('sort-change', () => { window.__sorts += 1; }); });
      const pt = await centre(page, '#rsp-table-scroll .td-table__sort');
      const x0 = await page.evaluate((s) => document.querySelector(s).scrollLeft, scroller);
      await touchDrag(cdp, [{ x: Math.min(pt.x + 150, 370), y: pt.y }, { x: 40, y: pt.y }], { durationMs: 300 });
      const x1 = await stable((s) => document.querySelector(s).scrollLeft, scroller);
      expect(x1 > x0 + 20, `table did not scroll (${x0} → ${x1})`);
      expect(await page.evaluate(() => window.__sorts) === 0, 'a swipe sorted the table');
    });

    await it(tag, 'table tree (v0.57.0): toggle is a real 44 × 44 target; a tap on the row body never opens / closes, a tap on the toggle does', async () => {
      await load(page);
      const host = '#rsp-table-tree';
      await page.locator(host).scrollIntoViewIfNeeded();
      const box = await page.evaluate((h) => {
        const r = document.querySelector(`${h} .td-table__tree-toggle`).getBoundingClientRect();
        return { w: r.width, h: r.height };
      }, host);
      expect(box.w >= 43.5 && box.h >= 43.5, `toggle ${box.w} × ${box.h}`);
      await page.evaluate((h) => { window.__exp = []; document.querySelector(h).addEventListener('expanded-change', (e) => window.__exp.push(e.detail.expanded)); }, host);
      const level = (sel) => page.evaluate((x) => document.querySelector(x).getAttribute('aria-expanded'), sel);
      const row1 = `${host} .td-table__body > tr[aria-level="1"]`;
      const cell = await centre(page, `${row1} [data-card="meta"]`);
      await page.touchscreen.tap(cell.x, cell.y);
      await frames(page, 3);
      expect(await level(row1) === 'true' && (await page.evaluate(() => window.__exp.length)) === 0, 'a tap on the row body changed the branch');
      const t = await centre(page, `${row1} .td-table__tree-toggle`);
      await page.touchscreen.tap(t.x, t.y);
      await frames(page, 3);
      expect(await level(row1) === 'false', 'a tap on the toggle did not close the branch');
      expect(JSON.stringify(await page.evaluate(() => window.__exp)) === '[false]', 'expanded-change not fired once');
    });

    await it(tag, 'tabs: a sideways swipe on the tab strip does not switch tabs', async () => {
      await load(page);
      await page.evaluate(() => { window.__tabs = 0; document.querySelector('#rsp-tabs').addEventListener('tab-change', () => { window.__tabs += 1; }); });
      const pt = await centre(page, '#rsp-tabs .td-tabs__tab:not([aria-selected="true"])');
      await touchDrag(cdp, [{ x: Math.min(pt.x + 120, 370), y: pt.y }, { x: Math.max(pt.x - 120, 20), y: pt.y }], { durationMs: 260 });
      await frames(page, 4);
      expect(await page.evaluate(() => window.__tabs) === 0, 'a swipe switched the tab');
    });

    // v0.47.0 td-check-matrix: at 390 the grid is in its one-column mode inside a 24rem scroll box
    const matrixCell = '#rsp-matrix tr[data-r="1"] .td-check-matrix__cell[data-col-active]';
    const matrixChanges = (page) => page.evaluate(() => {
      window.__cm = [];
      document.querySelector('#rsp-matrix').addEventListener('change', (e) => { if (e instanceof CustomEvent) window.__cm.push(e.detail.trigger); });
    });
    await it(tag, 'check-matrix: a tap toggles exactly one cell (one change)', async () => {
      await load(page);
      await matrixChanges(page);
      const pt = await centre(page, matrixCell);
      const before = await page.evaluate((s) => document.querySelector(s).querySelector('input').checked, matrixCell);
      await page.touchscreen.tap(pt.x, pt.y);
      await frames(page, 2);
      expect(await page.evaluate(() => window.__cm.join(',')) === 'cell', `changes: ${await page.evaluate(() => window.__cm.join(','))}`);
      expect(await page.evaluate((s) => document.querySelector(s).querySelector('input').checked, matrixCell) === !before, 'not toggled');
    });
    await it(tag, 'check-matrix: a vertical swipe on the grid scrolls its box, never toggles a cell', async () => {
      await load(page);
      await matrixChanges(page);
      const box = '#rsp-matrix .td-check-matrix__scroll';
      const pt = await centre(page, '#rsp-matrix tr[data-r="3"] .td-check-matrix__cell[data-col-active]');
      const y0 = await page.evaluate((s) => document.querySelector(s).scrollTop, box);
      await touchDrag(cdp, [pt, { x: pt.x, y: Math.max(pt.y - 220, 20) }], { durationMs: 300 });
      const y1 = await stable((s) => document.querySelector(s).scrollTop, box);
      expect(y1 > y0 + 20, `grid did not scroll (${y0} → ${y1})`);
      expect(await page.evaluate(() => window.__cm.length) === 0, 'a swipe toggled a cell');
    });
    await it(tag, 'check-matrix: a tap on a locked cell shows its note, changes nothing', async () => {
      await load(page);
      await matrixChanges(page);
      const pt = await centre(page, '#rsp-matrix tr[data-r="0"] .td-check-matrix__cell[data-locked]');
      await page.touchscreen.tap(pt.x, pt.y);
      await frames(page, 2);
      expect(await page.evaluate(() => document.querySelector('#rsp-matrix .td-check-matrix__note').textContent) === 'Không tự sửa role của mình', 'note not shown');
      expect(await page.evaluate(() => window.__cm.length) === 0, 'a locked cell changed');
    });
    await it(tag, 'check-matrix: pressed — the cell holds data-td-pressed, its mark the pressed token', async () => {
      await load(page);
      const pt = await centre(page, matrixCell);
      const want = await tokenColour(page, '--td-color-pressed');
      await touchDown(cdp, pt);
      await frames(page, 2);
      const got = await page.evaluate((s) => {
        const cell = document.querySelector(s);
        return { attr: cell.hasAttribute('data-td-pressed'), img: getComputedStyle(cell.querySelector('.td-check')).backgroundImage };
      }, matrixCell);
      await touchCancel(cdp);
      expect(got.attr && got.img.includes(want), `pressed look missing: ${JSON.stringify(got)} (want ${want})`);
      await quiet(page, matrixCell);
      expect(await page.evaluate((s) => getComputedStyle(document.querySelector(s).querySelector('.td-check')).backgroundImage, matrixCell) === 'none', 'not back to rest');
    });

    // v0.95.0 td-check-matrix override: two quick taps (ovDoubleTap above)
    await it(tag, 'check-matrix override: two quick taps on a cell = two steps (inherit → grant → deny), two changes, no zoom', () => ovDoubleTap(page));

    // v0.95.0 td-selection-bar (CHANGELOG v0.95.0): grid A has a selection → a tap on a tile of grid B (same
    // group) extends the group's selection (no activate); a tap on an action fires ONE selection-action, the bar clears itself
    // and hides; selected again, the action shows its resting fill (no hover stuck under the finger).
    await it(tag, 'selection-bar: a tap on grid B extends the group selection; a tap on an action acts once, clears, no hover stuck', async () => {
      await load(page);
      await page.evaluate(() => {
        window.__sb = { act: [], activate: 0 };
        document.getElementById('rsp-selbar').addEventListener('selection-action', (e) => window.__sb.act.push(e.detail.action));
        document.getElementById('rsp-sel-b').addEventListener('activate', () => { window.__sb.activate += 1; });
        document.getElementById('rsp-sel-a').select(['a1'], { emit: true });
      });
      await page.waitForFunction(() => document.getElementById('rsp-selbar').count === 1, null, { polling: 'raf', timeout: 4000 });
      const tile = await centre(page, '#rsp-sel-b [data-id="b2"] [data-td-media-open]');
      await page.touchscreen.tap(tile.x, tile.y);
      await page.waitForFunction(() => document.getElementById('rsp-selbar').count === 2, null, { polling: 'raf', timeout: 4000 }).catch(() => {});
      const st = await page.evaluate(() => ({ count: document.getElementById('rsp-selbar').count, ids: document.getElementById('rsp-selbar').selectedIds.join(','), activate: window.__sb.activate, lb: !!document.querySelector('.td-lightbox') }));
      expect(st.count === 2 && st.ids === 'a1,b2' && st.activate === 0 && !st.lb, `after the tap on grid B: ${JSON.stringify(st)}`);
      const act = '#rsp-selbar .td-selection-bar__action[data-td-action="download"]';
      await settle(page, '#rsp-selbar');
      const rest = await bgOf(page, act);
      const pt = await centre(page, act);
      await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction(() => document.getElementById('rsp-selbar').hasAttribute('data-empty'), null, { polling: 'raf', timeout: 4000 }).catch(() => {});
      const after = await page.evaluate(() => ({ act: window.__sb.act.join(','), empty: document.getElementById('rsp-selbar').hasAttribute('data-empty'), count: document.getElementById('rsp-selbar').count }));
      expect(after.act === 'download' && after.empty && after.count === 0, `after the action tap: ${JSON.stringify(after)}`);
      await page.evaluate(() => document.getElementById('rsp-sel-a').select(['a1'], { emit: true }));
      await page.waitForFunction(() => !document.getElementById('rsp-selbar').hasAttribute('data-empty'), null, { polling: 'raf', timeout: 4000 });
      await quiet(page, act);
      const again = await bgOf(page, act);
      expect(again === rest, `action fill after the tap ${again} ≠ rest ${rest} (hover stuck)`);
    });

    // v0.96.0 td-page-actions (CHANGELOG v0.96.0) on a real coarse pointer at 390: the page row is < 480 → primary + "…"
    // only, both ≥ 44 × 44 (--td-touch-min); a tap on the primary acts ONCE; a tap on "…" opens the menu whose items hold the
    // folded actions (data-td-in-menu + the two secondaries).
    await it(tag, 'page-actions: primary + "…" ≥ 44 × 44; a tap on the primary acts once; "…" opens a menu with the folded actions', async () => {
      await load(page);
      await page.evaluate(() => {
        window.__pa = { primary: 0 };
        document.querySelector('#rsp-pa [data-td-tone="primary"]').addEventListener('click', () => { window.__pa.primary += 1; });
      });
      await page.waitForFunction(() => document.querySelector('#rsp-pa')?.classList.contains('td-page-actions'), null, { polling: 'raf', timeout: 4000 });
      await settle(page, '#rsp-pa');
      const m = await page.evaluate(() => {
        const host = document.getElementById('rsp-pa');
        const vis = [...host.children].filter((b) => b.matches('button, a') && b.getClientRects().length && getComputedStyle(b).display !== 'none');
        return { rowW: host.parentElement.getBoundingClientRect().width, sizes: vis.map((b) => [b.textContent.trim() || b.getAttribute('aria-label') || b.className, b.getBoundingClientRect().width, b.getBoundingClientRect().height]) };
      });
      expect(m.rowW < 480 && m.sizes.length === 2, `390px row: ${JSON.stringify(m)} (want primary + "…")`);
      expect(m.sizes.every(([, w, h]) => w >= 44 - 0.5 && h >= 44 - 0.5), `targets < 44: ${JSON.stringify(m.sizes)}`);
      const prim = await centre(page, '#rsp-pa [data-td-tone="primary"]');
      await page.touchscreen.tap(prim.x, prim.y);
      expect(await page.evaluate(() => window.__pa.primary) === 1, 'a tap on the primary did not act exactly once');
      const more = await centre(page, '#rsp-pa .td-page-actions__more');
      await page.touchscreen.tap(more.x, more.y);
      await page.waitForFunction(() => !!document.querySelector('[role="menu"] [role="menuitem"]'), null, { polling: 'raf', timeout: 4000 });
      const items = await page.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].map((i) => i.textContent.trim()));
      expect(['Nhập', 'Sắp xếp', 'Xuất CSV'].every((l) => items.some((t) => t.includes(l))), `menu items ${JSON.stringify(items)}`);
      await page.keyboard.press('Escape');
    });

    // v0.96.0 td-selection-bar surface="glass" + a primary action: the primary ≥ 44 px tall, one tap on it fires ONE
    // selection-action "share" (the bar clears itself); the glass panel's hit areas are not covered by its transparent gap.
    await it(tag, 'selection-bar glass: the primary action ≥ 44 px, a tap acts once and the bar clears', async () => {
      await load(page);
      await page.evaluate(() => {
        window.__sg = [];
        document.getElementById('rsp-selbar-glass').addEventListener('selection-action', (e) => window.__sg.push(e.detail.action));
        document.getElementById('rsp-sel-c').select(['c1'], { emit: true });
      });
      await page.waitForFunction(() => document.getElementById('rsp-selbar-glass').count === 1, null, { polling: 'raf', timeout: 4000 });
      await settle(page, '#rsp-selbar-glass');
      const sel = '#rsp-selbar-glass .td-selection-bar__action--primary';
      await page.locator(sel).scrollIntoViewIfNeeded();
      const r = await page.evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(); return { w: b.width, h: b.height }; }, sel);
      expect(r.h >= 44 - 0.5 && r.w >= 44 - 0.5, `primary ${r.w.toFixed(1)}×${r.h.toFixed(1)} < 44`);
      const pt = await centre(page, sel);
      await page.touchscreen.tap(pt.x, pt.y);
      await page.waitForFunction(() => document.getElementById('rsp-selbar-glass').hasAttribute('data-empty'), null, { polling: 'raf', timeout: 4000 }).catch(() => {});
      const after = await page.evaluate(() => ({ act: window.__sg.join(','), empty: document.getElementById('rsp-selbar-glass').hasAttribute('data-empty') }));
      expect(after.act === 'share' && after.empty, `after the primary tap: ${JSON.stringify(after)}`);
    });

    // v0.95.0 .td-card (CHANGELOG v0.95.0): a finger down holds data-td-pressed + the pressed layer over the image; a
    // drag past the slop lifts it and the PAGE scrolls (the card never blocks scrolling); after a tap the image edge is at rest.
    const cardSel = '#rsp-card-link';
    const cardLook = () => page.evaluate((s) => {
      const a = document.querySelector(s);
      const m = a.querySelector('.td-card__media');
      return { attr: a.hasAttribute('data-td-pressed'), layer: getComputedStyle(m, '::after').backgroundColor, edge: getComputedStyle(m).borderColor };
    }, cardSel);
    await it(tag, 'card: pressed while the finger is down, a drag past the slop lifts it and scrolls the page', async () => {
      await load(page);
      const want = await tokenColour(page, '--td-color-pressed');
      const pt = await centre(page, cardSel);
      const rest = await cardLook();
      await touchDown(cdp, pt);
      await frames(page, 2);
      const down = await cardLook();
      expect(down.attr && down.layer === want, `pressed look missing: ${JSON.stringify(down)} (want ${want})`);
      const y0 = await page.evaluate(() => window.scrollY);
      await touchMoveTo(cdp, { x: pt.x, y: pt.y - 30 });
      await touchMoveTo(cdp, { x: pt.x, y: Math.max(pt.y - 200, 10) });
      await frames(page, 2);
      const moved = await cardLook();
      await touchUp(cdp);
      const y1 = await stable(() => window.scrollY);
      expect(!moved.attr && moved.layer !== want, `still pressed after the drag: ${JSON.stringify(moved)}`);
      expect(y1 > y0 + 20, `page did not scroll (${y0} → ${y1})`);
      await quiet(page, cardSel);
      const back = await cardLook();
      expect(back.edge === rest.edge && back.layer === rest.layer, `not at rest after the drag: ${JSON.stringify(back)} vs ${JSON.stringify(rest)}`);
    });

    // v0.50.0 td-carousel: native scrolling only (C12)
    const car = '#rsp-carousel';
    const carVp = `${car} .td-carousel__viewport`;
    await it(tag, 'carousel: a sideways swipe scrolls the strip, not the page; touch-action stays auto', async () => {
      await load(page);
      await page.locator(carVp).scrollIntoViewIfNeeded();
      const ta = await page.evaluate((s) => getComputedStyle(document.querySelector(s)).touchAction, carVp);
      expect(ta === 'auto', `viewport touch-action ${ta}`);
      const pt = await centre(page, `${car} .td-carousel__slide`);
      const y0 = await page.evaluate(() => window.scrollY);
      const x0 = await page.evaluate((s) => document.querySelector(s).scrollLeft, carVp);
      await touchDrag(cdp, [{ x: 330, y: pt.y }, { x: 60, y: pt.y }], { durationMs: 300 });
      const x1 = await stable((s) => document.querySelector(s).scrollLeft, carVp);
      expect(x1 > x0 + 20, `strip did not scroll (${x0} → ${x1})`);
      expect(await page.evaluate(() => window.scrollY) === y0, 'the page scrolled vertically');
    });

    await it(tag, 'carousel: a vertical swipe STARTING on the strip scrolls the page (never trapped)', async () => {
      await load(page);
      await page.locator(carVp).scrollIntoViewIfNeeded();
      const pt = await centre(page, `${car} .td-carousel__slide`);
      const y0 = await page.evaluate(() => window.scrollY);
      const x0 = await page.evaluate((s) => document.querySelector(s).scrollLeft, carVp);
      // finger moves DOWN → the page scrolls up (the carousel section is near the end of the page)
      const start = Math.min(pt.y, 560);
      expect(await page.evaluate(([x, y, sel]) => !!document.elementFromPoint(x, y)?.closest(sel), [pt.x, start, carVp]), 'the swipe does not start on the strip');
      await touchDrag(cdp, [{ x: pt.x, y: start }, { x: pt.x, y: start + 240 }], { durationMs: 300 });
      const y1 = await stable(() => window.scrollY);
      expect(y1 < y0 - 40, `page did not scroll (${y0} → ${y1})`);
      expect(await page.evaluate((s) => document.querySelector(s).scrollLeft, carVp) === x0, 'the strip scrolled sideways');
    });

    await it(tag, 'carousel: a tap on "next" moves exactly one page; buttons and dots show the pressed state', async () => {
      await load(page);
      const nb = `${car} [data-td-carousel="next"]`;
      const pt = await centre(page, nb);
      await touchDown(cdp, pt);
      await frames(page, 2);
      expect(await has(nb), 'next: no pressed state while the finger is down');
      await touchUp(cdp);
      await stable((s) => document.querySelector(s).scrollLeft, carVp);
      const st = await page.evaluate((s) => { const h = document.querySelector(s); return [h.index, h.page]; }, car);
      expect(st[0] === 2 && st[1] === 1, `after one tap: index ${st[0]} page ${st[1]}`);
      const dot = `${car} .td-carousel__dot:nth-child(3)`;
      const dp = await centre(page, dot);
      await touchDown(cdp, dp);
      await frames(page, 2);
      expect(await has(dot), 'dot: no pressed state while the finger is down');
      await touchUp(cdp);
      await stable((s) => document.querySelector(s).scrollLeft, carVp);
      expect(await page.evaluate((s) => document.querySelector(s).page, car) === 2, 'dot 3 did not select page 3');
    });

    // cropper pinch (CDP, two real fingers) + touchcancel
    await it(tag, 'cropper: a two-finger pinch (fingers apart) shrinks the box (one crop-change, source pinch); touchcancel ends cleanly', async () => {
      await load(page);
      await page.locator('#rsp-cropper[data-state="ready"]').waitFor();
      await page.evaluate(() => {
        window.__crop = [];
        document.querySelector('#rsp-cropper').addEventListener('crop-change', (e) => window.__crop.push(e.detail.source));
      });
      const c0 = await centre(page, '#rsp-cropper .td-cropper__box');
      const bh = (await page.locator('#rsp-cropper .td-cropper__box').boundingBox()).height;
      const c = { x: c0.x, y: Math.round(c0.y + bh * 0.25) }; // below the focal point handle (the fixture's focal is at y 0.4)
      const before = await page.evaluate(() => document.querySelector('#rsp-cropper').crop.pixels.width);
      await pinch(cdp, c, 50, 130, { durationMs: 200 }); // fingers apart = zoom in = a smaller crop box

      await frames(page, 3);
      const after = await page.evaluate(() => document.querySelector('#rsp-cropper').crop.pixels.width);
      const srcs = await page.evaluate(() => window.__crop);
      expect(srcs.length === 1 && srcs[0] === 'pinch', `crop-change ${srcs.join(',')}`);
      expect(after < before - 5, `box did not shrink (${before} → ${after})`);
      await pinch(cdp, c, 50, 90, { durationMs: 120, end: false });
      await touchCancel(cdp);
      await frames(page, 3);
      const n = await page.evaluate(() => window.__crop.length);
      await touchDrag(cdp, [c, { x: c.x + 20, y: c.y }], { durationMs: 120 });
      await frames(page, 3);
      const last = await page.evaluate(() => window.__crop[window.__crop.length - 1]);
      expect(n <= 2 && last === 'pointer', `after the cancel: ${await page.evaluate(() => window.__crop.join(','))}`);
    });

    // v0.73.0 cropper mode="pan" (CDP, real fingers): one finger drags the IMAGE (the frame stands still), two fingers
    // zoom around / with their midpoint (one crop-change, source pinch), touchcancel ends cleanly
    await it(tag, 'cropper pan: one finger drags the image under a still frame; two fingers apart zoom in (one pinch change); touchcancel ends cleanly', async () => {
      await load(page);
      await page.locator('#rsp-cropper-pan[data-state="ready"]').waitFor();
      await page.evaluate(() => {
        window.__crop = [];
        document.querySelector('#rsp-cropper-pan').addEventListener('crop-change', (e) => window.__crop.push(e.detail.source));
      });
      const frame = () => page.evaluate(() => { const r = document.querySelector('#rsp-cropper-pan .td-cropper__box').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
      const crop = () => page.evaluate(() => document.querySelector('#rsp-cropper-pan').crop.pixels);
      const c = await centre(page, '#rsp-cropper-pan .td-cropper__box'); // scrolls it into view first
      const f0 = await frame();
      // the fixture photo is 3:2 and the frame 1:1, so the image can slide sideways: drag one finger left by 20 px
      const p0 = await crop();
      await touchDrag(cdp, [c, { x: c.x - 20, y: c.y }], { durationMs: 160 });
      await frames(page, 3);
      const p1 = await crop();
      expect(p1.x > p0.x, `the image did not follow the finger (x ${p0.x} → ${p1.x})`);
      const f1 = await frame();
      expect(f1.every((v, i) => Math.abs(v - f0[i]) <= 0.5), `the frame moved ${f0.map((v) => v.toFixed(1))} → ${f1.map((v) => v.toFixed(1))}`);
      expect((await page.evaluate(() => window.__crop)).join(',') === 'pointer', `drag events: ${await page.evaluate(() => window.__crop.join(','))}`);
      await page.evaluate(() => { window.__crop = []; });
      const before = (await crop()).width;
      await pinch(cdp, c, 40, 110, { durationMs: 200 }); // fingers apart = zoom in = a smaller crop rect
      await frames(page, 3);
      const after = (await crop()).width;
      const srcs = await page.evaluate(() => window.__crop);
      expect(srcs.length === 1 && srcs[0] === 'pinch', `crop-change ${srcs.join(',')}`);
      expect(after < before - 3, `the crop did not shrink (${before} → ${after})`);
      const f2 = await frame();
      expect(f2.every((v, i) => Math.abs(v - f0[i]) <= 0.5), `the frame moved during the pinch ${f2.map((v) => v.toFixed(1))}`);
      await pinch(cdp, c, 40, 80, { durationMs: 120, end: false });
      await touchCancel(cdp);
      await frames(page, 3);
      const n = await page.evaluate(() => window.__crop.length);
      await touchDrag(cdp, [c, { x: c.x + 15, y: c.y }], { durationMs: 120 });
      await frames(page, 3);
      const last = await page.evaluate(() => window.__crop[window.__crop.length - 1]);
      expect(n <= 2 && last === 'pointer', `after the cancel: ${await page.evaluate(() => window.__crop.join(','))}`);
    });

    if (errors.length) failures.push(`${tag}: page errors — ${errors.slice(0, 3).join(' | ')}`);
  } finally {
    await context.close();
  }
}

/* ------------------------------------------------------------------ (b) lightbox swipe (CDP) */

async function openLightbox(page, n = 3, opts = {}) {
  await page.evaluate(async ([count, o]) => {
    const { TdLightbox } = await import('/src/feedback/td-lightbox.js');
    window.__changes = 0;
    document.addEventListener('td-lightbox-change', () => { window.__changes += 1; });
    window.__lb = TdLightbox.open([1, 2, 3, 4].slice(0, count).map((k) => ({ src: `/test/fixtures/${k}.svg`, caption: `Ảnh ${k}` })), o);
  }, [n, opts]);
  await page.locator('.td-lightbox[data-state="open"] .td-lightbox__img:not([data-loading])[src]').waitFor();
  await page.evaluate(() => Promise.all(document.querySelector('.td-lightbox').getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));
  await frames(page, 2);
  await page.evaluate(() => { window.__changes = 0; });
}
const lbIndex = (page) => page.evaluate(() => window.__lb.index);
const swipeVar = (page) => page.evaluate(() => document.querySelector('.td-lightbox').style.getPropertyValue('--td-lb-swipe-x'));
const swipeAttr = (page) => page.evaluate(() => document.querySelector('.td-lightbox').getAttribute('data-swiping'));
/** the settle (slide out / spring back) is over: no data-swiping */
const settled = (page) => page.waitForFunction(() => !document.querySelector('.td-lightbox').hasAttribute('data-swiping'), null, { timeout: 3000 });
const stageY = async (page) => { const b = await page.locator('.td-lightbox__col').boundingBox(); return Math.round(b.y + b.height / 2); };

async function lightboxSuite(browser) {
  const tag = 'chromium-390 lightbox';
  const { context, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const cdp = await cdpFor(page);
  const W = 390;
  try {
    await it(tag, '30 % to the left → next; the frame follows the finger while dragging', async () => {
      await load(page); await openLightbox(page);
      const y = await stageY(page);
      await touchDrag(cdp, [{ x: 260, y }, { x: 260 - 0.3 * W, y }], { durationMs: 480, end: false });
      await frames(page, 2);
      const v = parseFloat(await swipeVar(page));
      expect(await swipeAttr(page) !== null && v < -60, `not following (data-swiping ${await swipeAttr(page)}, x ${v})`);
      await touchUp(cdp);
      await settled(page);
      expect(await lbIndex(page) === 1, `index ${await lbIndex(page)}`);
      expect(await page.evaluate(() => window.__changes) === 1, 'not exactly one change');
      expect(await swipeVar(page) === '', 'swipe variable left behind');
    });
    await it(tag, '15 % slowly → springs back, index kept, variable removed after the settle', async () => {
      await load(page); await openLightbox(page);
      const y = await stageY(page);
      await touchDrag(cdp, [{ x: 220, y }, { x: 220 - 0.15 * W, y }], { durationMs: 900 });
      expect(await swipeAttr(page) === 'back', `settle state ${await swipeAttr(page)}`);
      await settled(page);
      expect(await lbIndex(page) === 0 && await swipeVar(page) === '', `index ${await lbIndex(page)} var ${await swipeVar(page)}`);
    });
    await it(tag, 'a 40 px flick in 60 ms → next', async () => {
      await load(page); await openLightbox(page);
      const y = await stageY(page);
      await touchDrag(cdp, [{ x: 220, y }, { x: 180, y }], { durationMs: 60 });
      await settled(page);
      expect(await lbIndex(page) === 1, `index ${await lbIndex(page)}`);
    });
    await it(tag, 'RTL: a swipe to the right → next', async () => {
      await load(page);
      await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
      await openLightbox(page);
      const y = await stageY(page);
      await touchDrag(cdp, [{ x: 120, y }, { x: 120 + 0.35 * W, y }], { durationMs: 400 });
      await settled(page);
      expect(await lbIndex(page) === 1, `index ${await lbIndex(page)}`);
    });
    await it(tag, 'one item: rubber band (follows less than the finger), never changes', async () => {
      await load(page); await openLightbox(page, 1);
      const y = await stageY(page);
      await touchDrag(cdp, [{ x: 100, y }, { x: 300, y }], { durationMs: 300, end: false });
      await frames(page, 2);
      const v = parseFloat(await swipeVar(page));
      expect(await swipeAttr(page) !== null && v > 0 && v < 200 * 0.5, `rubber band x ${v}`);
      await touchUp(cdp);
      await settled(page);
      expect(await lbIndex(page) === 0 && await page.evaluate(() => window.__changes) === 0, 'one item changed');
    });
    await it(tag, 'a gesture starting in the 24 px edge band does not follow (browser back swipe)', async () => {
      await load(page); await openLightbox(page);
      const y = await stageY(page);
      await touchDrag(cdp, [{ x: 10, y }, { x: 200, y }], { durationMs: 300, end: false });
      await frames(page, 2);
      expect(await swipeAttr(page) === null, 'edge gesture followed');
      await touchUp(cdp);
      await frames(page, 3);
      expect(await lbIndex(page) === 0, 'edge gesture navigated');
    });
    await it(tag, 'zoomed 2× (double tap): a horizontal drag pans, never follows / changes', async () => {
      await load(page); await openLightbox(page);
      const y = await stageY(page);
      await doubleTap(cdp, { x: 195, y });
      await page.locator('.td-lightbox[data-zoomed]').waitFor();
      await touchDrag(cdp, [{ x: 250, y }, { x: 100, y }], { durationMs: 300, end: false });
      await frames(page, 2);
      expect(await swipeAttr(page) === null, 'zoomed drag followed');
      await touchUp(cdp);
      await frames(page, 3);
      expect(await lbIndex(page) === 0, 'zoomed drag navigated');
    });
    await it(tag, 'touchcancel mid-swipe → springs back to 0, index kept', async () => {
      await load(page); await openLightbox(page);
      const y = await stageY(page);
      await touchDrag(cdp, [{ x: 260, y }, { x: 120, y }], { durationMs: 300, cancel: true });
      await settled(page);
      expect(await lbIndex(page) === 0 && await swipeVar(page) === '', `index ${await lbIndex(page)}`);
    });
    await it(tag, 'reduced motion: no follow while dragging, the change is immediate', async () => {
      await load(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openLightbox(page);
      const y = await stageY(page);
      await touchDrag(cdp, [{ x: 260, y }, { x: 260 - 0.35 * W, y }], { durationMs: 400, end: false });
      await frames(page, 2);
      expect(await swipeVar(page) === '' && await swipeAttr(page) === null, 'followed under reduced motion');
      await touchUp(cdp);
      await frames(page, 2);
      expect(await lbIndex(page) === 1, `index ${await lbIndex(page)}`);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    });
    // QĐ 19b settle races
    await it(tag, 'race: closing during the commit slide → no change, nothing left on the overlay', async () => {
      await load(page); await openLightbox(page);
      const y = await stageY(page);
      const mark = await markTimers(page);
      await touchDrag(cdp, [{ x: 260, y }, { x: 260 - 0.4 * W, y }], { durationMs: 300 });
      const mid = await swipeAttr(page);
      await page.evaluate(() => window.__lb.close());
      await page.waitForFunction(() => !document.querySelector('.td-lightbox[data-state="open"]'));
      await timersSettled(page, mark); // the settle timer fired or was cleared (a leaked one would have navigated)
      const left = await page.evaluate(() => { const o = document.querySelector('.td-lightbox'); return [o.getAttribute('data-swiping'), o.style.getPropertyValue('--td-lb-swipe-x')]; });
      expect(mid === 'out', `not mid-commit (${mid})`);
      expect(await page.evaluate(() => window.__changes) === 0, 'navigated after close');
      expect(left[0] === null && left[1] === '', `left: ${left.join(' / ')}`);
    });
    await it(tag, 'race: next() during the commit slide → exactly one step', async () => {
      await load(page); await openLightbox(page, 4);
      const y = await stageY(page);
      const mark = await markTimers(page);
      await touchDrag(cdp, [{ x: 260, y }, { x: 260 - 0.4 * W, y }], { durationMs: 300 });
      await page.evaluate(() => window.__lb.next());
      await timersSettled(page, mark);
      await settled(page);
      expect(await lbIndex(page) === 1 && await page.evaluate(() => window.__changes) === 1, `index ${await lbIndex(page)} changes ${await page.evaluate(() => window.__changes)}`);
    });
    await it(tag, 'race: a new session during the spring back → clean overlay, index 0', async () => {
      await load(page); await openLightbox(page);
      const y = await stageY(page);
      const mark = await markTimers(page);
      await touchDrag(cdp, [{ x: 220, y }, { x: 180, y }], { durationMs: 900 });
      const mid = await swipeAttr(page);
      await openLightbox(page, 2);
      await timersSettled(page, mark);
      expect(mid === 'back', `not mid-spring (${mid})`);
      expect(await swipeAttr(page) === null && await swipeVar(page) === '' && await lbIndex(page) === 0, 'dirty overlay');
    });
    if (errors.length) failures.push(`${tag}: page errors — ${errors.slice(0, 3).join(' | ')}`);
  } finally {
    await context.close();
  }
}

/* ------------------------------------------------------------------ chip-input density="compact" (v0.141.0, ADR 0051) */

/**
 * v0.141.0: on a REAL coarse pointer (Chromium hasTouch + isMobile, WebKit iPhone 13) the default td-chip-input keeps the
 * touch metrics (ADR 0019: box / chip ≥ 44px, remove 44 × 44), `density="compact"` on the HOST keeps the desktop ones
 * (box = --td-field-h-md, chip / input = --td-chip-h, remove 24 × 24, input text ≥ 16px, options 44px), an ancestor
 * attribute changes nothing; a tap on the 24px remove button removes that chip once. The 3-engine cascade version:
 * src/form/td-v1410-chip-input-density.engines.browser-test.js.
 */
async function chipDensity(tag, page) {
  await it(tag, 'chip-input density: default 44px, compact = desktop metrics + remove 24 × 24 + text ≥ 16px + options 44px, ancestor ignored; a tap removes one chip', async () => {
    await load(page);
    await page.evaluate(() => {
      const host = document.getElementById('touch-extra');
      const mk = (id, attrs) => `<td-chip-input id="${id}" aria-label="Thẻ" min-chars="0" value='["php","js"]' ${attrs}></td-chip-input>`;
      host.insertAdjacentHTML('beforeend', `<div id="t-ci-wrap">${mk('t-ci-default', '')}${mk('t-ci-compact', 'density="compact"')}`
        + `<div density="compact">${mk('t-ci-anc', '')}</div></div>`);
      document.getElementById('t-ci-wrap').style.setProperty('inline-size', '340px');
      window.__ci = { changes: 0 };
      for (const el of host.querySelectorAll('td-chip-input')) {
        el.options = [{ value: 'php', label: 'PHP' }, { value: 'js', label: 'JS' }, { value: 'css', label: 'CSS' }];
      }
      document.getElementById('t-ci-compact').addEventListener('change', () => { window.__ci.changes += 1; });
    });
    await page.waitForFunction(() => ['t-ci-default', 't-ci-compact', 't-ci-anc'].every((id) => document.querySelectorAll(`#${id} .td-chip-input__chip`).length === 2));
    await frames(page, 2);
    const m = await page.evaluate(() => {
      const probe = (v) => { const p = document.createElement('div'); p.style.setProperty('height', v); document.body.append(p); const x = p.getBoundingClientRect().height; p.remove(); return x; };
      const one = (id) => {
        const el = document.getElementById(id);
        const rm = el.querySelector('.td-chip-input__remove').getBoundingClientRect();
        const input = el.querySelector('.td-chip-input__input');
        return {
          box: el.querySelector('.td-chip-input__box').getBoundingClientRect().height,
          chip: el.querySelector('.td-chip-input__chip').getBoundingClientRect().height,
          rw: rm.width, rh: rm.height, input: input.getBoundingClientRect().height, font: parseFloat(getComputedStyle(input).fontSize),
        };
      };
      return { coarse: matchMedia('(pointer: coarse)').matches, fieldH: probe('var(--td-field-h-md)'), chipH: probe('var(--td-chip-h)'),
        def: one('t-ci-default'), cmp: one('t-ci-compact'), anc: one('t-ci-anc') };
    });
    const near = (a, b) => Math.abs(a - b) <= 0.5;
    const s = JSON.stringify(m);
    expect(m.coarse, `not a coarse pointer: ${s}`);
    expect(m.def.box >= 44 && m.def.chip >= 43.5 && near(m.def.rw, 44) && near(m.def.rh, 44) && m.def.font >= 16, `default ${s}`);
    expect(near(m.cmp.box, m.fieldH) && near(m.cmp.chip, m.chipH) && near(m.cmp.input, m.chipH), `compact box / chip / input ${s}`);
    expect(near(m.cmp.rw, 24) && near(m.cmp.rh, 24), `compact remove ${s}`);
    expect(m.cmp.font >= 16, `compact input text ${s}`);
    expect(m.anc.box >= 44 && near(m.anc.rw, 44), `ancestor attribute turned it on ${s}`);
    // options keep 44px
    await page.evaluate(() => document.getElementById('t-ci-compact').open());
    await page.waitForFunction(() => { const mm = document.getElementById('t-ci-compact')._menuElement; return !!mm && mm.querySelectorAll('.td-chip-input__option').length > 0; });
    await frames(page, 2);
    const rows = await page.evaluate(() => [...document.getElementById('t-ci-compact')._menuElement.querySelectorAll('.td-chip-input__option')].map((o) => o.getBoundingClientRect().height));
    expect(rows.every((x) => x >= 43.5), `option heights ${rows}`);
    await page.evaluate(() => document.getElementById('t-ci-compact').close());
    await frames(page, 2);
    // a real tap on the 24px remove button of the first chip: one chip gone, one change
    const p = await centre(page, '#t-ci-compact .td-chip-input__remove');
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForFunction(() => document.querySelectorAll('#t-ci-compact .td-chip-input__chip').length === 1, null, { timeout: 5000 });
    await frames(page, 2);
    const st = await page.evaluate(() => ({ changes: window.__ci.changes, left: document.getElementById('t-ci-compact').getValue().map((x) => x.value) }));
    expect(st.changes === 1 && st.left.join() === 'js', `tap on remove: ${JSON.stringify(st)}`);
  });
}

/* ------------------------------------------------------------------ button density (ADR 0059) */

/**
 * ADR 0059: on a REAL coarse pointer the default td-button / td-action-button keep the 44px touch rule (ADR 0019 unchanged),
 * `density="compact"` on the HOST keeps the desktop heights / squares (32 / 40 / 48 and 32 / 36 / 40; hit region ≥ 24 × 24),
 * `density="field"` = max(--td-field-h-*, 44px) (44 / 44 / 48, squares for the action button), an ancestor attribute changes
 * nothing; a tap on a compact button fires its click once. The 3-engine cascade version:
 * src/form/td-v1600-button-density.engines.browser-test.js.
 */
async function buttonDensity(tag, page) {
  await it(tag, 'button density: default 44px, compact = desktop metrics (≥ 24 × 24), field = max(field, 44px), ancestor ignored; a tap clicks once', async () => {
    await load(page);
    await page.evaluate(() => {
      const host = document.getElementById('touch-extra');
      const sizes = ['sm', 'md', 'lg'];
      const row = (id, attrs, wrap = '') => `<div id="${id}" ${wrap}>` + sizes.map((s) => `<td-button size="${s}" ${attrs}>Lưu</td-button>`).join('')
        + sizes.map((s) => `<td-action-button size="${s}" action="edit" ${attrs}></td-action-button>`).join('') + '</div>';
      host.insertAdjacentHTML('beforeend', `<div id="t-bd-wrap">${row('t-bd-default', '')}${row('t-bd-compact', 'density="compact"')}${row('t-bd-field', 'density="field"')}`
        + `${row('t-bd-anc', '', 'density="compact"')}</div>`);
      window.__bd = { clicks: 0 };
      document.querySelector('#t-bd-compact td-button[size="md"]').addEventListener('click', () => { window.__bd.clicks += 1; });
    });
    await page.waitForFunction(() => document.querySelectorAll('#t-bd-wrap .td-btn').length === 24);
    await frames(page, 2);
    const m = await page.evaluate(() => {
      const one = (id) => {
        const ctl = [...document.querySelectorAll(`#${id} .td-btn`)].map((c) => { const r = c.getBoundingClientRect(); return [r.width, r.height]; });
        return { btn: ctl.slice(0, 3).map((x) => x[1]), act: ctl.slice(3).map((x) => x) };
      };
      return { coarse: matchMedia('(pointer: coarse)').matches, def: one('t-bd-default'), cmp: one('t-bd-compact'), fld: one('t-bd-field'), anc: one('t-bd-anc') };
    });
    const near = (a, b) => Math.abs(a - b) <= 0.5;
    const s = JSON.stringify(m);
    expect(m.coarse, `not a coarse pointer: ${s}`);
    expect(m.def.btn.every((h) => near(h, 44)) && m.def.act.every(([w, h]) => near(w, 44) && near(h, 44)), `default ${s}`);
    expect(m.cmp.btn.every((h, i) => near(h, [32, 40, 48][i])) && m.cmp.act.every(([w, h], i) => near(w, [32, 36, 40][i]) && near(h, [32, 36, 40][i])), `compact ${s}`);
    expect(m.cmp.btn.every((h) => h >= 32) && m.cmp.act.every(([w, h]) => w >= 24 && h >= 24), `compact hit region ${s}`);
    expect(m.fld.btn.every((h, i) => near(h, [44, 44, 48][i])) && m.fld.act.every(([w, h], i) => near(w, [44, 44, 48][i]) && near(h, [44, 44, 48][i])), `field ${s}`);
    expect(JSON.stringify(m.anc) === JSON.stringify(m.def), `ancestor attribute turned it on ${s}`);
    // a real tap on the compact (40px) button clicks once
    const p = await centre(page, '#t-bd-compact td-button[size="md"] .td-btn');
    await page.touchscreen.tap(p.x, p.y);
    await frames(page, 2);
    expect(await page.evaluate(() => window.__bd.clicks) === 1, 'one click on tap');
  });
}

/* ------------------------------------------------------------------ (c) WebKit iPhone smoke */

async function webkitSmoke(browser) {
  const tag = 'webkit-iphone13';
  const { context, page, errors } = await newPage(browser, { ...devices['iPhone 13'] });
  const tap = async (sel) => { const p = await centre(page, sel); await page.touchscreen.tap(p.x, p.y); await frames(page, 2); };
  const reachable = (sel) => page.evaluate((s) => {
    const el = [...document.querySelectorAll(s)].pop();
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && (hit === el || el.contains(hit));
  }, sel);
  try {
    await it(tag, 'lightbox phone rail: next / prev by tap', async () => {
      await load(page);
      await openLightbox(page);
      await tap('.td-lightbox__rail .td-lightbox__btn--next, .td-lightbox__rail [data-td-lb="next"], .td-lightbox__rail > .td-lightbox__btn:last-child');
      await page.waitForFunction(() => window.__lb.index === 1);
      await tap('.td-lightbox__rail > .td-lightbox__btn:first-child');
      await page.waitForFunction(() => window.__lb.index === 0);
      expect(true, '');
    });
    await it(tag, 'check-matrix override: two quick taps on a cell = two steps, two changes, no zoom', () => ovDoubleTap(page));
    await it(tag, 'dropdown opens inside the viewport', async () => {
      await load(page);
      await tap('#g-dd .td-dropdown__trigger');
      const m = page.locator('.td-dropdown__menu[data-state="open"]');
      await m.waitFor();
      const b = await m.boundingBox();
      const vp = page.viewportSize();
      expect(b.x >= -1 && b.y >= -1 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1, `menu ${JSON.stringify(b)}`);
    });
    await it(tag, 'color picker: opens inside the viewport; a preset tap picks it and closes', async () => {
      await load(page);
      await tap('#g-color .td-color__trigger');
      const m = page.locator('body > .td-color-panel[data-state="open"]');
      await m.waitFor();
      const b = await m.boundingBox();
      const vp = page.viewportSize();
      expect(b.x >= -1 && b.y >= -1 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1, `popup ${JSON.stringify(b)}`);
      await tap('.td-color-panel__preset[data-value="#ef4444"]');
      const st = await page.evaluate(() => ({ v: document.querySelector('#g-color').value, open: !!document.querySelector('body > .td-color-panel') }));
      expect(st.v === '#ef4444' && !st.open, JSON.stringify(st));
    });
    await it(tag, 'sheet modal: its body contains overscroll, the page does not scroll under it; close + action reachable', async () => {
      await load(page);
      await page.evaluate(() => window.scrollTo(0, 300));
      const y0 = await page.evaluate(() => window.scrollY);
      await page.evaluate(() => window.__openers.modalLong());
      await page.locator('.td-modal[data-state="open"] .td-modal__body').waitFor();
      await settle(page, '.td-modal');
      // mobile WebKit has no wheel / touch-drag input in Playwright: the chain is cut by CSS (overscroll-behavior) and
      // the page scroll lease — scrolling the body to its end must leave the page where it was
      const ob = await page.evaluate(() => getComputedStyle(document.querySelector('.td-modal__body')).overscrollBehaviorY);
      await page.evaluate(() => { const b = document.querySelector('.td-modal__body'); b.scrollTop = b.scrollHeight; });
      await frames(page, 4);
      expect(ob === 'contain' || ob === 'none', `modal body overscroll-behavior-y ${ob}`);
      expect(await page.evaluate(() => window.scrollY) === y0, 'page scrolled under the sheet');
      expect(await reachable('.td-modal__close'), 'modal close not reachable');
      expect(await reachable('.td-modal__footer .td-btn:last-child'), 'main action not reachable');
    });
    await it(tag, 'drawer + picker close buttons reachable', async () => {
      await load(page);
      await page.evaluate(() => window.__openers.drawer());
      await page.locator('.td-drawer-root[data-state="open"]').waitFor();
      await page.evaluate(() => Promise.all(document.querySelector('.td-drawer-root').getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));
      expect(await reachable('.td-drawer__close'), 'drawer close not reachable');
      await load(page);
      await page.evaluate(() => { window.__openers.picker(); });
      await page.locator('.td-media-picker[data-state="open"]').waitFor();
      await page.evaluate(() => Promise.all(document.querySelector('.td-media-picker').getAnimations({ subtree: true }).filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})) /* v0.111.0: the shimmer loops */));
      expect(await reachable('.td-media-picker .td-modal__close'), 'picker close not reachable');
    });
    await it(tag, 'hover not sticky: button and option after a tap', async () => {
      await load(page);
      expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches) === false, 'iPhone matches the hover gate');
      await tap('#t-ghost');
      await quiet(page, '#t-ghost');
      const after = await bgOf(page, '#t-ghost');
      await tap('#root h2');
      await quiet(page, '#t-ghost');
      expect(after === await bgOf(page, '#t-ghost'), 'ghost hover stuck');
      // v0.69.0 plain: the same, by its label colour (it has no fill)
      const plainT = PRESS_TYPES.find((x) => x.name === 'plain');
      await tap('#t-plain');
      await quiet(page, '#t-plain');
      const afterPlain = await lookOf(page, plainT);
      await tap('#root h2');
      await quiet(page, '#t-plain');
      expect(afterPlain === await lookOf(page, plainT), 'plain hover stuck');
      // option rows: tap one (it is picked, the menu closes), reopen — the next row has the resting fill of an unpicked row
      await tap('#g-dd .td-dropdown__trigger');
      const opt = '.td-dropdown__menu[data-state="open"] .td-dropdown__option';
      await page.locator(opt).first().waitFor();
      await settle(page, '.td-dropdown__menu[data-state="open"]');
      const rest = await bgOf(page, '#g-dd-opt-2');
      await tap('#g-dd-opt-1');
      await tap('#g-dd .td-dropdown__trigger');
      await page.locator(opt).first().waitFor();
      await settle(page, '.td-dropdown__menu[data-state="open"]');
      expect(rest === await bgOf(page, '#g-dd-opt-2'), 'an unpicked option row changed after taps');
    });

    // v0.44.0: type-to-confirm on a phone — tap the field: it takes the focus, ≥ 44 px tall, ≥ 16 px text (no iOS zoom);
    // field + confirm button reachable, the phrase wraps inside the sheet
    await it(tag, 'type-to-confirm field: tap focuses, ≥ 44 px, ≥ 16 px, field + confirm reachable', async () => {
      await load(page);
      await page.evaluate(() => window.__openers.modalTypeConfirm());
      await page.locator('.td-modal[data-state="open"] .td-modal__confirm-field input').waitFor();
      await settle(page, '.td-modal');
      await tap('.td-modal__confirm-field input');
      const m = await page.evaluate(() => {
        const i = document.querySelector('.td-modal__confirm-field input');
        const d = document.querySelector('.td-modal__dialog').getBoundingClientRect();
        const ph = document.querySelector('.td-modal__phrase').getBoundingClientRect();
        return { focused: document.activeElement === i, h: i.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(i).fontSize),
          wraps: ph.right <= d.right + 1 && ph.left >= d.left - 1, vw: innerWidth, sw: document.documentElement.scrollWidth };
      });
      expect(m.focused, 'tap did not focus the field');
      expect(m.h >= 44, `field height ${m.h}`);
      expect(m.fs >= 16, `field font-size ${m.fs}`);
      expect(m.wraps, 'phrase outside the dialog');
      expect(m.sw <= m.vw, `horizontal overflow ${m.sw} > ${m.vw}`);
      expect(await reachable('.td-modal__confirm-field input'), 'field not reachable');
      expect(await reachable('.td-modal__footer .td-btn:last-child'), 'confirm button not reachable');
    });

    // v0.51.0: the caption textarea / alt input on a phone — a tap focuses, ≥ 44 px
    // tall, ≥ 16 px text (no iOS zoom); the counter / error ≥ 14 px; a typed caption reaches FormData
    await it(tag, 'gallery caption: tap focuses, ≥ 44 px, ≥ 16 px; counter ≥ 14 px; typing reaches the value', async () => {
      await load(page);
      const ta = '#rsp-gallery .td-media-gallery__item:nth-child(2) .td-media-gallery__caption';
      const mo = '#rsp-gallery .td-media-gallery__item:nth-child(2) .td-media-gallery__edit'; // v0.81.0: the fields show on an open tile
      await page.locator(mo).scrollIntoViewIfNeeded();
      await tap(mo);
      await page.locator(ta).scrollIntoViewIfNeeded();
      await tap(ta);
      await page.keyboard.type('Chú thích');
      const m = await page.evaluate((s) => {
        const t = document.querySelector(s);
        const a = document.querySelector('#rsp-gallery .td-media-gallery__alt');
        const c = document.querySelector('#rsp-gallery .td-media-gallery__counter:not([hidden])');
        return { focused: document.activeElement === t, tag: t.localName, h: t.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(t).fontSize),
          altFs: parseFloat(getComputedStyle(a).fontSize), counterFs: c ? parseFloat(getComputedStyle(c).fontSize) : 0,
          cap: document.querySelector('#rsp-gallery').selection[1].usage.caption, vw: innerWidth, sw: document.documentElement.scrollWidth };
      }, ta);
      expect(m.focused && m.tag === 'textarea', `tap did not focus the caption (${m.tag})`);
      expect(m.h >= 44, `caption height ${m.h}`);
      expect(m.fs >= 16 && m.altFs >= 16, `font-size caption ${m.fs} / alt ${m.altFs}`);
      expect(m.counterFs >= 14, `counter font-size ${m.counterFs}`);
      expect(m.cap === 'Chú thích', `caption state ${JSON.stringify(m.cap)}`);
      expect(m.sw <= m.vw, `horizontal overflow ${m.sw} > ${m.vw}`);
    });

    // v0.54.0 (CHANGELOG v0.54.0 gate "touch"): every hint ≥ 14 px on a coarse pointer (footer note, host note, <td-hint>);
    // a tap on the toggle's state text flips it (it sits in the label); a tap on a link inside a <td-hint> child of a
    // checkbox does NOT tick it (the hint is outside the label)
    await it(tag, 'hints ≥ 14 px; tap on the state text flips the toggle; a link in a checkbox hint does not tick it', async () => {
      await load(page);
      await page.locator('#rsp-hint-table').scrollIntoViewIfNeeded();
      const fs = await page.evaluate(() => [...document.querySelectorAll('[data-section="hints"] :is(.td-field__note:not([hidden]), td-hint)')]
        .map((n) => [n.closest('[id]')?.id || n.localName, parseFloat(getComputedStyle(n).fontSize)]));
      for (const [id, f] of fs) expect(f >= 14, `${id} hint font-size ${f}`);
      expect(fs.length >= 5, `hints found: ${fs.length}`);
      const off = '#rsp-hint-table tr:nth-child(2) td-toggle';
      await tap(`${off} .td-switch__state`);
      await page.waitForTimeout(50);
      const on = await page.evaluate((s) => document.querySelector(s).checked, off);
      expect(on, 'tap on the state text did not flip the toggle');
      await page.evaluate(() => { const a = document.querySelector('#rsp-hint-checkbox td-hint a'); a.addEventListener('click', (e) => e.preventDefault()); });
      await page.locator('#rsp-hint-checkbox td-hint a').scrollIntoViewIfNeeded();
      await tap('#rsp-hint-checkbox td-hint a');
      await page.waitForTimeout(50);
      expect(!(await page.evaluate(() => document.getElementById('rsp-hint-checkbox').checked)), 'the hint link ticked the checkbox');
    });

    // v0.59.1: a tap on the start-side label flips the toggle (WebKit)
    await it(tag, 'label-position start: a tap on the label flips the toggle, the box is ≥ 44 px', async () => {
      await load(page);
      await page.locator('#rsp-lp-head').scrollIntoViewIfNeeded();
      const m = await page.evaluate(() => {
        const el = document.getElementById('rsp-lp-head');
        const box = el.querySelector('label').getBoundingClientRect();
        const l = el.querySelector('.td-switch__label').getBoundingClientRect();
        const c = el.querySelector('.td-switch__track').getBoundingClientRect();
        return { w: box.width, h: box.height, first: l.right <= c.left + 0.5, before: el.checked };
      });
      expect(m.w >= 43.5 && m.h >= 43.5, `hit box ${m.w}×${m.h}`);
      expect(m.first, 'label not before the track');
      await tap('#rsp-lp-head .td-switch__label');
      await page.waitForTimeout(50);
      expect((await page.evaluate(() => document.getElementById('rsp-lp-head').checked)) === !m.before, 'tap on the label did not flip the toggle');
    });

    await it(tag, 'card: one tap follows the link once (v0.95.0)', async () => {
      await load(page);
      await page.evaluate(() => { window.__hc = 0; window.addEventListener('hashchange', () => { window.__hc += 1; }); });
      await tap('#rsp-card-link');
      await page.waitForFunction(() => location.hash === '#album-tet-2026', null, { timeout: 5000 });
      await frames(page, 4);
      expect(await page.evaluate(() => window.__hc) === 1, `hashchange ×${await page.evaluate(() => window.__hc)}`);
    });

    await it(tag, 'carousel: next / prev by tap (v0.50.0)', async () => {
      await load(page);
      await tap('#rsp-carousel [data-td-carousel="next"]');
      await page.waitForFunction(() => document.querySelector('#rsp-carousel').index === 2, null, { timeout: 5000 });
      await tap('#rsp-carousel [data-td-carousel="prev"]');
      await page.waitForFunction(() => document.querySelector('#rsp-carousel').index === 0, null, { timeout: 5000 });
      expect(true, '');
    });

    await chipDensity(tag, page); // v0.141.0
    await buttonDensity(tag, page); // ADR 0059
    await controlMatrix(tag, page, syntheticInput(page));
    if (errors.length) failures.push(`${tag}: page errors — ${errors.slice(0, 3).join(' | ')}`);
  } finally {
    await context.close();
  }
}

const t0 = Date.now();
const cb = await chromium.launch();
const wb = await webkit.launch(await launchOptions('webkit', webkit)).catch((e) => { failures.push(`webkit: could not launch — ${e.message.split('\n')[0]}`); return null; });
try {
  await Promise.all([
    (async () => { await chromiumSemantics(cb); await lightboxSuite(cb); })(),
    wb ? webkitSmoke(wb) : Promise.resolve(),
  ]);
} finally {
  await cb.close();
  if (wb) await wb.close();
}
for (const n of notes) console.log(`note: ${n}`);
console.log(`touch lane: ${cases} cases, ${checks} checks, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
if (failures.length) {
  console.error(`\n${failures.length} failure(s):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log('touch lane: OK');
