import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';
import './td-media-grid.js';

// K-DCMS-02 — <td-media-grid no-tick>: the per-tile tick (kit or site-supplied) is hidden in pure CSS; Space still selects;
// no attribute = the tick exists and is shown as before. Chromium + Firefox + WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const root = document.createElement('div');
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
async function waitFor(cond, what) {
  const end = performance.now() + 3000;
  while (performance.now() < end) { if (cond()) return; await raf(); }
  throw new Error('timeout waiting for ' + what);
}
function mount(attrs, site = false) {
  const items = [1, 2, 3].map((i) => '<div data-td-media-item data-id="m' + i + '">'
    + '<button type="button" data-td-media-open aria-label="Ảnh ' + i + '"><img src="/test/fixtures/1.svg" alt="" width="1200" height="800"></button>'
    + (site ? '<button type="button" data-td-media-tick aria-pressed="false" aria-label="Chọn ' + i + '">✓</button>' : '') + '</div>').join('');
  root.innerHTML = '<td-media-grid label="Lưới" ' + attrs + '>' + items + '</td-media-grid>';
  return root.querySelector('td-media-grid');
}
const disp = (el) => getComputedStyle(el).display;
afterEach(() => { root.innerHTML = ''; });

describe('td-media-grid no-tick (K-DCMS-02)', () => {
  it('default (no attribute): the kit tick exists and is displayed (unchanged)', async () => {
    const g = mount('select-mode="tick"');
    await waitFor(() => g.querySelectorAll('.td-media-grid__tick').length === 3, 'ticks');
    expect(g.hasAttribute('no-tick')).to.equal(false);
    for (const t of g.querySelectorAll('.td-media-grid__tick')) expect(disp(t)).to.equal('grid');
  });

  it('no-tick hides the kit tick', async () => {
    const g = mount('select-mode="tick" no-tick');
    await waitFor(() => g.querySelectorAll('.td-media-grid__tick').length === 3, 'ticks');
    for (const t of g.querySelectorAll('.td-media-grid__tick')) expect(disp(t)).to.equal('none');
  });

  it('no-tick hides a site-supplied [data-td-media-tick] (which gets the tick class on upgrade); without it the site tick shows', async () => {
    let g = mount('no-tick', true);
    await waitFor(() => g.querySelectorAll('[data-td-media-tick]').length === 3, 'site ticks');
    for (const t of g.querySelectorAll('[data-td-media-tick]')) expect(disp(t)).to.equal('none');
    g = mount('', true);
    await waitFor(() => g.querySelectorAll('.td-media-grid__tick').length === 3, 'site ticks (no attr)');
    for (const t of g.querySelectorAll('[data-td-media-tick]')) expect(disp(t)).to.not.equal('none');
  });

  it('a nested grid owns its own ticks: no-tick on the outer grid does not hide them, no-tick on the inner one does', async () => {
    const g = mount('no-tick');
    await waitFor(() => g.querySelectorAll('.td-media-grid__tick').length === 3, 'ticks');
    const inner = document.createElement('td-media-grid');
    inner.setAttribute('label', 'Lồng');
    inner.innerHTML = '<div data-td-media-item data-id="n1"><button type="button" data-td-media-open aria-label="Lồng 1"><img src="/test/fixtures/1.svg" alt="" width="1200" height="800"></button></div>';
    g.querySelector('[data-id="m1"]').appendChild(inner);
    await waitFor(() => inner.querySelector('.td-media-grid__tick'), 'inner tick');
    const t = inner.querySelector('.td-media-grid__tick');
    expect(disp(t)).to.equal('grid');
    expect(disp(g.querySelector('[data-id="m2"] .td-media-grid__tick'))).to.equal('none');
    inner.setAttribute('no-tick', '');
    expect(disp(t)).to.equal('none');
  });

  it('three levels: outer + inner no-tick, middle plain — the nearest grid decides for each tick', async () => {
    const g = mount('no-tick');
    await waitFor(() => g.querySelectorAll('.td-media-grid__tick').length === 3, 'ticks');
    const tile = (id) => '<div data-td-media-item data-id="' + id + '"><button type="button" data-td-media-open aria-label="' + id + '"><img src="/test/fixtures/1.svg" alt="" width="1200" height="800"></button></div>';
    const middle = document.createElement('td-media-grid');
    middle.setAttribute('label', 'Giữa');
    middle.innerHTML = tile('mid1');
    const inner = document.createElement('td-media-grid');
    inner.setAttribute('label', 'Trong');
    inner.setAttribute('no-tick', '');
    inner.innerHTML = tile('in1');
    middle.querySelector('[data-id="mid1"]').appendChild(inner);
    g.querySelector('[data-id="m1"]').appendChild(middle);
    await waitFor(() => middle.querySelector('[data-id="mid1"] > .td-media-grid__tick') && inner.querySelector('.td-media-grid__tick'), 'nested ticks');
    expect(disp(middle.querySelector('[data-id="mid1"] > .td-media-grid__tick'))).to.equal('grid');
    expect(disp(inner.querySelector('.td-media-grid__tick'))).to.equal('none');
    expect(disp(g.querySelector('[data-id="m3"] .td-media-grid__tick'))).to.equal('none');
  });

  it('keyboard is unchanged: Space on the opener selects, Space again clears; the attribute can be toggled live', async () => {
    const g = mount('no-tick');
    await waitFor(() => g.querySelectorAll('.td-media-grid__tick').length === 3, 'ticks');
    g.querySelector('[data-id="m2"] [data-td-media-open]').focus();
    await sendKeys({ press: 'Space' });
    expect(g.selectedIds).to.deep.equal(['m2']);
    await sendKeys({ press: 'Space' });
    expect(g.selectedIds).to.deep.equal([]);
    const t = g.querySelector('.td-media-grid__tick');
    g.removeAttribute('no-tick');
    expect(disp(t)).to.equal('grid');
    g.setAttribute('no-tick', '');
    expect(disp(t)).to.equal('none');
  });
});
