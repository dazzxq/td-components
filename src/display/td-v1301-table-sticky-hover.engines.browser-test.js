import { expect } from '@esm-bundle/chai';
import './td-table.js';

// v0.130.1 (plan docs/internal/plans/v0.130.1-table-sticky-hover-sync.md, owner) — the pinned (sticky: 'end') column fades
// in step with its row: every row state paints through the two registered tints (@property), only the tints transition,
// the pinned cell repaints the same interpolated values. Row colour via :focus-within (same rule as :hover, no pointer).
// Running transitions are paused at the midpoint and compared. Rest colours unchanged; cards mode keeps card bg / hover.
// Chromium, Firefox, WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const root = document.createElement('div');
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const frames = async (n = 2) => { for (let i = 0; i < n; i++) await raf(); };
afterEach(() => { root.innerHTML = ''; document.activeElement?.blur?.(); });

const probe = document.createElement('span');
document.body.appendChild(probe);
/** any CSS colour → the engine's computed rgb()/rgba() string */
function rgb(v) {
  probe.style.setProperty('color', 'rgb(1, 2, 3)');
  probe.style.setProperty('color', String(v).trim());
  return getComputedStyle(probe).color;
}
const tint = (el, n = '') => rgb(getComputedStyle(el).getPropertyValue(`--_td-table-tint${n}`));
const tok = (el, name) => rgb(getComputedStyle(el).getPropertyValue(name));
const bg = (el) => rgb(getComputedStyle(el).backgroundColor);

const ROWS = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, c0: `Dòng ${i + 1}`, c1: 'Giá trị', c2: 'Giá trị' }));
const btn = () => { const b = document.createElement('button'); b.type = 'button'; b.className = 'probe'; b.textContent = 'Sửa'; return b; };
const COLS = [
  { key: 'c0', label: 'Tên', minWidth: '240px' },
  { key: 'c1', label: 'Cột 1', minWidth: '240px' },
  { key: 'c2', label: 'Cột 2', minWidth: '240px' },
  { key: 'ops', label: 'Thao tác', minWidth: '120px', render: btn, sticky: 'end' },
];
async function mk(attrs = 'layout="table"') {
  const wrap = document.createElement('div');
  wrap.style.width = '520px';
  wrap.innerHTML = `<td-table ${attrs}></td-table>`;
  root.appendChild(wrap);
  const el = wrap.querySelector('td-table');
  el.columns = COLS;
  el.data = ROWS;
  await frames(3);
  return el;
}
const row = (el, i = 0) => el.querySelectorAll('tbody > tr')[i];
const pin = (el, i = 0) => row(el, i).querySelector('td.td-table__sticky-end');
const tintAnims = (tr) => tr.getAnimations().filter((a) => /^--_td-table-tint/.test(a.transitionProperty || ''));
/** pause every running tint transition of the row at its midpoint */
async function midpoint(tr) {
  await raf();
  const anims = tintAnims(tr);
  for (const a of anims) { a.pause(); a.currentTime = (a.effect.getTiming().duration || 0) / 2; }
  return anims;
}
const settle = async (tr) => { for (const a of tr.getAnimations()) a.finish(); await frames(1); };

describe('v0.130.1 — the pinned column fades in step with its row', () => {
  it('(1) focus in / out: the pinned cell paints the row\'s in-between colour', async () => {
    const el = await mk();
    const tr = row(el); const td = pin(el);
    expect(!!td).to.equal(true);
    const rest = bg(tr); const hover = tok(tr, '--td-table-row-hover');
    td.querySelector('.probe').focus();
    const a = await midpoint(tr);
    expect(a.map((x) => x.transitionProperty), 'tint transition').to.include('--_td-table-tint');
    const mid = bg(tr);
    expect(tint(td)).to.equal(mid);
    expect([mid === rest, mid === hover], 'in between').to.deep.equal([false, false]);
    await settle(tr);
    expect([bg(tr), tint(td)]).to.deep.equal([hover, hover]);
    td.querySelector('.probe').blur();
    await midpoint(tr);
    const back = bg(tr);
    expect(tint(td)).to.equal(back);
    expect([back === rest, back === hover]).to.deep.equal([false, false]);
    await settle(tr);
    expect([bg(tr), tint(td)]).to.deep.equal([rest, rest]);
  });

  it('(2) selected row: the hover overlay (tint-2) fades in step, the selected tint stays', async () => {
    const el = await mk();
    const tr = row(el); const td = pin(el);
    tr.setAttribute('data-selected', '');
    await settle(tr);
    const sel = tok(tr, '--td-table-row-selected'); const hover = tok(tr, '--td-table-row-hover');
    expect([bg(tr), tint(td)]).to.deep.equal([sel, sel]);
    td.querySelector('.probe').focus();
    await midpoint(tr);
    const mid2 = tint(tr, '-2');
    expect(tint(td, '-2')).to.equal(mid2);
    expect([mid2 === rgb('transparent'), mid2 === hover]).to.deep.equal([false, false]);
    expect(tint(td)).to.equal(sel);
    await settle(tr);
    expect([tint(tr, '-2'), tint(td, '-2')]).to.deep.equal([hover, hover]);
    expect(getComputedStyle(tr).backgroundImage).to.not.equal('none');
    td.querySelector('.probe').blur();
    await midpoint(tr);
    expect(tint(td, '-2')).to.equal(tint(tr, '-2'));
    await settle(tr);
    expect(tint(td, '-2')).to.equal(rgb('transparent'));
  });

  it('(3) rest colours unchanged: plain, zebra, selected', async () => {
    const el = await mk('layout="table" zebra');
    const r0 = row(el, 0); const r1 = row(el, 1);
    const zebra = el.querySelector('.td-table--zebra') ? tok(r1, '--td-table-zebra') : rgb('transparent');
    expect(bg(r0)).to.equal(rgb('transparent'));
    expect(bg(r1)).to.equal(zebra);
    expect(tint(pin(el, 1))).to.equal(zebra);
    r0.setAttribute('data-selected', '');
    await settle(r0);
    expect(bg(r0)).to.equal(tok(r0, '--td-table-row-selected'));
  });

  it('(4) cards mode: a resting card is card-bg, a focused card takes the row hover', async () => {
    const el = await mk('layout="cards"');
    const tr = row(el);
    await settle(tr);
    expect(bg(tr)).to.equal(tok(tr, '--td-table-card-bg'));
    tr.querySelector('.probe').focus();
    await settle(tr);
    expect(bg(tr)).to.equal(tok(tr, '--td-table-row-hover'));
  });
});
