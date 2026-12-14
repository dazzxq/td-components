import { expect } from '@esm-bundle/chai';
import './td-table.js';
import '../form/td-button.js';

// K-OVR-C2 — `--td-table-cell-overflow-wrap`: opt-in wrapping of long unbroken text in td-table cells. Unset => the declaration reverts out of the cascade: the cell keeps
// whatever it inherits or a lower-layer site rule gives it (default unchanged, even when the page sets one). Set to `anywhere` => the cell and its descendants
// follow, min-content shrinks, so a long id no longer widens the column. A component with its own value (td-button) keeps it; the
// cards layout keeps its own `anywhere`. Chromium, Firefox, WebKit. LTR only.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
await document.fonts?.ready;

const root = document.createElement('div');
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const frames = async (n = 3) => { for (let i = 0; i < n; i++) await raf(); };
afterEach(() => { root.innerHTML = ''; document.body.style.overflowWrap = ''; });

const LONG = 'ORDER-' + '0123456789'.repeat(12);
async function mk(attrs = 'layout="table"', width = 320, vars = {}) {
  const wrap = document.createElement('div');
  wrap.style.width = width + 'px';
  for (const [k, v] of Object.entries(vars)) wrap.style.setProperty(k, v);
  wrap.innerHTML = '<td-table ' + attrs + '></td-table>';
  root.appendChild(wrap);
  const el = wrap.querySelector('td-table');
  el.columns = [{ key: 'id', label: 'Id' }, { key: 'note', label: 'Note' }];
  el.data = [{ id: LONG, note: 'short' }, { id: 'a', note: 'b' }];
  await frames();
  return el;
}
const cell = (el) => el.querySelector('.td-table__cell');
const ow = (n) => getComputedStyle(n).overflowWrap;
const overflows = (el) => { const s = el.querySelector('.td-table__scroll'); return s.scrollWidth > s.clientWidth + 1; };

describe('K-OVR-C2 td-table cell overflow-wrap token', () => {
  it('default unchanged: computed value = inherited value; the long id widens the column (frame scrolls)', async () => {
    const el = await mk();
    expect(ow(cell(el))).to.equal('normal');
    expect(ow(cell(el))).to.equal(ow(el));
    expect(overflows(el)).to.equal(true);
  });

  it('default unchanged: a page-level overflow-wrap still reaches the cell (the token does not force normal)', async () => {
    document.body.style.overflowWrap = 'break-word';
    const el = await mk();
    expect(ow(cell(el))).to.equal('break-word');
  });

  it('default unchanged: a site rule in a LOWER cascade layer still applies when the token is unset', async () => {
    const base = document.createElement('style'); // test scaffolding, prepended so its layer ranks below td.component
    base.textContent = '@layer sitebase { .td-table__cell { overflow-wrap: break-word; } }';
    document.head.prepend(base);
    try {
      const el = await mk();
      expect(ow(cell(el))).to.equal('break-word');
      el.style.setProperty('--td-table-cell-overflow-wrap', 'anywhere');
      await frames();
      expect(ow(cell(el))).to.equal('anywhere');
    } finally { base.remove(); }
  });

  it('token anywhere: the cell and its descendants wrap, the column no longer widens', async () => {
    const el = await mk('layout="table"', 320, { '--td-table-cell-overflow-wrap': 'anywhere' });
    const c = cell(el);
    expect(ow(c)).to.equal('anywhere');
    const span = document.createElement('span');
    span.textContent = 'x';
    c.appendChild(span);
    expect(ow(span)).to.equal('anywhere');
    expect(overflows(el)).to.equal(false);
    expect(el.getBoundingClientRect().width).to.be.at.most(321);
  });

  it('token on the td-table host works too (custom properties inherit)', async () => {
    const el = await mk();
    el.style.setProperty('--td-table-cell-overflow-wrap', 'anywhere');
    await frames();
    expect(ow(cell(el))).to.equal('anywhere');
    expect(overflows(el)).to.equal(false);
  });

  it('header cells are not touched by the token', async () => {
    const el = await mk('layout="table"', 320, { '--td-table-cell-overflow-wrap': 'anywhere' });
    expect(ow(el.querySelector('.td-table__th'))).to.equal('normal');
  });

  it('a component with its own overflow-wrap keeps it (td-button: break-word)', async () => {
    const el = await mk('layout="table"', 320, { '--td-table-cell-overflow-wrap': 'anywhere' });
    const c = cell(el);
    const btn = document.createElement('td-button');
    btn.textContent = 'go';
    c.appendChild(btn);
    await frames();
    const inner = btn.querySelector('.td-btn') || btn;
    expect(ow(inner)).to.equal('break-word');
  });

  it('cards layout: cells keep anywhere with and without the token', async () => {
    const a = await mk('layout="cards"');
    expect(ow(a.querySelector('.td-table__row > td'))).to.equal('anywhere');
    const b = await mk('layout="cards"', 320, { '--td-table-cell-overflow-wrap': 'normal' });
    expect(ow(b.querySelectorAll('.td-table__row > td')[0])).to.equal('anywhere');
  });
});
