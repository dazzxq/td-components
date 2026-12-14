import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';
import './td-table.js';

// K-OVR-C1 — td-table contains its own visually hidden content (.td-sr-only is position:absolute): .td-table is the containing
// block, so the frame's overflow clips it and a wide table never makes the PAGE scroll sideways. Hosts need no
// `td-table { position: relative }` patch. Default look unchanged (a relative box without offset / z-index paints nothing new),
// sticky header + pinned column, cards layout and the dropdown portal keep working. Chromium, Firefox, WebKit. LTR only.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const root = document.createElement('div');
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const frames = async (n = 3) => { for (let i = 0; i < n; i++) await raf(); };
beforeEach(async () => { await setViewport({ width: 800, height: 600 }); });
afterEach(() => { root.innerHTML = ''; });
after(async () => { await setViewport({ width: 800, height: 600 }); });

const ROWS = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, c0: 'Dòng ' + (i + 1), c1: 'Giá trị', c2: 'Giá trị', c3: 'Giá trị', c4: 'Giá trị' }));
const COLS = (extra = {}) => [
  { key: 'c0', label: 'Tên', minWidth: '240px', sortable: true },
  { key: 'c1', label: 'Cột 1', minWidth: '240px', sortable: true },
  { key: 'c2', label: 'Cột 2', minWidth: '240px' },
  { key: 'c3', label: 'Cột 3', minWidth: '240px' },
  { key: 'c4', label: 'Thao tác', minWidth: '140px', render: () => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span class="td-sr-only">Sửa</span>'; return b; }, ...extra },
];
async function mk(attrs, { columns = COLS(), width = 360 } = {}) {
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
const srs = (el) => [...el.querySelectorAll('.td-sr-only, .td-table__select-all-label')];
const docOverflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;

describe('K-OVR-C1 td-table contains its sr-only content', () => {
  for (const vw of [1440, 390]) {
    it('1. layout="table" selectable row-key="id" at ' + vw + ': the page does not scroll sideways, hidden spans in the last column are clipped by the frame', async () => {
      await setViewport({ width: vw, height: 800 });
      const el = await mk('layout="table" selectable row-key="id" per-page="5"', { width: Math.min(360, vw - 30) });
      const s = el.querySelector('.td-table__scroll');
      expect(s.scrollWidth).to.be.greaterThan(s.clientWidth);
      expect(srs(el).length).to.be.greaterThan(ROWS.length); // the kit's own spans + one hidden label per row in the LAST column (far right of the frame)
      for (const x of [0, 100000]) {
        s.scrollLeft = x;
        await frames();
        expect(docOverflow(), 'documentElement overflow at scrollLeft ' + x).to.be.at.most(0);
      }
    });
  }

  it('2. the containing block is the frame root .td-table; the host and the scroll frame are untouched', async () => {
    const el = await mk('layout="table" selectable row-key="id"');
    const root0 = el.querySelector('.td-table');
    const cs = getComputedStyle(root0);
    expect(cs.position).to.equal('relative');
    expect(getComputedStyle(el).position).to.equal('static');
    expect(getComputedStyle(el.querySelector('.td-table__scroll')).position).to.equal('static');
    // a relative box with no offset / z-index: no new stacking context, no shift (default look unchanged)
    expect(cs.zIndex).to.equal('auto');
    expect(cs.transform).to.equal('none');
    const r = root0.getBoundingClientRect();
    expect(r.left).to.equal(el.getBoundingClientRect().left);
    expect(r.width).to.equal(el.getBoundingClientRect().width);
  });

  it('3. the sticky header and the pinned end column still stick', async () => {
    const el = await mk('layout="table" max-height="140px" selectable row-key="id"', { columns: COLS({ sticky: 'end' }), width: 420 });
    const s = el.querySelector('.td-table__scroll');
    s.scrollLeft = 100000;
    s.scrollTop = 40;
    await frames();
    const th = el.querySelector('thead .td-table__sticky-end');
    expect(th).to.not.equal(null);
    expect(getComputedStyle(th).position).to.equal('sticky');
    const sr = s.getBoundingClientRect();
    expect(Math.abs(th.getBoundingClientRect().right - sr.right)).to.be.at.most(2);
    expect(Math.abs(el.querySelector('thead th').getBoundingClientRect().top - sr.top)).to.be.at.most(2);
    expect(docOverflow()).to.be.at.most(0);
  });

  it('4. cards layout: still contained, the sort bar headers stay visually hidden', async () => {
    await setViewport({ width: 390, height: 800 });
    const el = await mk('layout="cards" selectable row-key="id"', { width: 360 });
    expect(docOverflow()).to.be.at.most(0);
    const host = el.getBoundingClientRect();
    for (const n of srs(el)) {
      const r = n.getBoundingClientRect();
      expect(r.left).to.be.at.least(host.left - 1);
      expect(r.right).to.be.at.most(host.right + 1);
    }
    const hidden = [...el.querySelectorAll('.td-table__th')].find((n) => getComputedStyle(n).position === 'absolute');
    expect(hidden, 'a visually hidden header exists in cards mode').to.not.equal(undefined);
  });

  it('5. a real td-dropdown opened from a cell: its menu is visible, fixed and not clipped by the frame', async () => {
    await import('../form/td-dropdown.js');
    await setViewport({ width: 800, height: 600 });
    const el = await mk('layout="table"', { width: 700, columns: [
      { key: 'c0', label: 'Tên' },
      { key: 'c1', label: 'Menu', render: () => {
        const dd = document.createElement('td-dropdown');
        dd.setAttribute('label', 'Chọn');
        dd.options = [{ value: 'a', label: 'Một' }, { value: 'b', label: 'Hai' }, { value: 'c', label: 'Ba' }];
        return dd;
      } },
    ] });
    el.data = ROWS.slice(0, 1);
    await frames(4);
    const trigger = el.querySelector('.td-dropdown__trigger');
    expect(trigger).to.not.equal(null);
    trigger.click();
    await frames(5);
    const menu = document.querySelector('.td-dropdown__menu:not([hidden])');
    expect(menu, 'menu opened').to.not.equal(null);
    expect(getComputedStyle(menu).position).to.equal('fixed');
    const m = menu.getBoundingClientRect();
    const t = el.querySelector('.td-table').getBoundingClientRect();
    expect(m.width).to.be.greaterThan(40);
    expect(m.height).to.be.greaterThan(40);
    // a one-row table is shorter than the menu: the menu reaches below the frame, so it is not clipped by it
    expect(m.bottom).to.be.greaterThan(t.bottom);
    const hit = document.elementFromPoint(m.left + m.width / 2, m.bottom - 6);
    expect(menu.contains(hit), 'the menu paints on top below the frame').to.equal(true);
    trigger.click();
    await frames(2);
  });
});
