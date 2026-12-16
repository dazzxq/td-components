import { expect } from '@esm-bundle/chai';
import './td-timeline.js';

// item.current → li[aria-current="true"] + the --td-timeline-current-* tint / 2px inline-start edge. First current wins
// (one warning), append cannot displace it, the default (no current) paints nothing extra, the tokens re-colour it.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const root = document.createElement('div');
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const warns = [];
const origWarn = console.warn;
beforeEach(() => {
  warns.length = 0;
  console.warn = (...a) => { warns.push(a.map(String).join(' ')); };
});
afterEach(() => {
  console.warn = origWarn;
  root.innerHTML = '';
});

const T = (id, h, extra = {}) => ({ id, title: id.toUpperCase(), time: `2026-10-05T0${h}:00:00Z`, ...extra });

async function mk(items) {
  const wrap = document.createElement('div');
  root.appendChild(wrap);
  wrap.innerHTML = '<td-timeline time-zone="UTC"></td-timeline>';
  const el = wrap.querySelector('td-timeline');
  el.now = new Date('2026-10-05T12:00:00Z');
  el.items = items;
  await raf();
  return el;
}
const body = (el, id) => el.querySelector(`li[data-id="${id}"] > .td-timeline__body`);

describe('td-timeline item.current', () => {
  it('default: no aria-current, no tint, no edge (unchanged)', async () => {
    const el = await mk([T('a', 1), T('b', 2)]);
    expect(el.querySelector('[aria-current]')).to.equal(null);
    const cs = getComputedStyle(body(el, 'a'));
    expect(cs.borderInlineStartWidth).to.equal('0px');
    expect(cs.backgroundColor).to.equal('rgba(0, 0, 0, 0)');
    expect(warns).to.deep.equal([]);
  });

  it('current: true → aria-current="true" on the li; 2px inline-start edge + tint; text colour unchanged', async () => {
    const el = await mk([T('a', 1), T('b', 2, { current: true })]);
    const li = el.querySelector('li[data-id="b"]');
    expect(li.getAttribute('aria-current')).to.equal('true');
    expect(el.querySelectorAll('[aria-current]').length).to.equal(1);
    const cs = getComputedStyle(body(el, 'b'));
    expect(cs.borderInlineStartWidth).to.equal('2px');
    expect(cs.borderInlineStartStyle).to.equal('solid');
    expect(cs.backgroundColor).to.not.equal('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(body(el, 'b').querySelector('.td-timeline__title')).color)
      .to.equal(getComputedStyle(body(el, 'a').querySelector('.td-timeline__title')).color);
    expect(el.items.find((i) => i.id === 'b').current).to.equal(true);
  });

  it('tokens re-colour the tint and the edge', async () => {
    const el = await mk([T('a', 1, { current: true })]);
    el.style.setProperty('--td-timeline-current-bg', 'rgb(1, 2, 3)');
    el.style.setProperty('--td-timeline-current-border', 'rgb(4, 5, 6)');
    const cs = getComputedStyle(body(el, 'a'));
    expect(cs.backgroundColor).to.equal('rgb(1, 2, 3)');
    expect(cs.borderInlineStartColor).to.equal('rgb(4, 5, 6)');
  });

  it('first current wins, later ones are normalised to false, ONE warning', async () => {
    const el = await mk([T('a', 1, { current: true }), T('b', 2, { current: true }), T('c', 3, { current: true })]);
    expect([...el.querySelectorAll('[aria-current]')].map((n) => n.getAttribute('data-id'))).to.deep.equal(['a']);
    expect(warns.filter((w) => w.includes('current: true')).length).to.equal(1);
    expect(el.items.filter((i) => i.current).map((i) => i.id)).to.deep.equal(['a']);
  });

  it('append / "Xem thêm" pages cannot displace the existing current item', async () => {
    const el = await mk([T('a', 1, { current: true }), T('b', 2)]);
    el.append([T('n', 5, { current: true })]);
    expect([...el.querySelectorAll('[aria-current]')].map((n) => n.getAttribute('data-id'))).to.deep.equal(['a']);
    expect(warns.some((w) => w.includes('current: true'))).to.equal(true);
  });

  it('append may set the current item when there is none yet', async () => {
    const el = await mk([T('a', 1)]);
    el.append([T('n', 5, { current: true })]);
    expect([...el.querySelectorAll('[aria-current]')].map((n) => n.getAttribute('data-id'))).to.deep.equal(['n']);
  });

  it('works with group="none" and order="asc" (the marker stays on the item, not the position)', async () => {
    const wrap = document.createElement('div');
    root.appendChild(wrap);
    wrap.innerHTML = '<td-timeline time-zone="UTC" group="none" order="asc"></td-timeline>';
    const el = wrap.querySelector('td-timeline');
    el.items = [T('a', 1), T('b', 2, { current: true }), T('c', 3)];
    await raf();
    expect(el.querySelector('[aria-current]').getAttribute('data-id')).to.equal('b');
  });
});
