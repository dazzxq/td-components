import { expect } from '@esm-bundle/chai';
import './td-tabs.js';

// K-DSU-9 — a tab count drawn as a dot (`countStyle: 'dot'`, `data-count-style="dot"`): Chromium, Firefox AND WebKit. No number is seen, the
// accessible name keeps the count, the default pill is untouched. DOM nodes are compared as booleans (a failing chai assertion
// carrying DOM nodes hangs the runner).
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

async function mount(tabs, attrs = {}) {
  const el = document.createElement('td-tabs');
  el.setAttribute('aria-label', 'Đơn hàng');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (tabs) el.tabs = tabs;
  host.appendChild(el);
  await settle();
  return el;
}
const btn = (el, id) => [...el.querySelectorAll('.td-tabs__tab')].find((b) => b.dataset.tabId === id);
const pill = (el, id) => btn(el, id).querySelector(':scope > .td-tabs__count');
/** what a user SEES of the count: text outside the clipped nodes */
const seen = (el, id) => [...pill(el, id).childNodes]
  .filter((n) => !(n.nodeType === 1 && n.matches('.td-tabs__count-sep, .td-tabs__count-sr')))
  .map((n) => n.textContent).join('');
function readName(b) {
  if ('computedName' in b) return b.computedName;
  const walk = (n) => {
    if (n.nodeType === 3) return n.textContent;
    if (n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true') return '';
    return [...n.childNodes].map(walk).join('');
  };
  return walk(b).replace(/\s+/g, ' ').trim();
}
const px = (v) => parseFloat(v);

describe('K-DSU-9 td-tabs countStyle dot', () => {
  it('1. dot: no visible number, name keeps the count, tone attribute kept', async () => {
    const el = await mount([{ id: 'w', label: 'Chờ xử lý', count: 4, tone: 'warning', countStyle: 'dot' }]);
    expect(pill(el, 'w').dataset.countStyle).to.equal('dot');
    expect(pill(el, 'w').dataset.tone).to.equal('warning');
    expect(seen(el, 'w'), 'nothing seen').to.equal('');
    expect(readName(btn(el, 'w'))).to.equal('Chờ xử lý, 4');
    expect(pill(el, 'w').outerHTML).to.equal('<span class="td-tabs__count" data-tone="warning" data-count-style="dot"><span class="td-tabs__count-sep">, </span><span class="td-tabs__count-sr">4</span></span>');
    const cs = getComputedStyle(pill(el, 'w'));
    expect(px(cs.width)).to.equal(8);
    expect(px(cs.height)).to.equal(8);
    expect(cs.backgroundColor).to.not.equal('rgba(0, 0, 0, 0)');
    expect(px(cs.borderTopWidth)).to.equal(0);
  });

  it('2. countLabel is the screen-reader text of a dot', async () => {
    const el = await mount([{ id: 'w', label: 'Chờ xử lý', count: 4, countLabel: '4 đơn mới', countStyle: 'dot' }]);
    expect(readName(btn(el, 'w'))).to.equal('Chờ xử lý, 4 đơn mới');
    expect(seen(el, 'w')).to.equal('');
  });

  it('3. tone colours: each tone has its own fill, from the tone tokens', async () => {
    const tones = ['neutral', 'info', 'success', 'warning', 'danger'];
    const el = await mount(tones.map((t) => ({ id: t, label: t, count: 1, tone: t, countStyle: 'dot' })));
    const fills = tones.map((t) => getComputedStyle(pill(el, t)).backgroundColor);
    expect(new Set(fills).size, fills.join(' | ')).to.equal(5);
    host.style.setProperty('--td-badge-warning-ink', 'rgb(1, 2, 3)');
    expect(getComputedStyle(pill(el, 'warning')).backgroundColor).to.equal('rgb(1, 2, 3)');
    host.style.removeProperty('--td-badge-warning-ink');
  });

  it('4. a dot never changes the tab height and is the same in size sm', async () => {
    for (const size of ['md', 'sm']) {
      const plain = await mount([{ id: 'a', label: 'A' }], { size });
      const h = btn(plain, 'a').getBoundingClientRect().height;
      host.innerHTML = '';
      const el = await mount([{ id: 'a', label: 'A', count: 3, tone: 'danger', countStyle: 'dot' }], { size });
      expect(btn(el, 'a').getBoundingClientRect().height, size).to.equal(h);
      expect(px(getComputedStyle(pill(el, 'a')).width), size).to.equal(8);
      host.innerHTML = '';
    }
  });

  it('5. default unchanged: no countStyle / any other value is the pill, markup byte for byte', async () => {
    const el = await mount([{ id: 'a', label: 'A', count: 2, tone: 'danger' }]);
    const html = pill(el, 'a').outerHTML;
    expect(html).to.equal('<span class="td-tabs__count" data-tone="danger"><span class="td-tabs__count-sep">, </span>2</span>');
    expect(seen(el, 'a')).to.equal('2');
    for (const bad of ['pill', 'DOT', ' dot', '', null, true, 1, {}]) {
      el.tabs = [{ id: 'a', label: 'A', count: 2, tone: 'danger', countStyle: bad }];
      await settle();
      expect(pill(el, 'a').outerHTML, String(bad)).to.equal(html);
    }
    el.tabs = [{ id: 'a', label: 'A', countStyle: 'dot' }];
    await settle();
    expect(pill(el, 'a') === null, 'a style without a count draws nothing').to.equal(true);
  });

  it('6. setTabCount: 5th argument sets / keeps / resets the style in place', async () => {
    const el = await mount([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]);
    const b = btn(el, 'a');
    el.setTabCount('a', 2, 'warning', undefined, 'dot');
    expect(btn(el, 'a') === b, 'same node').to.equal(true);
    expect(pill(el, 'a').dataset.countStyle).to.equal('dot');
    expect(seen(el, 'a')).to.equal('');
    expect(readName(b)).to.equal('A, 2');
    el.setTabCount('a', 5);
    expect(pill(el, 'a').dataset.countStyle, 'kept when omitted, also across a count change').to.equal('dot');
    expect(readName(b)).to.equal('A, 5');
    expect(pill(el, 'a').dataset.tone).to.equal('warning');
    el.setTabCount('a', 5, undefined, '5 đơn');
    expect(readName(b)).to.equal('A, 5 đơn');
    el.setTabCount('a', 5, undefined, undefined, 'pill');
    expect(pill(el, 'a').hasAttribute('data-count-style'), 'reset to the pill').to.equal(false);
    expect(seen(el, 'a')).to.equal('5');
    expect(pill(el, 'a').querySelector('[aria-hidden="true"]').textContent).to.equal('5');
    el.setTabCount('a', 5, undefined, '', 'dot');
    el.setTabCount('a', null);
    expect(pill(el, 'a') === null).to.equal(true);
    el.setTabCount('a', 1);
    expect(pill(el, 'a').hasAttribute('data-count-style'), 'a cleared count forgot its style').to.equal(false);
    expect(btn(el, 'b').querySelector('.td-tabs__count') === null, 'neighbours untouched').to.equal(true);
  });

  it('7. link mode: <a data-count data-count-style="dot"> is adopted', async () => {
    const el = document.createElement('td-tabs');
    el.setAttribute('aria-label', 'Cài đặt');
    el.innerHTML = '<a href="/a" data-tab-id="a" data-count="2" data-tone="danger" data-count-style="dot">A</a><a href="/b" data-tab-id="b" data-count="7">B</a>';
    host.appendChild(el);
    await settle();
    expect(pill(el, 'a').dataset.countStyle).to.equal('dot');
    expect(seen(el, 'a')).to.equal('');
    expect(readName(btn(el, 'a'))).to.equal('A, 2');
    expect(seen(el, 'b')).to.equal('7');
  });

  it('8. a locked tab: the dot takes the disabled colour, whatever its tone', async () => {
    const el = await mount([{ id: 'a', label: 'A', count: 2, tone: 'danger', countStyle: 'dot', disabled: true }, { id: 'b', label: 'B', count: 2, tone: 'danger', countStyle: 'dot' }]);
    expect(getComputedStyle(pill(el, 'a')).backgroundColor).to.not.equal(getComputedStyle(pill(el, 'b')).backgroundColor);
  });

  it('9. XSS: count / countLabel that look like HTML are text', async () => {
    const el = await mount([{ id: 'a', label: 'A', count: '<img src=x onerror="window.__tdXss=1">', countLabel: '<b>x</b>', countStyle: 'dot' }]);
    expect(el.querySelectorAll('img, b').length).to.equal(0);
    el.setTabCount('a', '<i>1</i>', undefined, undefined, 'dot');
    expect(el.querySelectorAll('i').length).to.equal(0);
    expect(window.__tdXss).to.equal(undefined);
  });

  it('10. td_tabs() parity: the row PHP prints is what td-tabs builds from the same data (test/php/td-tabs.test.js RICH_ROW)', async () => {
    const SSR = '<div class="td-tabs td-tabs--sm td-tabs--fit" role="tablist" aria-label="Lọc theo trạng thái"><span class="td-tabs__indicator" aria-hidden="true"></span>'
      + '<button type="button" role="tab" class="td-tabs__tab" id="st-tab-0" data-tab-id="new" aria-selected="false" tabindex="-1"><span class="td-tabs__label" data-label="Mới">Mới</span><span class="td-tabs__count" data-tone="warning" data-count-style="dot"><span class="td-tabs__count-sep">, </span><span class="td-tabs__count-sr">4 đơn mới</span></span></button>'
      + '<button type="button" role="tab" class="td-tabs__tab" id="st-tab-1" data-tab-id="paid" aria-selected="true" tabindex="0"><span class="td-tabs__label" data-label="Đã trả">Đã trả</span><span class="td-tabs__count" data-tone="success"><span class="td-tabs__count-sep">, </span>99+</span></button>'
      + '<button type="button" role="tab" class="td-tabs__tab" id="st-tab-2" data-tab-id="err" aria-selected="false" tabindex="-1"><span class="td-tabs__label" data-label="Lỗi">Lỗi</span><span class="td-tabs__count" data-tone="danger"><span class="td-tabs__count-sep">, </span><span aria-hidden="true">2</span><span class="td-tabs__count-sr">2 lỗi</span></span></button>'
      + '<button type="button" role="tab" class="td-tabs__tab" id="st-tab-3" data-tab-id="off" aria-selected="false" tabindex="-1" aria-disabled="true" title="Chưa có quyền"><span class="td-tabs__label" data-label="Khoá">Khoá</span></button></div>';
    const el = await mount([
      { id: 'new', label: 'Mới', count: 4, tone: 'warning', countStyle: 'dot', countLabel: '4 đơn mới' },
      { id: 'paid', label: 'Đã trả', count: '99+', tone: 'success' },
      { id: 'err', label: 'Lỗi', count: 2, tone: 'danger', countLabel: '2 lỗi' },
      { id: 'off', label: 'Khoá', disabled: true, disabledReason: 'Chưa có quyền' },
    ], { id: 'st', size: 'sm', layout: 'fit', 'active-tab': 'paid', 'aria-label': 'Lọc theo trạng thái' });
    const row = el.querySelector(':scope > .td-tabs').cloneNode(true);
    for (const a of ['data-state', 'style', 'data-overflow', 'data-scroll-start', 'data-scroll-end']) row.removeAttribute(a);
    expect(row.outerHTML).to.equal(SSR);
  });
});
