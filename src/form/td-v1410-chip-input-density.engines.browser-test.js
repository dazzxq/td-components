import { expect } from '@esm-bundle/chai';
// NO static import of the component: the PHP SSR shells are measured BEFORE <td-chip-input> is defined (dynamic import below).

// v0.141.0 — <td-chip-input density="compact"> (ADR 0051, amends ADR 0019) in Chromium, Firefox AND WebKit. Opt-in per
// instance: under a coarse pointer the box / chip / input row keep the DESKTOP metrics (box = --td-field-h-md, chip and
// input = --td-chip-h, remove button 24 × 24), the input text stays ≥ 16px (iOS zoom), the portaled options keep 44px; the
// SSR shell (PHP td_multiselect element mode, 'density' => 'compact') keeps the desktop height before the upgrade, so the
// upgrade does not move a one-row box. A fine pointer: compact = no change. An ancestor attribute never turns it on.
//
// `(pointer: coarse)` cannot be emulated through web-test-runner (emulateMedia has no pointer feature; a matchMedia stub
// only reaches JS): the td.css media rules carrying td-chip-input selectors are switched to `all` IN PLACE (same cascade
// position) and put back afterwards — the pattern of src/form/td-v069-button-plain.engines.browser-test.js. The real-device
// version is test/touch/touch.spec.mjs (Chromium hasTouch + isMobile, WebKit iPhone 13: "chip-input density").
// The PHP markup is EXACTLY what php/td.php prints (test/ssr/fixtures/multiselect.html, case m-compact; kept fresh by
// test/php/td-ssr-multiselect.test.js). DOM nodes are compared as booleans (a failing chai assertion carrying DOM nodes
// hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
await document.fonts?.ready;

const raf = () => new Promise((r) => requestAnimationFrame(r));
async function until(fn, label, max = 180) {
  for (let i = 0; i < max; i++) { if (fn()) return; await raf(); }
  throw new Error(`timeout: ${label}`);
}

/**
 * Switch every td.css media rule whose media text matches `mediaRe` and that carries a child rule accepted by
 * `hasSelector` to `all`, in place. Returns how many rules were found and a `restore()`.
 */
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
/** the chip-input coarse rules: `(pointer: coarse)` and `(pointer: coarse) and (scripting: enabled)` */
const coarse = () => switchMedia(/pointer:\s*coarse/, (s) => s.includes('td-chip-input'));

/** a length token resolved by the engine (probe through CSSOM, CSP-safe) */
function px(value) {
  const p = document.createElement('div');
  p.style.setProperty('height', value);
  document.body.appendChild(p);
  const h = p.getBoundingClientRect().height;
  p.remove();
  return h;
}
const FIELD_H = px('var(--td-field-h-md)');
const CHIP_H = px('var(--td-chip-h)');
const TOUCH = px('var(--td-touch-min)');
const h = (el) => el.getBoundingClientRect().height;
const w = (el) => el.getBoundingClientRect().width;
const near = (a, b, tol = 0.5) => Math.abs(a - b) <= tol;

// ---------------------------------------------------------------- PHP SSR shells, before define ----------------------
const FIXTURE = await (await fetch('/test/ssr/fixtures/multiselect.html')).text();
const ssrRoot = document.createElement('div');
ssrRoot.innerHTML = FIXTURE;
document.body.appendChild(ssrRoot);
const shell = (id) => ssrRoot.querySelector(`form[data-case="${id}"] td-chip-input`);
const shellSelect = (id) => shell(id).querySelector('select');
// the other cases are not needed here (keep only the two shells measured)
for (const f of ssrRoot.querySelectorAll('form[data-case]')) if (!['m-compact', 'm-basic'].includes(f.dataset.case)) f.remove();
for (const n of [...ssrRoot.children]) if (!n.matches('form[data-case]')) n.remove();

const pre = { fine: {}, coarse: {} };
pre.defined = !!customElements.get('td-chip-input');
pre.attr = shell('m-compact').getAttribute('density');
pre.fine.compact = h(shellSelect('m-compact'));
pre.fine.basic = h(shellSelect('m-basic'));
{
  const sw = coarse();
  pre.count = sw.count;
  pre.coarse.compact = h(shellSelect('m-compact'));
  pre.coarse.basic = h(shellSelect('m-basic'));
  pre.coarse.compactFont = parseFloat(getComputedStyle(shellSelect('m-compact')).fontSize);
  sw.restore();
}

await import('./td-chip-input.js');
await until(() => !!shell('m-compact').querySelector('.td-chip-input__box .td-chip-input__chip'), 'm-compact upgraded with its chip');
await raf();
const post = {};
post.fineBox = h(shell('m-compact').querySelector('.td-chip-input__box'));
{
  const sw = coarse();
  post.coarseBox = h(shell('m-compact').querySelector('.td-chip-input__box'));
  post.coarseBasicBox = h(shell('m-basic').querySelector('.td-chip-input__box'));
  sw.restore();
}
ssrRoot.remove();

// ---------------------------------------------------------------- helpers ------------------------------------------
const stage = document.createElement('div');
stage.style.setProperty('width', '360px');
document.body.appendChild(stage);
let restore = null;
afterEach(() => {
  if (restore) { restore(); restore = null; }
  for (const el of stage.querySelectorAll('td-chip-input')) el.close?.();
  stage.replaceChildren();
});
const OPTIONS = [{ value: 'php', label: 'PHP' }, { value: 'js', label: 'JS' }, { value: 'css', label: 'CSS' }];

/** `<td-chip-input>` with two chips (one row), optionally wrapped; resolves once rendered */
async function mount(attrs = '', wrap = '') {
  stage.insertAdjacentHTML('beforeend', wrap
    ? `<div ${wrap}><td-chip-input aria-label="Thẻ" min-chars="0" value='["php","js"]' ${attrs}></td-chip-input></div>`
    : `<td-chip-input aria-label="Thẻ" min-chars="0" value='["php","js"]' ${attrs}></td-chip-input>`);
  const el = stage.querySelector('td-chip-input:last-of-type') || stage.lastElementChild.querySelector('td-chip-input');
  el.options = OPTIONS.map((o) => ({ ...o }));
  await until(() => el.querySelectorAll('.td-chip-input__chip').length === 2, 'two chips');
  await raf();
  return el;
}
function metrics(el) {
  const input = el.querySelector('.td-chip-input__input');
  const remove = el.querySelector('.td-chip-input__remove');
  return {
    box: h(el.querySelector('.td-chip-input__box')),
    chip: h(el.querySelector('.td-chip-input__chip')),
    removeW: w(remove),
    removeH: h(remove),
    input: h(input),
    font: parseFloat(getComputedStyle(input).fontSize),
  };
}
const fmt = (m) => JSON.stringify(m);

// ---------------------------------------------------------------- tests ---------------------------------------------
describe('v0.141.0 chip-input density="compact" — SSR shell (PHP td_multiselect element mode)', () => {
  it('the PHP shell carries density="compact" and is measured before the element is defined', () => {
    expect(pre.defined, 'td-chip-input not yet defined while measuring').to.equal(false);
    expect(pre.attr).to.equal('compact');
    expect(pre.count, 'coarse rules switched').to.be.at.least(2);
  });

  it('fine pointer: the compact shell = the default shell = the desktop field height', () => {
    expect(near(pre.fine.compact, FIELD_H), `compact ${pre.fine.compact} vs ${FIELD_H}`).to.equal(true);
    expect(near(pre.fine.compact, pre.fine.basic), `compact ${pre.fine.compact} vs default ${pre.fine.basic}`).to.equal(true);
  });

  it('coarse pointer: the default shell is 44px, the compact shell keeps the desktop height, its text stays ≥ 16px', () => {
    expect(near(pre.coarse.basic, TOUCH), `default shell ${pre.coarse.basic}`).to.equal(true);
    expect(near(pre.coarse.compact, FIELD_H), `compact shell ${pre.coarse.compact} vs ${FIELD_H}`).to.equal(true);
    expect(pre.coarse.compactFont, 'compact shell font').to.be.at.least(16);
  });

  it('coarse pointer: the upgrade keeps the compact box height (one chip row) — the default box grows', () => {
    expect(near(post.coarseBox, pre.coarse.compact), `box after ${post.coarseBox} vs shell ${pre.coarse.compact}`).to.equal(true);
    expect(near(post.coarseBox, post.fineBox), `coarse ${post.coarseBox} vs fine ${post.fineBox}`).to.equal(true);
    expect(post.coarseBasicBox, 'default upgraded box').to.be.at.least(TOUCH);
  });
});

describe('v0.141.0 chip-input density="compact" — the element', () => {
  it('fine pointer: compact changes nothing (box / chip / remove / input / font)', async () => {
    const a = metrics(await mount());
    const b = metrics(await mount('density="compact"'));
    expect(fmt(b), `compact ${fmt(b)} vs default ${fmt(a)}`).to.equal(fmt(a));
    expect(near(a.box, FIELD_H) && near(a.chip, CHIP_H), fmt(a)).to.equal(true);
  });

  it('coarse pointer, default: box / chip ≥ 44px, remove 44 × 44, input text ≥ 16px (ADR 0019 unchanged)', async () => {
    restore = coarse().restore;
    const m = metrics(await mount());
    expect(m.box, fmt(m)).to.be.at.least(TOUCH);
    expect(m.chip, fmt(m)).to.be.at.least(TOUCH - 0.5);
    expect(near(m.removeW, TOUCH) && near(m.removeH, TOUCH), fmt(m)).to.equal(true);
    expect(m.font, fmt(m)).to.be.at.least(16);
  });

  it('coarse pointer, compact: box = desktop field height, chip / input = --td-chip-h, remove 24 × 24, text ≥ 16px', async () => {
    const fine = metrics(await mount('density="compact"'));
    stage.replaceChildren();
    restore = coarse().restore;
    const m = metrics(await mount('density="compact"'));
    expect(near(m.box, FIELD_H), `box ${fmt(m)}`).to.equal(true);
    expect(near(m.box, fine.box), `row not taller than desktop: ${m.box} vs ${fine.box}`).to.equal(true);
    expect(near(m.chip, CHIP_H), `chip ${fmt(m)}`).to.equal(true);
    expect(near(m.removeW, 24) && near(m.removeH, 24), `remove ${fmt(m)}`).to.equal(true);
    expect(near(m.input, CHIP_H), `input ${fmt(m)}`).to.equal(true);
    expect(m.font, `font ${fmt(m)}`).to.be.at.least(16);
  });

  it('coarse pointer, compact: the portaled options keep 44px', async () => {
    restore = coarse().restore;
    const el = await mount('density="compact"');
    el.open();
    await until(() => !!el._menuElement && el._menuElement.querySelectorAll('.td-chip-input__option').length > 0, 'options shown');
    await raf();
    const rows = [...el._menuElement.querySelectorAll('.td-chip-input__option')].map(h);
    expect(rows.every((x) => x >= TOUCH - 0.5), `option heights ${rows}`).to.equal(true);
  });

  it('coarse pointer: an ANCESTOR density="compact" does not turn it on (only the host attribute)', async () => {
    restore = coarse().restore;
    const m = metrics(await mount('', 'density="compact"'));
    expect(m.box, fmt(m)).to.be.at.least(TOUCH);
    expect(near(m.removeW, TOUCH) && near(m.removeH, TOUCH), fmt(m)).to.equal(true);
  });

  it('property density reflects the attribute; any other value = the default metrics; applies in place (no re-render)', async () => {
    restore = coarse().restore;
    const el = await mount();
    const input = el.querySelector('.td-chip-input__input');
    expect(el.density).to.equal('');
    el.density = 'compact';
    expect(el.getAttribute('density')).to.equal('compact');
    expect(el.density).to.equal('compact');
    await raf();
    expect(near(metrics(el).box, FIELD_H), fmt(metrics(el))).to.equal(true);
    expect(el.querySelector('.td-chip-input__input') === input, 'same input node (CSS only)').to.equal(true);
    el.density = 'Compact';
    expect(el.density, 'unknown value reads as default').to.equal('');
    await raf();
    expect(metrics(el).box, 'unknown value = default metrics').to.be.at.least(TOUCH);
    el.density = null;
    expect(el.hasAttribute('density')).to.equal(false);
  });
});
