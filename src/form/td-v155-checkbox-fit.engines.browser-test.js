import { expect } from '@esm-bundle/chai';
import './td-checkbox.js';

// v0.155.0 (K-DSU-11) — `fit` on td-checkbox: a label-less checkbox whose mark fills + is centred in a box the SITE sized
// (round selection badge). Default (no `fit`) = the v0.154 layout; the activation target is NOT waived (a ::before on the
// label keeps >= 24 px). Chromium / Firefox / WebKit. DOM nodes are compared as booleans (a failing chai assertion
// carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const frames = (n = 2) => new Promise((r) => { const f = (i) => (i ? requestAnimationFrame(() => f(i - 1)) : r()); f(n); });
const cleanup = [];
afterEach(() => cleanup.splice(0).forEach((f) => f()));
function mount(html) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'padding:40px';
  wrap.innerHTML = html;
  document.body.appendChild(wrap);
  cleanup.push(() => wrap.remove());
  return wrap;
}
const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;
const BOX = (inner, size = 20) => `<div class="box" style="inline-size:${size}px;block-size:${size}px;border-radius:50%">${inner}</div>`;

describe('v0.155.0 td-checkbox fit (K-DSU-11)', () => {
  it('default (no fit) is unchanged: label >= 24x24, mark 20x20, flex-start, no ::before', async () => {
    const w = mount('<td-checkbox aria-label="x"></td-checkbox>');
    await frames();
    const label = w.querySelector('.td-checkbox');
    const mark = w.querySelector('.td-checkbox__mark');
    const lr = label.getBoundingClientRect();
    const mr = mark.getBoundingClientRect();
    expect(lr.width >= 24 && lr.height >= 24, `label ${lr.width}x${lr.height}`).to.equal(true);
    expect(near(mr.width, 20) && near(mr.height, 20), `mark ${mr.width}x${mr.height}`).to.equal(true);
    expect(getComputedStyle(label).justifyContent).to.equal('flex-start');
    expect(getComputedStyle(label, '::before').content).to.not.equal('""');
    expect(getComputedStyle(w.querySelector('td-checkbox')).display).to.equal('inline-block');
  });

  it('fit: host, label and mark take the site box and the mark is centred', async () => {
    const w = mount(BOX('<td-checkbox fit aria-label="x" checked></td-checkbox>'));
    await frames();
    const box = w.querySelector('.box').getBoundingClientRect();
    for (const sel of ['td-checkbox', '.td-checkbox', '.td-checkbox__mark']) {
      const r = w.querySelector(sel).getBoundingClientRect();
      expect(near(r.width, 20) && near(r.height, 20) && near(r.left, box.left) && near(r.top, box.top), `${sel} ${r.left},${r.top} ${r.width}x${r.height}`).to.equal(true);
    }
    // the tick is inside the mark and centred
    const mr = w.querySelector('.td-checkbox__mark').getBoundingClientRect();
    const sr = w.querySelector('.td-checkbox__svg').getBoundingClientRect();
    expect(near(sr.left + sr.width / 2, mr.left + mr.width / 2, 1) && near(sr.top + sr.height / 2, mr.top + mr.height / 2, 1)).to.equal(true);
    expect(sr.width < mr.width && sr.width > 0).to.equal(true);
  });

  it('fit follows any site size (14px and 32px)', async () => {
    for (const size of [14, 32]) {
      const w = mount(BOX('<td-checkbox fit aria-label="x"></td-checkbox>', size));
      await frames();
      const r = w.querySelector('.td-checkbox__mark').getBoundingClientRect();
      expect(near(r.width, size) && near(r.height, size), `${size}: ${r.width}x${r.height}`).to.equal(true);
    }
  });

  it('native class .td-checkbox--fit does the same', async () => {
    const w = mount(BOX('<label class="td-checkbox td-checkbox--md td-checkbox--fit"><input type="checkbox" class="td-checkbox__input" aria-label="x"><span class="td-checkbox__mark" aria-hidden="true"></span></label>'));
    await frames();
    const r = w.querySelector('.td-checkbox__mark').getBoundingClientRect();
    expect(near(r.width, 20) && near(r.height, 20), `${r.width}x${r.height}`).to.equal(true);
  });

  it('fit keeps a >= 24px activation target: ::before on the label, a click just outside the 20px box toggles', async () => {
    const w = mount(BOX('<td-checkbox fit aria-label="x"></td-checkbox>'));
    await frames();
    const label = w.querySelector('.td-checkbox');
    const cs = getComputedStyle(label, '::before');
    expect(cs.content).to.equal('""');
    expect(parseFloat(cs.width) >= 24 && parseFloat(cs.height) >= 24, `::before ${cs.width}x${cs.height}`).to.equal(true);
    const box = w.querySelector('.box').getBoundingClientRect();
    const x = box.left - 1.5;
    const y = box.top + box.height / 2;
    expect(document.elementFromPoint(x, y) === label, 'the label owns the point 1.5px outside the box').to.equal(true);
    const input = w.querySelector('input');
    expect(input.checked).to.equal(false);
    document.elementFromPoint(x, y).click();
    expect(input.checked).to.equal(true);
  });
});
