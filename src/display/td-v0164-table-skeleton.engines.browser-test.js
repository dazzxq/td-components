import { expect } from '@esm-bundle/chai';
import { TdTable } from './td-table.js';

// v0.164.0 (garagesale) — td-table loading skeleton shape: token --td-table-skeleton-row-size, column
// `skeleton: { lead, width }`, token --td-table-skeleton-lead-size, and `loading-reserve-pagination` (the footer keeps its
// height while loading; server mode without total-items reserves a one-page placeholder). Chromium, Firefox, WebKit.
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = '/td.css';
document.head.appendChild(css);
await new Promise((r) => { css.onload = r; css.onerror = r; });

const root = document.createElement('div');
root.style.width = '720px';
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const frames = async (n = 3) => { for (let i = 0; i < n; i++) await raf(); };

const ROWS = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `Dòng ${i + 1}`, qty: i }));
const COLS = (extra = {}) => [{ key: 'name', label: 'Tên', ...extra }, { key: 'qty', label: 'SL' }];

afterEach(() => { root.innerHTML = ''; });

async function mk(attrs = '', { columns = COLS(), data = ROWS, props = {}, vars = {} } = {}) {
  const el = document.createElement('td-table');
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  root.appendChild(el);
  el.columns = columns;
  el.data = data;
  for (const [k, v] of Object.entries(props)) el[k] = v;
  for (const m of attrs.split(/\s+/).filter(Boolean)) {
    const [k, v = ''] = m.split('=');
    el.setAttribute(k, v.replace(/"/g, ''));
  }
  await frames();
  return el;
}
const footer = (el) => el.querySelector('.td-table__footer');
const skelCells = (el) => [...el.querySelectorAll('tbody .td-table__row--skeleton > .td-table__cell')];

describe('v0.164.0 td-table skeleton shape', () => {
  it('token --td-table-skeleton-row-size sets the skeleton cell block-size; unset = content height', async () => {
    const plain = await mk('loading');
    const auto = skelCells(plain)[0].getBoundingClientRect().height;
    expect(auto).to.be.lessThan(80);
    root.innerHTML = '';
    const sized = await mk('loading', { vars: { '--td-table-skeleton-row-size': '117px' } });
    for (const c of skelCells(sized)) expect(Math.round(c.getBoundingClientRect().height)).to.equal(117);
  });

  it('column skeleton.lead renders a circle / square sized by --td-table-skeleton-lead-size (default 2rem)', async () => {
    const el = await mk('loading', { columns: COLS({ skeleton: { lead: 'circle' } }) });
    const lead = el.querySelector('.td-table__skeleton-lead--circle');
    expect(lead).to.not.equal(null);
    expect(lead.nextElementSibling.classList.contains('td-table__skeleton')).to.equal(true);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    expect(Math.round(lead.getBoundingClientRect().width)).to.equal(Math.round(2 * rem));
    expect(getComputedStyle(lead).borderTopLeftRadius).to.not.equal('0px');
    // the first column only
    expect(el.querySelectorAll('tbody .td-table__row--skeleton > .td-table__cell:nth-child(2) .td-table__skeleton-lead').length).to.equal(0);
    root.innerHTML = '';
    const big = await mk('loading', { columns: COLS({ skeleton: { lead: 'square' } }), vars: { '--td-table-skeleton-lead-size': '3rem' } });
    const sq = big.querySelector('.td-table__skeleton-lead--square');
    expect(Math.round(sq.getBoundingClientRect().height)).to.equal(Math.round(3 * rem));
  });

  it('column skeleton.width sets the bar width (CSSOM) over the nth-child percentage; invalid ignored with a warning', async () => {
    const warns = [];
    const w = console.warn;
    console.warn = (...a) => warns.push(a.join(' '));
    try {
      const el = await mk('loading', { columns: [{ key: 'name', label: 'Tên', skeleton: { width: '7rem' } }, { key: 'qty', label: 'SL', skeleton: { width: 'red' } }] });
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      for (const tr of el.querySelectorAll('tbody .td-table__row--skeleton')) {
        const [a, b] = tr.querySelectorAll('.td-table__skeleton');
        expect(Math.round(a.getBoundingClientRect().width)).to.equal(Math.round(7 * rem));
        expect(b.style.width).to.equal('');
      }
      expect(warns.some((m) => m.includes('skeleton.width'))).to.equal(true);
    } finally { console.warn = w; }
  });

  it('card layout renders the lead too', async () => {
    const el = await mk('loading layout="cards"', { columns: COLS({ skeleton: { lead: 'circle' } }) });
    const lead = el.querySelector('.td-table__skeleton-lead');
    expect(lead.getBoundingClientRect().width).to.be.greaterThan(10);
  });
});

describe('v0.164.0 td-table loading-reserve-pagination', () => {
  const PAGED = 'per-page="10" total-items="25" server-mode';

  it('the footer keeps its block-size before / during / after a load; during loading it is invisible, inert and not tabbable', async () => {
    const el = await mk(PAGED + ' loading-reserve-pagination');
    const before = footer(el).getBoundingClientRect().height;
    expect(before).to.be.greaterThan(20);
    el.setLoading(true);
    await frames();
    const f = footer(el);
    expect(f.hidden).to.equal(false);
    expect(f.hasAttribute('inert')).to.equal(true);
    expect(getComputedStyle(f).visibility).to.equal('hidden');
    expect(Math.abs(f.getBoundingClientRect().height - before)).to.be.lessThan(1.5);
    expect(f.querySelector('button, [tabindex="0"]')?.matches(':focus-visible')).to.not.equal(true);
    el.setLoading(false);
    await frames();
    expect(f.hasAttribute('inert')).to.equal(false);
    expect(getComputedStyle(f).visibility).to.equal('visible');
    expect(Math.abs(f.getBoundingClientRect().height - before)).to.be.lessThan(1.5);
    expect(el.querySelector('.td-table').classList.contains('td-table--pag-reserved')).to.equal(false);
  });

  it('without the attribute the footer is hidden while loading (unchanged)', async () => {
    const el = await mk(PAGED);
    el.setLoading(true);
    await frames();
    expect(footer(el).hidden).to.equal(true);
    expect(footer(el).hasAttribute('inert')).to.equal(false);
  });

  it('server mode without total-items: first load reserves a one-page placeholder; after the load without a total it is hidden', async () => {
    const warns = [];
    const w = console.warn;
    console.warn = (...a) => warns.push(a.join(' '));
    try {
      const el = await mk('server-mode controlled loading loading-reserve-pagination', { data: [] });
      const f = footer(el);
      expect(f.hidden).to.equal(false);
      expect(f.hasAttribute('inert')).to.equal(true);
      expect(getComputedStyle(f).visibility).to.equal('hidden');
      expect(f.getBoundingClientRect().height).to.be.greaterThan(20);
      el.setLoading(false);
      await frames();
      expect(f.hidden).to.equal(true);
      expect(f.hasAttribute('inert')).to.equal(false);
      expect(warns.some((m) => m.includes('total-items'))).to.equal(true);
    } finally { console.warn = w; }
  });

  it('server mode without total-items and without the attribute: hidden while loading', async () => {
    const el = await mk('server-mode controlled loading', { data: [] });
    expect(footer(el).hidden).to.equal(true);
  });

  it('the property mirrors the attribute', async () => {
    const el = await mk(PAGED);
    expect(el.loadingReservePagination).to.equal(false);
    el.loadingReservePagination = true;
    expect(el.hasAttribute('loading-reserve-pagination')).to.equal(true);
    el.loadingReservePagination = false;
    expect(el.hasAttribute('loading-reserve-pagination')).to.equal(false);
    expect(TdTable.observedAttributes).to.include('loading-reserve-pagination');
  });
});
