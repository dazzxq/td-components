import { expect } from '@esm-bundle/chai';
import './td-table.js';

// v0.137.1 (aetv-garagesale): sortable and plain header labels share one bottom line. The th is vertical-align: bottom;
// the sort button used to centre its label in its min-height box, so on a coarse pointer (44px touch box) a sortable
// label sat ~11px above the plain ones. The button now puts its label at its bottom. Pointer-independent: the 44px box
// is forced here with CSSOM (same as the (pointer: coarse) rule). Chromium, Firefox AND WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
if (document.fonts && document.fonts.ready) await document.fonts.ready;

const frames = (n = 2) => new Promise((r) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r()); step(n); });

const extra = [];
afterEach(() => {
  extra.splice(0).reverse().forEach((f) => f());
});

async function mk(attrs = '') {
  const wrap = document.createElement('div');
  wrap.style.width = '720px';
  wrap.innerHTML = `<td-table ${attrs}></td-table>`;
  document.body.appendChild(wrap);
  extra.push(() => wrap.remove());
  const el = wrap.firstElementChild;
  el.columns = [
    { key: 'code', label: 'Mã đặt chỗ' },
    { key: 'name', label: 'Khách', sortable: true },
    { key: 'phone', label: 'SĐT' },
  ];
  el.data = [{ code: 'A1', name: 'An', phone: '090' }];
  await frames(2);
  return el;
}

/** Bottom of the first text node inside a header cell. */
function textBottom(th) {
  const w = document.createTreeWalker(th, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.data.trim() ? 1 : 3) });
  const r = document.createRange();
  r.selectNodeContents(w.nextNode());
  return r.getBoundingClientRect().bottom;
}

function heads(el) {
  const plain = el.querySelector('.td-table__th[data-col="0"]');
  const sort = el.querySelector('.td-table__th[data-col="1"]');
  return { plain, sort, btn: sort.querySelector('.td-table__sort') };
}

describe('td-table header labels share one line (v0.137.1)', () => {
  it('default button: sortable and plain labels end on the same line', async () => {
    const { plain, sort, btn } = heads(await mk());
    expect(btn, 'sort button rendered').to.exist;
    expect(Math.abs(textBottom(sort) - textBottom(plain))).to.be.at.most(1);
  });

  it('a 44px touch box does not lift the sortable label', async () => {
    const { plain, sort, btn } = heads(await mk());
    btn.style.minHeight = '44px';
    await frames(2);
    expect(btn.getBoundingClientRect().height).to.be.at.least(43.5);
    expect(Math.abs(textBottom(sort) - textBottom(plain))).to.be.at.most(1);
  });

  it('the sort icon stays centred on the label line', async () => {
    const { btn } = heads(await mk());
    btn.style.minHeight = '44px';
    await frames(2);
    const label = btn.querySelector('.td-table__sort-label').getBoundingClientRect();
    const icon = btn.querySelector('.td-table__sort-icon').getBoundingClientRect();
    const mid = (r) => (r.top + r.bottom) / 2;
    expect(Math.abs(mid(icon) - mid(label))).to.be.at.most(2);
  });
});
