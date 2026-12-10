import { expect } from '@esm-bundle/chai';
import './td-tabs.js';

// v0.145.0 — `countLabel`: the screen-reader text of a tab's count pill (Chromium, Firefox AND WebKit). The pill still SHOWS only the
// number; the accessible name reads "Label, 2 lỗi". DOM nodes are compared as booleans (a failing chai assertion carrying DOM nodes
// hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
await document.fonts?.ready;

const raf = () => new Promise((r) => requestAnimationFrame(r));
async function settle(n = 3) { for (let i = 0; i < n; i++) await raf(); }
const host = document.createElement('div');
document.body.appendChild(host);
afterEach(() => { host.innerHTML = ''; });

async function mount(tabs) {
  const el = document.createElement('td-tabs');
  el.setAttribute('aria-label', 'Cắt ảnh');
  if (tabs) el.tabs = tabs;
  host.appendChild(el);
  await settle();
  return el;
}
const btn = (el, id) => [...el.querySelectorAll('.td-tabs__tab')].find((b) => b.dataset.tabId === id);
const pill = (el, id) => btn(el, id).querySelector(':scope > .td-tabs__count');
const nameOf = (b) => b.textContent.replace(/\s+/g, ' ').trim();
/** what a user SEES of the pill: text outside the clipped nodes */
const seen = (el, id) => [...pill(el, id).childNodes]
  .filter((n) => !(n.nodeType === 1 && n.matches('.td-tabs__count-sep, .td-tabs__count-sr')))
  .map((n) => n.textContent).join('');
/** the accessible name from content: aria-hidden subtrees skipped (computedName where the engine exposes it) */
function readName(b) {
  if ('computedName' in b) return b.computedName;
  const walk = (n) => {
    if (n.nodeType === 3) return n.textContent;
    if (n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true') return '';
    return [...n.childNodes].map(walk).join('');
  };
  return walk(b).replace(/\s+/g, ' ').trim();
}

describe('v0.145.0 td-tabs countLabel', () => {
  it('1. countLabel: name reads "Label, 2 lỗi", the pill shows only "2", tone kept', async () => {
    const el = await mount([{ id: 'crop', label: 'Cắt ảnh', count: 2, tone: 'danger', countLabel: '2 lỗi' }]);
    expect(readName(btn(el, 'crop'))).to.equal('Cắt ảnh, 2 lỗi');
    expect(seen(el, 'crop')).to.equal('2');
    expect(pill(el, 'crop').dataset.tone).to.equal('danger');
    expect(pill(el, 'crop').querySelector('[aria-hidden="true"]').textContent).to.equal('2');
    expect(btn(el, 'crop').hasAttribute('aria-label')).to.equal(false);
    const sr = pill(el, 'crop').querySelector('.td-tabs__count-sr');
    const cs = getComputedStyle(sr);
    expect(cs.display === 'none' || cs.visibility === 'hidden', 'not removed from the name').to.equal(false);
    const r = sr.getBoundingClientRect();
    expect(r.width <= 1.01 && r.height <= 1.01, 'clipped to 1px').to.equal(true);
  });

  it('2. no countLabel: the old markup byte for byte, the name is "Label, 2"', async () => {
    const el = await mount([{ id: 'crop', label: 'Cắt ảnh', count: 2, tone: 'danger' }]);
    expect(pill(el, 'crop').outerHTML).to.equal('<span class="td-tabs__count" data-tone="danger"><span class="td-tabs__count-sep">, </span>2</span>');
    expect(readName(btn(el, 'crop'))).to.equal('Cắt ảnh, 2');
    for (const bad of ['', '   ', 5, null, {}]) {
      el.tabs = [{ id: 'crop', label: 'Cắt ảnh', count: 2, countLabel: bad }];
      await settle();
      expect(pill(el, 'crop').querySelector('.td-tabs__count-sr') === null, `${String(bad)} is no label`).to.equal(true);
    }
    el.tabs = [{ id: 'crop', label: 'Cắt ảnh', count: 6, tone: 'info', countLabel: '6 lỗi' }];
    await settle();
    expect(readName(btn(el, 'crop')), 'a valid label via tabs reassignment').to.equal('Cắt ảnh, 6 lỗi');
    expect(seen(el, 'crop')).to.equal('6');
    el.tabs = [{ id: 'crop', label: 'Cắt ảnh', countLabel: '2 lỗi' }];
    await settle();
    expect(pill(el, 'crop') === null, 'a label without a count draws nothing').to.equal(true);
  });

  it('3. dynamic: setTabCount updates count + label in place; omitted label is kept for the same count, dropped for a new one', async () => {
    const el = await mount([{ id: 'crop', label: 'Cắt ảnh' }, { id: 'b', label: 'B' }]);
    const b = btn(el, 'crop');
    el.setTabCount('crop', 2, 'danger', '2 lỗi');
    expect(btn(el, 'crop') === b, 'same node').to.equal(true);
    expect(readName(b)).to.equal('Cắt ảnh, 2 lỗi');
    el.setTabCount('crop', 2, 'info');
    expect(readName(b), 'same count keeps the label').to.equal('Cắt ảnh, 2 lỗi');
    el.setTabCount('crop', 2, 'warning', '2 lỗi');
    expect(pill(el, 'crop').dataset.tone, 'tone and label in one call').to.equal('warning');
    expect(readName(b)).to.equal('Cắt ảnh, 2 lỗi');
    el.setTabCount('crop', 3, undefined, '3 lỗi');
    expect(readName(b)).to.equal('Cắt ảnh, 3 lỗi');
    expect(seen(el, 'crop')).to.equal('3');
    el.setTabCount('crop', 4);
    expect(readName(b), 'a new count drops the stale label').to.equal('Cắt ảnh, 4');
    el.setTabCount('crop', 4, undefined, '4 thay đổi chưa lưu');
    expect(readName(b)).to.equal('Cắt ảnh, 4 thay đổi chưa lưu');
    el.setTabCount('crop', 4, undefined, '');
    expect(readName(b), 'empty label clears it').to.equal('Cắt ảnh, 4');
    el.setTabCount('crop', 5, 'warning', '5 lỗi');
    el.setTabCount('crop', null);
    expect(pill(el, 'crop') === null).to.equal(true);
    el.setTabCount('crop', 1);
    expect(readName(b), 'a cleared count forgot its label').to.equal('Cắt ảnh, 1');
    expect(btn(el, 'b').querySelector('.td-tabs__count') === null, 'neighbours untouched').to.equal(true);
  });

  it('4. link mode: <a data-count data-count-label> is adopted', async () => {
    const el = document.createElement('td-tabs');
    el.setAttribute('aria-label', 'Cài đặt');
    el.innerHTML = '<a href="/a" data-tab-id="a" data-count="2" data-tone="warning" data-count-label="2 thay đổi chưa lưu">A</a><a href="/b" data-tab-id="b" data-count="7">B</a>';
    host.appendChild(el);
    await settle();
    expect(readName(btn(el, 'a'))).to.equal('A, 2 thay đổi chưa lưu');
    expect(seen(el, 'a')).to.equal('2');
    expect(pill(el, 'a').dataset.tone).to.equal('warning');
    expect(readName(btn(el, 'b'))).to.equal('B, 7');
  });

  it('5. XSS: a label that looks like HTML is text', async () => {
    const el = await mount([{ id: 'a', label: 'A', count: 1, countLabel: '<img src=x onerror="window.__tdXss=1"> lỗi' }]);
    expect(el.querySelectorAll('img').length).to.equal(0);
    expect(pill(el, 'a').querySelector('.td-tabs__count-sr').textContent).to.equal('<img src=x onerror="window.__tdXss=1"> lỗi');
    el.setTabCount('a', 2, undefined, '<b>x</b>');
    expect(el.querySelectorAll('b').length).to.equal(0);
    expect(window.__tdXss).to.equal(undefined);
  });
});
