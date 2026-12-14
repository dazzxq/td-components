import { expect } from '@esm-bundle/chai';
import { TdEmptyState } from './td-empty-state.js';

// v0.156.0 (dcms2) --td-empty-state-inset: a padding-less ("flush") body of a site card lets td-empty-state inset itself.
// Default 0px = the pre-0.156 layout (frame on the host edge). With the token: the frame sits inset px inside the parent on all
// four sides, the host is still exactly the parent's width (no overflow) and the parent grows by 2 * inset (no margin collapse).
// Real layout, Chromium / Firefox / WebKit.
void TdEmptyState;
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const frames = (n = 2) => new Promise((r) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r()); step(n); });
const box = document.createElement('div');
document.body.appendChild(box);
afterEach(() => { box.replaceChildren(); });

/** A flush parent (CSSOM, test page only) holding one td-empty-state; `token` goes on the parent. */
async function mk({ token = null, width = '600px', tag = 'div' } = {}) {
  const p = document.createElement(tag);
  p.style.width = width;
  if (token) p.style.setProperty('--td-empty-state-inset', token);
  const es = document.createElement('td-empty-state');
  es.setAttribute('title', 'Chưa có dữ liệu');
  es.setAttribute('message', 'Chưa có mục nào trong khoảng thời gian đã chọn.');
  p.appendChild(es);
  box.appendChild(p);
  await frames(2);
  return { p, es, frame: es.querySelector('.td-empty-state') };
}
const r = (el) => el.getBoundingClientRect();

describe('v0.156.0 --td-empty-state-inset', () => {
  it('default (no token): frame fills the parent exactly, host padding 0 (unchanged)', async () => {
    const { p, es, frame } = await mk();
    expect(getComputedStyle(es).paddingLeft).to.equal('0px');
    expect(Math.abs(r(frame).left - r(p).left)).to.be.below(0.5);
    expect(Math.abs(r(frame).width - 600)).to.be.below(1);
    expect(Math.abs(r(frame).top - r(p).top)).to.be.below(0.5);
  });

  it('token 16px on the parent: frame inset 16px on four sides, host still 600px wide', async () => {
    const { p, es, frame } = await mk({ token: '16px' });
    expect(Math.abs(r(es).width - 600)).to.be.below(1);
    expect(Math.abs(r(frame).left - r(p).left - 16)).to.be.below(0.5);
    expect(Math.abs(r(p).right - r(frame).right - 16)).to.be.below(0.5);
    expect(Math.abs(r(frame).top - r(p).top - 16)).to.be.below(0.5);
    expect(Math.abs(r(p).bottom - r(frame).bottom - 16)).to.be.below(0.5);
    expect(Math.abs(r(frame).width - 568)).to.be.below(1);
  });

  it('parent height grows by 2 * inset (no margin collapsing out of the padding-less parent)', async () => {
    const a = await mk();
    const h0 = r(a.p).height;
    box.replaceChildren();
    const b = await mk({ token: '16px' });
    expect(Math.abs(r(b.p).height - h0 - 32)).to.be.below(1);
    expect(Math.abs(r(b.p).top - r(a.p).top)).to.be.below(40); // parent itself did not move up/out
  });

  it('inside a td-table empty cell the inherited token is reset (no double padding)', async () => {
    const cell = document.createElement('div');
    cell.className = 'td-table__empty';
    cell.style.width = '600px';
    cell.style.setProperty('--td-empty-state-inset', '16px');
    const es = document.createElement('td-empty-state');
    es.setAttribute('title', 'Trống');
    cell.appendChild(es);
    box.appendChild(cell);
    await frames(2);
    expect(getComputedStyle(es).paddingLeft).to.equal('0px');
  });

  it('container query sees the inset box: 500px parent + 16px inset (468px inner) stacks nothing, 500px + 24px inset (452px) stacks actions', async () => {
    const wide = await mk({ token: '16px', width: '520px' });
    wide.es.actions = [{ label: 'Tạo' }, { label: 'Tải lại' }];
    await frames(2);
    expect(getComputedStyle(wide.es.querySelector('.td-empty-state__actions')).flexDirection).to.equal('row');
    box.replaceChildren();
    const narrow = await mk({ token: '24px', width: '520px' });
    narrow.es.actions = [{ label: 'Tạo' }, { label: 'Tải lại' }];
    await frames(2);
    expect(getComputedStyle(narrow.es.querySelector('.td-empty-state__actions')).flexDirection).to.equal('column');
  });
});
