import { expect } from '@esm-bundle/chai';
import './td-pagination.js';

// K-OVR-4 — td-pagination `layout="bar"` (opt-in): one row that never wraps; the info line is visually hidden below 720px
// (still the live region); below 360px the compact page-number form stays (no "57 / 200" status form). The default
// layout (no attribute) must be unchanged. Runs in Chromium, Firefox AND WebKit.
// DOM nodes are compared as booleans: a failing chai assertion carrying DOM nodes hangs the runner.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const host = document.createElement('div');
document.body.appendChild(host);
afterEach(() => { host.innerHTML = ''; });

/** fixed-width wrapper (left margin so an element sticking out LEFT stays measurable) */
function mount(width, attrs) {
  const wrap = document.createElement('div');
  wrap.style.setProperty('width', `${width}px`);
  wrap.style.setProperty('margin-left', '40px');
  host.appendChild(wrap);
  wrap.insertAdjacentHTML('beforeend', `<td-pagination ${attrs}></td-pagination>`);
  return { wrap, el: wrap.firstElementChild };
}

const visible = (node) => node.getClientRects().length > 0 && node.getBoundingClientRect().width > 0;
const seq = (el) => [...el.querySelectorAll('.td-pagination__pages > li')].filter(visible).map((li) => li.textContent.trim());
const COMPACT = ['1', '…', '7', '…', '516'];
const BIG = 'total-items="5160" items-per-page="10" current-page="7"';
const info = (el) => el.querySelector('.td-pagination__info');
const nav = (el) => el.querySelector('nav.td-pagination');
/** every visible control is on ONE row (same top, ±1px) */
function oneRow(el) {
  const tops = [...el.querySelectorAll('.td-pagination__nav, .td-pagination__page')].filter(visible)
    .map((b) => b.getBoundingClientRect().top);
  expect(tops.length > 0, 'controls visible').to.equal(true);
  expect(Math.max(...tops) - Math.min(...tops) <= 1, `one row (tops ${tops.join(',')})`).to.equal(true);
}
const insideWrap = (wrap, el) => {
  const w = wrap.getBoundingClientRect();
  const c = el.querySelector('.td-pagination__controls').getBoundingClientRect();
  return c.left >= w.left - 0.5 && c.right <= w.right + 0.5;
};
const hiddenInfo = (el) => {
  const r = info(el).getBoundingClientRect();
  return r.width <= 1.01 && r.height <= 1.01 && getComputedStyle(info(el)).clipPath !== 'none';
};

describe('K-OVR-4 — td-pagination layout="bar"', () => {
  for (const w of [280, 359, 360, 400, 479, 480, 600, 719, 720, 800]) {
    it(`bar @${w}px: one row, contained, never wraps (516 pages)`, async () => {
      const { wrap, el } = mount(w, `layout="bar" ${BIG}`);
      await frame();
      expect(getComputedStyle(nav(el)).flexWrap).to.equal('nowrap');
      expect(getComputedStyle(el.querySelector('.td-pagination__controls')).flexWrap).to.equal('nowrap');
      expect(getComputedStyle(el.querySelector('.td-pagination__pages')).flexWrap).to.equal('nowrap');
      oneRow(el);
      expect(insideWrap(wrap, el), 'controls inside the bar').to.equal(true);
      // the nav itself is one line tall: no second row of any kind
      expect(nav(el).getBoundingClientRect().height <= 2 * Math.ceil(parseFloat(getComputedStyle(el).fontSize) * 3), 'nav height').to.equal(true);
      expect(nav(el).getBoundingClientRect().height < 60, 'nav is one row tall').to.equal(true);
    });
  }

  it('bar @200px (narrower than the compact form): still ONE row, nothing off the inline-start edge', async () => {
    const { wrap, el } = mount(200, `layout="bar" ${BIG}`);
    await frame();
    oneRow(el);
    const w = wrap.getBoundingClientRect();
    const first = el.querySelector('.td-pagination__nav--prev').getBoundingClientRect();
    expect(first.left >= w.left - 0.5, 'prev button not off the left edge').to.equal(true);
  });

  it('info: visually hidden below 720px but still the aria-live region; visible (one line) from 720px', async () => {
    for (const [w, hidden] of [[200, true], [359, true], [479, true], [719, true], [720, false], [800, false]]) {
      const { el } = mount(w, `layout="bar" ${BIG}`);
      await frame();
      expect(hiddenInfo(el), `@${w} hidden=${hidden}`).to.equal(hidden);
      expect(info(el).getAttribute('aria-live'), 'still live').to.equal('polite');
      expect(info(el).textContent).to.equal('Hiển thị 61-70 / 5160 mục');
      expect(getComputedStyle(info(el)).display).to.not.equal('none');
      expect(getComputedStyle(info(el)).visibility).to.equal('visible');
      host.innerHTML = '';
    }
  });

  it('info stays one line (ellipsis) when the bar is narrow but >= 720px', async () => {
    const { el } = mount(720, `layout="bar" item-label="${'mục rất dài '.repeat(12)}" ${BIG}`);
    await frame();
    expect(hiddenInfo(el)).to.equal(false);
    const i = info(el);
    expect(i.scrollWidth > i.clientWidth, 'truncated').to.equal(true);
    expect(getComputedStyle(i).textOverflow).to.equal('ellipsis');
    oneRow(el);
    expect(nav(el).getBoundingClientRect().height < 60).to.equal(true);
  });

  it('compact page-number form stays below 360px (no status form); sequence matches the 360-479 form', async () => {
    for (const w of [280, 359, 360, 400, 479]) {
      const { el } = mount(w, `layout="bar" ${BIG}`);
      await frame();
      expect(visible(el.querySelector('.td-pagination__status')), `@${w} status hidden`).to.equal(false);
      expect(seq(el).join(' ')).to.equal(COMPACT.join(' '));
      host.innerHTML = '';
    }
  });

  it('>= 480px: the full window (not the compact one), in the bar', async () => {
    const { el } = mount(600, `layout="bar" ${BIG}`);
    await frame();
    expect(seq(el).join(' ')).to.equal('1 … 5 6 7 8 9 … 516');
  });

  it('touch-sized controls (--td-pagination-item-size 2.75rem) still fit one row at 360px', async () => {
    const { wrap, el } = mount(360, `layout="bar" ${BIG}`);
    el.style.setProperty('--td-pagination-item-size', '2.75rem');
    await frame();
    oneRow(el);
    expect(insideWrap(wrap, el)).to.equal(true);
  });

  it('hide-single-page + bar: one page → the info line is the only content and stays visible at every width', async () => {
    for (const w of [200, 400, 800]) {
      const { el } = mount(w, 'layout="bar" hide-single-page total-items="4" items-per-page="10"');
      await frame();
      expect(hiddenInfo(el), `@${w}`).to.equal(false);
      expect(info(el).getBoundingClientRect().width > 20).to.equal(true);
      expect(el.querySelector('.td-pagination__controls').hidden).to.equal(true);
      host.innerHTML = '';
    }
  });

  it('page changes keep the bar (controls rebuilt, layout attribute untouched, still one row)', async () => {
    const { el } = mount(360, `layout="bar" ${BIG}`);
    await frame();
    el.setPage(300);
    await frame();
    expect(el.getAttribute('layout')).to.equal('bar');
    expect(seq(el).join(' ')).to.equal('1 … 300 … 516');
    oneRow(el);
  });

  it('property: layout reads "bar" | "default"; setting it toggles the attribute and the layout (no re-render)', async () => {
    const { el } = mount(400, BIG);
    await frame();
    expect(el.layout).to.equal('default');
    const navBefore = nav(el);
    el.layout = 'bar';
    expect(el.getAttribute('layout')).to.equal('bar');
    expect(el.layout).to.equal('bar');
    expect(getComputedStyle(nav(el)).flexWrap).to.equal('nowrap');
    expect(nav(el) === navBefore, 'nav kept').to.equal(true);
    el.layout = 'nonsense';
    expect(el.hasAttribute('layout')).to.equal(false);
    expect(getComputedStyle(nav(el)).flexWrap).to.equal('wrap');
  });

  it('DEFAULT layout is unchanged: wraps (flex-wrap), info on its own row < 480, status form < 360, no truncation', async () => {
    const a = mount(300, BIG);
    await frame();
    expect(getComputedStyle(nav(a.el)).flexWrap).to.equal('wrap');
    expect(visible(a.el.querySelector('.td-pagination__status'))).to.equal(true);   // "7 / 516" status form
    expect(visible(a.el.querySelector('.td-pagination__pages'))).to.equal(false);
    expect(hiddenInfo(a.el)).to.equal(true);                                        // visually hidden at < 360 (as before)
    host.innerHTML = '';
    const b = mount(400, BIG);
    await frame();
    expect(seq(b.el).join(' ')).to.equal(COMPACT.join(' '));
    expect(visible(info(b.el))).to.equal(true);                                       // visible in the default layout < 720
    expect(getComputedStyle(info(b.el)).flexGrow).to.equal('1');                       // own row (flex: 1 0 100%)
    expect(info(b.el).getBoundingClientRect().bottom <= b.el.querySelector('.td-pagination__controls').getBoundingClientRect().top + 1).to.equal(true);
    expect(getComputedStyle(info(b.el)).textOverflow).to.equal('clip');
    host.innerHTML = '';
    const c = mount(800, BIG);
    await frame();
    expect(getComputedStyle(info(c.el)).whiteSpace).to.equal('normal');
    expect(getComputedStyle(c.el.querySelector('.td-pagination__controls')).flexWrap).to.equal('wrap');
  });
});
