import { expect } from '@esm-bundle/chai';
// NO static import of the components: the hand-written hosts are measured BEFORE they are defined (dynamic import below).

// ADR 0059 — density="compact" | "field" on <td-button> and <td-action-button> in Chromium, Firefox AND WebKit. Opt-in per
// instance (a host attribute; an ancestor attribute never turns it on). Default = ADR 0019 unchanged: 44px on a coarse
// pointer. compact (coarse only): the desktop heights / squares, desktop radius, hit region ≥ 24 × 24. field: height / square =
// --td-field-h-sm|md|lg on every pointer, max(…, 44px) on a coarse pointer (44 / 44 / 48), height only for td-button. The
// hand-written host reserves the same field height before the upgrade.
//
// `(pointer: coarse)` cannot be emulated through web-test-runner (emulateMedia has no pointer feature): the td.css media rules
// carrying button selectors are switched to `all` IN PLACE and put back afterwards (the pattern of
// src/form/td-v1410-chip-input-density.engines.browser-test.js). The real-device version is test/touch/touch.spec.mjs
// ("button density"). Numbers are compared as numbers (a failing chai assertion carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
await document.fonts?.ready;

const raf = () => new Promise((r) => requestAnimationFrame(r));
const near = (a, b, tol = 0.5) => Math.abs(a - b) <= tol;

function switchMedia(mediaRe, hasSelector) {
  const sheet = [...document.styleSheets].find((x) => x.href && x.href.endsWith('/td.css'));
  const rules = [];
  const walk = (list) => {
    for (const r of list) {
      if (r.media && mediaRe.test(r.media.mediaText) && [...r.cssRules].some((x) => hasSelector(x.selectorText || ''))) rules.push(r);
      else if (r.cssRules) walk(r.cssRules);
    }
  };
  walk(sheet.cssRules);
  const orig = rules.map((r) => r.media.mediaText);
  rules.forEach((r) => { r.media.mediaText = 'all'; });
  return { count: rules.length, restore: () => rules.forEach((r, i) => { r.media.mediaText = orig[i]; }) };
}
/** the button coarse rules: default (.td-btn / action square) and the density ones */
const coarse = () => switchMedia(/pointer:\s*coarse/, (s) => /td-btn|td-button|td-action-button/.test(s));

function px(value) {
  const p = document.createElement('div');
  p.style.setProperty('height', value);
  document.body.appendChild(p);
  const h = p.getBoundingClientRect().height;
  p.remove();
  return h;
}
const FIELD = { sm: px('var(--td-field-h-sm)'), md: px('var(--td-field-h-md)'), lg: px('var(--td-field-h-lg)') };
const TOUCH = px('var(--td-touch-min)');
const rect = (el) => el.getBoundingClientRect();
const SIZES = ['sm', 'md', 'lg'];

// ---------------------------------------------------------------- hand-written hosts, before define ------------------
const pre = { defined: !!customElements.get('td-button') || !!customElements.get('td-action-button'), fine: {}, coarse: {} };
const shells = document.createElement('div');
shells.style.setProperty('width', '600px');
document.body.appendChild(shells);
for (const size of SIZES) {
  shells.insertAdjacentHTML('beforeend', `<td-button id="pb-${size}" size="${size}" density="field">Lọc</td-button>`
    + `<td-button id="pb-d-${size}" size="${size}">Lọc</td-button>`
    + `<td-action-button id="pa-${size}" size="${size}" density="field" action="edit"></td-action-button>`);
}
const measureShells = (into) => {
  for (const size of SIZES) {
    into['btn-' + size] = rect(document.getElementById('pb-' + size)).height;
    into['btnDefault-' + size] = rect(document.getElementById('pb-d-' + size)).height;
    const a = rect(document.getElementById('pa-' + size));
    into['act-' + size] = [a.width, a.height];
  }
};
measureShells(pre.fine);
{
  const sw = coarse();
  pre.count = sw.count;
  measureShells(pre.coarse);
  sw.restore();
}
shells.remove();

await import('./td-button.js');
await import('./td-action-button.js');

// ---------------------------------------------------------------- helpers ------------------------------------------
const stage = document.createElement('div');
stage.style.setProperty('width', '700px');
document.body.appendChild(stage);
let restore = null;
afterEach(() => {
  if (restore) { restore(); restore = null; }
  stage.replaceChildren();
});

/** mount td-button (one per size) with the attributes; resolves with { sm, md, lg } controls */
async function mountButtons(attrs = '', wrap = '', inner = 'Lưu') {
  const html = SIZES.map((s) => `<td-button size="${s}" ${attrs}>${inner}</td-button>`).join('');
  stage.insertAdjacentHTML('beforeend', wrap ? `<div ${wrap}>${html}</div>` : html);
  const hosts = [...stage.querySelectorAll('td-button')].slice(-3);
  await Promise.all(hosts.map(async (h) => { while (!h.querySelector(':scope > .td-btn')) await raf(); }));
  await raf();
  return Object.fromEntries(hosts.map((h, i) => [SIZES[i], h.querySelector(':scope > .td-btn')]));
}
async function mountActions(attrs = '', wrap = '') {
  const html = SIZES.map((s) => `<td-action-button size="${s}" action="edit" ${attrs}></td-action-button>`).join('');
  stage.insertAdjacentHTML('beforeend', wrap ? `<div ${wrap}>${html}</div>` : html);
  const hosts = [...stage.querySelectorAll('td-action-button')].slice(-3);
  await Promise.all(hosts.map(async (h) => { while (!h.querySelector(':scope > .td-btn')) await raf(); }));
  await raf();
  return Object.fromEntries(hosts.map((h, i) => [SIZES[i], h.querySelector(':scope > .td-btn')]));
}
const heights = (c) => SIZES.map((s) => rect(c[s]).height);
const squares = (c) => SIZES.map((s) => [rect(c[s]).width, rect(c[s]).height]);
const fmt = (v) => JSON.stringify(v);

// ---------------------------------------------------------------- tests ---------------------------------------------
describe('ADR 0059 density — hand-written hosts before the upgrade', () => {
  it('measured before define; the coarse rules were found', () => {
    expect(pre.defined, 'not yet defined while measuring').to.equal(false);
    expect(pre.count, 'coarse rules switched').to.be.at.least(2);
  });

  it('fine pointer: a field host reserves the field height (td-button) / the field square (td-action-button)', () => {
    for (const s of SIZES) {
      expect(near(pre.fine['btn-' + s], FIELD[s]), `btn ${s}: ${pre.fine['btn-' + s]} vs ${FIELD[s]}`).to.equal(true);
      expect(near(pre.fine['act-' + s][0], FIELD[s]) && near(pre.fine['act-' + s][1], FIELD[s]), `act ${s}: ${fmt(pre.fine['act-' + s])}`).to.equal(true);
    }
  });

  it('coarse pointer: a field host reserves max(field, 44px) = 44 / 44 / 48; a default host is untouched', () => {
    for (const s of SIZES) {
      const want = Math.max(FIELD[s], TOUCH);
      expect(near(pre.coarse['btn-' + s], want), `btn ${s}: ${pre.coarse['btn-' + s]} vs ${want}`).to.equal(true);
      expect(near(pre.coarse['act-' + s][0], want) && near(pre.coarse['act-' + s][1], want), `act ${s}: ${fmt(pre.coarse['act-' + s])}`).to.equal(true);
      expect(near(pre.coarse['btnDefault-' + s], pre.fine['btnDefault-' + s]), 'default host reservation unchanged').to.equal(true);
    }
  });

  it('the upgrade does not move a field host (coarse and fine)', async () => {
    const c = await mountButtons('density="field"');
    const a = await mountActions('density="field"');
    expect(heights(c).every((h, i) => near(h, FIELD[SIZES[i]])), fmt(heights(c))).to.equal(true);
    expect(squares(a).every(([w, h], i) => near(w, FIELD[SIZES[i]]) && near(h, FIELD[SIZES[i]])), fmt(squares(a))).to.equal(true);
    stage.replaceChildren();
    restore = coarse().restore;
    const c2 = await mountButtons('density="field"');
    const a2 = await mountActions('density="field"');
    const want = SIZES.map((s) => Math.max(FIELD[s], TOUCH));
    expect(heights(c2).every((h, i) => near(h, want[i])), fmt(heights(c2))).to.equal(true);
    expect(squares(a2).every(([w, h], i) => near(w, want[i]) && near(h, want[i])), fmt(squares(a2))).to.equal(true);
    for (const s of SIZES) {
      expect(near(pre.coarse['btn-' + s], rect(c2[s]).height), `btn ${s} shell vs upgraded`).to.equal(true);
    }
  });
});

describe('ADR 0059 density — td-button', () => {
  it('fine pointer: compact = default = 32 / 40 / 48; field = the field height tokens (same numbers by default)', async () => {
    const d = heights(await mountButtons());
    const c = heights(await mountButtons('density="compact"'));
    const f = heights(await mountButtons('density="field"'));
    expect(fmt(c)).to.equal(fmt(d));
    expect(d.every((h, i) => near(h, [32, 40, 48][i])), fmt(d)).to.equal(true);
    expect(f.every((h, i) => near(h, FIELD[SIZES[i]])), fmt(f)).to.equal(true);
  });

  it('field follows the site field-height tokens on a fine pointer (and keeps 44px on touch)', async () => {
    const wrap = 'style="--td-field-h-md: 56px; --td-field-h-sm: 36px"';
    const f = heights(await mountButtons('density="field"', wrap));
    expect(near(f[1], 56) && near(f[0], 36), fmt(f)).to.equal(true);
    const d = heights(await mountButtons('', wrap));
    expect(near(d[1], 40) && near(d[0], 32), 'default ignores the field tokens ' + fmt(d)).to.equal(true);
    stage.replaceChildren();
    restore = coarse().restore;
    const small = 'style="--td-field-h-md: 36px; --td-field-h-sm: 28px"';
    const t = heights(await mountButtons('density="field"', small));
    expect(near(t[1], TOUCH) && near(t[0], TOUCH), 'touch floor ' + fmt(t)).to.equal(true);
  });

  it('coarse pointer, default: every size is 44px (ADR 0019 unchanged); an ancestor attribute changes nothing', async () => {
    restore = coarse().restore;
    const d = heights(await mountButtons());
    const anc = heights(await mountButtons('', 'density="compact"'));
    const ancField = heights(await mountButtons('', 'density="field"'));
    expect(d.every((h) => near(h, TOUCH)), fmt(d)).to.equal(true);
    expect(fmt(anc)).to.equal(fmt(d));
    expect(fmt(ancField)).to.equal(fmt(d));
    // an unknown value is the default too
    const bad = heights(await mountButtons('density="comfortable"'));
    expect(fmt(bad)).to.equal(fmt(d));
  });

  it('coarse pointer, compact: 32 / 40 / 48, desktop radius, hit region ≥ 24 × 24 even for a short plain label', async () => {
    const fine = await mountButtons('density="compact"');
    const fineRadius = SIZES.map((s) => getComputedStyle(fine[s]).borderRadius);
    stage.replaceChildren();
    restore = coarse().restore;
    const def = await mountButtons();
    const c = await mountButtons('density="compact"');
    expect(heights(c).every((h, i) => near(h, [32, 40, 48][i])), fmt(heights(c))).to.equal(true);
    expect(SIZES.map((s) => getComputedStyle(c[s]).borderRadius).join(), 'desktop radius').to.equal(fineRadius.join());
    expect(getComputedStyle(def.md).borderRadius, 'default stays a capsule').to.not.equal(getComputedStyle(c.md).borderRadius);
    const plain = await mountButtons('density="compact" variant="plain"', '', 'Ok');
    for (const s of SIZES) {
      const r = rect(plain[s]);
      expect(r.width >= 23.5 && r.height >= 31.5, `plain ${s} ${r.width}x${r.height}`).to.equal(true);
    }
    const ghostIcon = await mountButtons('density="compact" variant="ghost" icon="x" aria-label="Đóng"', '', '');
    for (const s of SIZES) {
      const r = rect(ghostIcon[s]);
      expect(r.width >= 23.5 && r.height >= 31.5, `icon-only ${s} ${r.width}x${r.height}`).to.equal(true);
    }
  });

  it('coarse pointer, field: max(field, 44px) = 44 / 44 / 48; height only (radius = the default capsule)', async () => {
    restore = coarse().restore;
    const def = await mountButtons();
    const f = await mountButtons('density="field"');
    expect(heights(f).every((h, i) => near(h, Math.max(FIELD[SIZES[i]], TOUCH))), fmt(heights(f))).to.equal(true);
    expect(SIZES.map((s) => getComputedStyle(f[s]).borderRadius).join()).to.equal(SIZES.map((s) => getComputedStyle(def[s]).borderRadius).join());
  });

  it('link mode (href) follows the same density', async () => {
    restore = coarse().restore;
    stage.insertAdjacentHTML('beforeend', '<td-button href="/x" density="compact">Link</td-button>');
    const a = stage.lastElementChild;
    while (!a.querySelector(':scope > a.td-btn')) await raf();
    expect(near(rect(a.querySelector('a.td-btn')).height, 40), String(rect(a.querySelector('a.td-btn')).height)).to.equal(true);
  });
});

describe('ADR 0059 density — td-action-button', () => {
  it('fine pointer: compact = default = 32 / 36 / 40 squares; field = the field squares', async () => {
    const d = squares(await mountActions());
    const c = squares(await mountActions('density="compact"'));
    const f = squares(await mountActions('density="field"'));
    expect(fmt(c)).to.equal(fmt(d));
    expect(d.every(([w, h], i) => near(w, [32, 36, 40][i]) && near(h, [32, 36, 40][i])), fmt(d)).to.equal(true);
    expect(f.every(([w, h], i) => near(w, FIELD[SIZES[i]]) && near(h, FIELD[SIZES[i]])), fmt(f)).to.equal(true);
  });

  it('coarse pointer, default: 44 × 44 for every size; ancestor attribute and unknown value change nothing', async () => {
    restore = coarse().restore;
    const d = squares(await mountActions());
    expect(d.every(([w, h]) => near(w, TOUCH) && near(h, TOUCH)), fmt(d)).to.equal(true);
    expect(fmt(squares(await mountActions('', 'density="compact"')))).to.equal(fmt(d));
    expect(fmt(squares(await mountActions('density="tiny"')))).to.equal(fmt(d));
  });

  it('coarse pointer, compact: the desktop squares 32 / 36 / 40 (≥ 24 × 24, never below the 32px scale)', async () => {
    restore = coarse().restore;
    const c = squares(await mountActions('density="compact"'));
    expect(c.every(([w, h], i) => near(w, [32, 36, 40][i]) && near(h, [32, 36, 40][i])), fmt(c)).to.equal(true);
    expect(c.every(([w, h]) => w >= 32 && h >= 32), fmt(c)).to.equal(true);
  });

  it('coarse pointer, compact: a site token below the 32px scale cannot shrink it (clamped); a larger token still grows it', async () => {
    restore = coarse().restore;
    const small = squares(await mountActions('density="compact"', 'style="--td-action-btn-size-sm: 20px; --td-action-btn-size-md: 24px; --td-action-btn-size-lg: 28px"'));
    expect(small.every(([w, h]) => near(w, 32) && near(h, 32)), fmt(small)).to.equal(true);
    const big = squares(await mountActions('density="compact"', 'style="--td-action-btn-size-md: 48px"'));
    expect(near(big[1][0], 48) && near(big[1][1], 48), fmt(big)).to.equal(true);
  });

  it('coarse pointer, field: still square, max(field, 44px) = 44 / 44 / 48', async () => {
    restore = coarse().restore;
    const f = squares(await mountActions('density="field"'));
    expect(f.every(([w, h], i) => near(w, h) && near(w, Math.max(FIELD[SIZES[i]], TOUCH))), fmt(f)).to.equal(true);
  });

  it('the icon size is not touched by density', async () => {
    restore = coarse().restore;
    const d = await mountActions();
    const c = await mountActions('density="compact"');
    const icon = (x) => SIZES.map((s) => rect(x[s].querySelector('.td-btn__icon svg') || x[s].querySelector('.td-btn__icon')).width);
    expect(fmt(icon(c))).to.equal(fmt(icon(d)));
  });
});
