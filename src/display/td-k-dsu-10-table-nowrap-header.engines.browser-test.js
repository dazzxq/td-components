import { expect } from '@esm-bundle/chai';
import './td-table.js';

// K-DSU-10 — td-table one-line headers (opt-in): host attribute `nowrap-header` + column `nowrapHeader` true / false.
// Default unchanged (headers wrap), horizontal overflow scrolls inside the frame, a pinned (sticky: 'end') column keeps pinning while it
// fits stickyMax and unpins when the one-line label outgrows it, cards layout untouched. Chromium, Firefox, WebKit. LTR only.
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
afterEach(() => { root.innerHTML = ''; });

const LONG = 'Phí vận chuyển thực tế đã thu';
const ROWS = [{ a: 'x', b: 'y', c: 'z' }, { a: 'x2', b: 'y2', c: 'z2' }];
const COLS = (extra = [{}, {}, {}]) => [
  { key: 'a', label: LONG, maxWidth: '120px', ...extra[0] },
  { key: 'b', label: LONG, maxWidth: '120px', ...extra[1] },
  { key: 'c', label: 'Ghi chú', ...extra[2] },
];
async function mk(attrs = 'layout="table"', columns = COLS(), width = 600) {
  const wrap = document.createElement('div');
  wrap.style.width = width + 'px';
  wrap.innerHTML = '<td-table ' + attrs + '></td-table>';
  root.appendChild(wrap);
  const el = wrap.querySelector('td-table');
  el.columns = columns;
  el.data = ROWS;
  await frames();
  return el;
}
const th = (el, i) => el.querySelector('.td-table__th[data-col="' + i + '"]');
const ws = (n) => getComputedStyle(n).whiteSpace;
const lines = (n) => { const lh = parseFloat(getComputedStyle(n).lineHeight); return Math.round((n.clientHeight - parseFloat(getComputedStyle(n).paddingTop) - parseFloat(getComputedStyle(n).paddingBottom)) / lh); };

describe('K-DSU-10 td-table nowrap-header', () => {
  it('1. default unchanged: headers wrap, no opt-in class, computed white-space normal', async () => {
    const el = await mk();
    for (const i of [0, 1, 2]) expect(ws(th(el, i))).to.equal('normal');
    expect(lines(th(el, 0))).to.be.greaterThan(1);
    expect(el.querySelector('.td-table__th--nowrap, .td-table__th--wrap') === null).to.equal(true);
    expect(el.nowrapHeader).to.equal(false);
  });

  it('2. attribute: every header one line, sort label too, the frame scrolls horizontally', async () => {
    const el = await mk('layout="table" nowrap-header', COLS([{ sortable: true }, {}, {}]), 300);
    for (const i of [0, 1, 2]) {
      expect(ws(th(el, i))).to.equal('nowrap');
      expect(lines(th(el, i))).to.equal(1);
    }
    expect(ws(th(el, 0).querySelector('.td-table__sort-label'))).to.equal('nowrap');
    const s = el.querySelector('.td-table__scroll');
    expect(s.scrollWidth).to.be.greaterThan(s.clientWidth);
    expect(el.getBoundingClientRect().width).to.be.at.most(300 + 1);
  });

  it('3. property toggles the attribute and the effect, no re-render', async () => {
    const el = await mk();
    const before = th(el, 0);
    el.nowrapHeader = true;
    await frames();
    expect(el.hasAttribute('nowrap-header')).to.equal(true);
    expect(ws(th(el, 0))).to.equal('nowrap');
    expect(th(el, 0) === before).to.equal(true);
    el.nowrapHeader = false;
    await frames();
    expect(ws(th(el, 0))).to.equal('normal');
  });

  it('4. column nowrapHeader: true one line without the attribute; false opts out under the attribute', async () => {
    const el = await mk('layout="table"', COLS([{ nowrapHeader: true }, {}, {}]));
    expect(ws(th(el, 0))).to.equal('nowrap');
    expect(th(el, 0).classList.contains('td-table__th--nowrap')).to.equal(true);
    expect(ws(th(el, 1))).to.equal('normal');
    const el2 = await mk('layout="table" nowrap-header', COLS([{ nowrapHeader: false, sortable: true }, {}, {}]));
    expect(ws(th(el2, 0))).to.equal('normal');
    expect(ws(th(el2, 0).querySelector('.td-table__sort-label'))).to.equal('normal');
    expect(lines(th(el2, 0))).to.be.greaterThan(1);
    expect(ws(th(el2, 1))).to.equal('nowrap');
  });

  it('5. sticky end: a one-line label within stickyMax stays pinned; one beyond it unpins and still scrolls', async () => {
    const cols = (extra) => [
      { key: 'a', label: 'Tên', minWidth: '300px' },
      { key: 'b', label: 'Cột', minWidth: '300px' },
      { key: 'c', label: LONG, minWidth: '90px', sticky: 'end', ...extra },
    ];
    const fits = await mk('layout="table" nowrap-header', cols({}), 600);
    expect(fits.querySelector('.td-table').classList.contains('td-table--sticky-end')).to.equal(true);
    const over = await mk('layout="table" nowrap-header', cols({ stickyMax: 0.25 }), 600);
    expect(over.querySelector('.td-table').classList.contains('td-table--sticky-end')).to.equal(false);
    const s = over.querySelector('.td-table__scroll');
    expect(s.scrollWidth).to.be.greaterThan(s.clientWidth);
    expect(th(over, 2).getBoundingClientRect().width).to.be.greaterThan(150);
    // default (no opt-in): the same narrow column wraps and fits stickyMax -> still pinned
    const dflt = await mk('layout="table"', cols({ stickyMax: 0.25 }), 600);
    expect(dflt.querySelector('.td-table').classList.contains('td-table--sticky-end')).to.equal(true);
  });

  it('7. fixed layout: a one-line header longer than its column is clipped; nowrapHeader: false wraps instead', async () => {
    const cols = (extra) => [
      { key: 'a', label: LONG, width: '100px', widthType: 'fixed', ...extra },
      { key: 'b', label: 'B', width: '100px', widthType: 'fixed' },
    ];
    const el = await mk('layout="table" nowrap-header', cols({}), 200);
    expect(el.querySelector('.td-table').classList.contains('td-table--fixed')).to.equal(true);
    expect(getComputedStyle(th(el, 0)).overflowX).to.equal('hidden');
    expect(lines(th(el, 0))).to.equal(1);
    const el2 = await mk('layout="table" nowrap-header', cols({ nowrapHeader: false }), 200);
    expect(getComputedStyle(th(el2, 0)).overflowX).to.equal('visible');
    expect(lines(th(el2, 0))).to.be.greaterThan(1);
    // the pinned column's header is not clipped (its edge shadow is drawn outside the box)
    const el4 = await mk('layout="table" nowrap-header', [
      { key: 'a', label: LONG, width: '100px', widthType: 'fixed' },
      { key: 'b', label: LONG, width: '100px', widthType: 'fixed', sticky: 'end' },
    ], 150);
    expect(el4.querySelector('.td-table').classList.contains('td-table--fixed')).to.equal(true);
    expect(getComputedStyle(th(el4, 0)).overflowX).to.equal('hidden');
    expect(th(el4, 1).classList.contains('td-table__sticky-end')).to.equal(true);
    expect(getComputedStyle(th(el4, 1)).overflowX).to.equal('visible');
    const el3 = await mk('layout="table"', cols({}), 200);
    expect(getComputedStyle(th(el3, 0)).overflowX).to.equal('visible');
  });

  it('6. cards layout: the (visually hidden) header is unchanged by the attribute', async () => {
    const a = await mk('layout="cards"');
    const b = await mk('layout="cards" nowrap-header');
    for (const el of [a, b]) {
      expect(ws(th(el, 0))).to.equal('nowrap');
      expect(Math.round(th(el, 0).getBoundingClientRect().width)).to.equal(1);
    }
    // a sortable chip with nowrapHeader: false keeps its one-line label
    const c = await mk('layout="cards"', COLS([{ sortable: true, nowrapHeader: false }, {}, {}]));
    expect(ws(th(c, 0).querySelector('.td-table__sort-label'))).to.equal('nowrap');
  });
});
