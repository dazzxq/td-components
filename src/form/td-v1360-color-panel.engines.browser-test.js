import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';
import { TdColorPanel } from './td-color-panel.js';
import './td-color-picker.js';

// v0.136.0 (plan docs/internal/plans/v0.136.0-color-panel.md) — <td-color-panel>: presets (defaults, attribute,
// property {value,label,id} wins, '' → none, bad entries warned once), names (label / template), value → aria-pressed
// + Tab stop (silent, no re-render), `pick` {value,id,label} on every activation incl. the selected colour, "Xoá màu"
// + allow-clear="false", keyboard (one Tab stop, 2-D arrows by the measured columns, Home / End, Enter / Space; Escape
// never handled), focus() (Tab stop / clear / no-op), re-render keeps focus, colours through CSSOM only (strict
// style-src-attr: no violation), no surface of its own. Chromium + Firefox + WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const violations = [];
document.addEventListener('securitypolicyviolation', (e) => violations.push(`${e.violatedDirective} ${e.blockedURI}`));
const csp = document.createElement('meta');
csp.httpEquiv = 'Content-Security-Policy';
csp.content = "style-src-attr 'none'";
document.head.appendChild(csp);

const root = document.createElement('div');
document.body.appendChild(root);

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const settle = async () => { await Promise.resolve(); await raf(); };
const key = (el, k, init = {}) => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, composed: true, ...init });
  el.dispatchEvent(e);
  return e;
};
const sw = (el) => [...el.querySelectorAll('.td-color-panel__preset')];
const hexes = (el) => sw(el).map((b) => b.dataset.value);
const pressed = (el) => sw(el).filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.value);
const stops = (el) => sw(el).filter((b) => b.tabIndex === 0).map((b) => b.dataset.value);
const active = () => document.activeElement;

async function mount(attrs = '', { width = '', props } = {}) {
  root.className = '';
  root.innerHTML = `<button type="button" data-before>avant</button><div data-pop></div><button type="button" data-after>après</button>`;
  const pop = root.querySelector('[data-pop]');
  const el = document.createElement('td-color-panel');
  for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
  if (props) Object.assign(el, props);
  if (width) pop.style.width = width; // CSSOM (allowed): a narrow container
  pop.appendChild(el);
  await settle();
  return el;
}

afterEach(() => { root.innerHTML = ''; });

describe('td-color-panel v0.136.0', () => {
  it('defines once and is exported', () => {
    expect(customElements.get('td-color-panel')).to.equal(TdColorPanel);
    expect(TdColorPanel.defaultPresets).to.equal(customElements.get('td-color-picker').defaultPresets);
  });

  it('renders the 16 defaults, the group name, "Xoá màu"; no surface of its own', async () => {
    const el = await mount();
    expect(hexes(el)).to.deep.equal([...TdColorPanel.defaultPresets]);
    const grid = el.querySelector(':scope > .td-color-panel__presets');
    expect(grid.getAttribute('role')).to.equal('group');
    expect(grid.getAttribute('aria-label')).to.equal('Màu có sẵn');
    const clear = el.querySelector(':scope > .td-color-panel__clear');
    expect(clear.textContent).to.equal('Xoá màu');
    expect(clear.type).to.equal('button');
    const cs = getComputedStyle(el);
    expect(cs.display).to.equal('flex');
    expect(cs.backgroundColor).to.equal('rgba(0, 0, 0, 0)');
    expect(cs.boxShadow).to.equal('none');
    expect(cs.backdropFilter === undefined || cs.backdropFilter === 'none').to.equal(true);
    expect(sw(el)[0].getBoundingClientRect().width > 20).to.equal(true);
    expect(violations).to.deep.equal([]);
  });

  it('attribute presets; property {value,label,id} wins; string → attribute; null → back to the attribute', async () => {
    const el = await mount({ presets: '#ABC, red  nope', label: 'Màu chữ' });
    expect(hexes(el)).to.deep.equal(['#aabbcc', '#ff0000']);
    expect(el.querySelector('.td-color-panel__presets').getAttribute('aria-label')).to.equal('Màu chữ');
    expect(el.presets).to.deep.equal([{ value: '#aabbcc', label: '', id: null }, { value: '#ff0000', label: '', id: null }]);
    el.presets = [{ value: '#1D4ED8', label: 'Xanh thương hiệu', id: 'brand.blue' }, { value: '#000', id: 5 }, '#fff'];
    expect(hexes(el)).to.deep.equal(['#1d4ed8', '#000000', '#ffffff']);
    expect(el.presets).to.deep.equal([
      { value: '#1d4ed8', label: 'Xanh thương hiệu', id: 'brand.blue' }, { value: '#000000', label: '', id: null },
      { value: '#ffffff', label: '', id: null },
    ]);
    el.setAttribute('presets', '#123456');
    expect(hexes(el), 'the property still wins').to.deep.equal(['#1d4ed8', '#000000', '#ffffff']);
    el.presets = null;
    expect(hexes(el)).to.deep.equal(['#123456']);
    el.presets = '#654321';
    expect(el.getAttribute('presets')).to.equal('#654321');
    expect(hexes(el)).to.deep.equal(['#654321']);
  });

  it('presets="" / [] → no grid (only "Xoá màu"); bad entries → one console.warn', async () => {
    const warn = console.warn;
    const warned = [];
    console.warn = (...a) => warned.push(a.join(' '));
    try {
      const el = await mount({ presets: '' });
      expect(el.querySelector('.td-color-panel__presets')).to.equal(null);
      expect(el.querySelector('.td-color-panel__clear')).to.not.equal(null);
      el.presets = [];
      expect(el.querySelector('.td-color-panel__presets')).to.equal(null);
      expect(warned.length).to.equal(0);
      el.presets = ['nope', '#fff8', '#fff'];
      el.setAttribute('label', 'x'); // a re-render does not warn again
      expect(hexes(el)).to.deep.equal(['#ffffff']);
      expect(warned.length).to.equal(1);
      expect(warned[0]).to.match(/^td-color-panel: some presets were ignored/);
    } finally { console.warn = warn; }
  });

  it('swatch name = label (+ title), else the template with the colour name; colours through CSSOM only', async () => {
    const el = await mount({}, { props: { presets: [{ value: '#ef4444', label: '<b>Đỏ</b>', id: 'x' }, '#000000'] } });
    const [a, b] = sw(el);
    expect(a.getAttribute('aria-label')).to.equal('<b>Đỏ</b>');
    expect(a.title).to.equal('<b>Đỏ</b>');
    expect(a.querySelector('b')).to.equal(null);
    expect(b.getAttribute('aria-label')).to.equal(`${TdColorPanel.colorName('#000000')} #000000`.trim());
    expect(b.hasAttribute('title')).to.equal(false);
    expect(a.style.getPropertyValue('--_td-cp-color')).to.equal('#ef4444');
    expect(getComputedStyle(a).backgroundColor).to.equal('rgb(239, 68, 68)');
    expect(a.hasAttribute('data-id')).to.equal(false, 'the id never reaches the DOM');
    expect(document.querySelectorAll('style').length).to.equal(0);
    expect(violations).to.deep.equal([]);
  });

  it('value: normalised, marks its swatch + Tab stop; invalid / unknown → nothing; silent; no re-render', async () => {
    const events = [];
    const el = await mount({ value: '#F97316' });
    el.addEventListener('pick', (e) => events.push(e.detail));
    expect(el.value).to.equal('#f97316');
    expect(pressed(el)).to.deep.equal(['#f97316']);
    expect(stops(el)).to.deep.equal(['#f97316']);
    expect(sw(el).find((b) => b.dataset.value === '#f97316').querySelector('.td-check')).to.not.equal(null);
    const first = sw(el)[0];
    el.value = 'rgb(0, 0, 0)';
    expect(sw(el)[0]).to.equal(first, 'same nodes');
    expect(el.getAttribute('value')).to.equal('rgb(0, 0, 0)');
    expect(el.value).to.equal('#000000');
    expect(pressed(el)).to.deep.equal(['#000000']);
    el.value = 'nope';
    expect(el.value).to.equal('');
    expect(pressed(el)).to.deep.equal([]);
    el.value = '#123456'; // not in the presets
    expect(pressed(el)).to.deep.equal([]);
    expect(stops(el).length).to.equal(1);
    el.value = '';
    expect(el.hasAttribute('value')).to.equal(false);
    expect(events).to.deep.equal([]);
  });

  it('pick on every activation (also the selected colour), detail {value,id,label}; value updated first; clear', async () => {
    const el = await mount({}, { props: { presets: [{ value: '#EF4444', label: 'Đỏ', id: 'brand.red' }, '#000'] } });
    const got = [];
    el.addEventListener('pick', (e) => got.push({ ...e.detail, now: e.target.value, bubbles: e.bubbles, cancelable: e.cancelable }));
    sw(el)[0].click();
    sw(el)[0].click();
    sw(el)[1].click();
    el.querySelector('.td-color-panel__clear').click();
    expect(got).to.deep.equal([
      { value: '#ef4444', id: 'brand.red', label: 'Đỏ', now: '#ef4444', bubbles: true, cancelable: false },
      { value: '#ef4444', id: 'brand.red', label: 'Đỏ', now: '#ef4444', bubbles: true, cancelable: false },
      { value: '#000000', id: null, label: '', now: '#000000', bubbles: true, cancelable: false },
      { value: '', id: null, label: '', now: '', bubbles: true, cancelable: false },
    ]);
    expect(pressed(el)).to.deep.equal([]);
  });

  it('allow-clear="false" hides "Xoá màu" (property false → "false"; true → removed)', async () => {
    const el = await mount({ 'allow-clear': 'false' });
    expect(el.querySelector('.td-color-panel__clear')).to.equal(null);
    expect(el.allowClear).to.equal(false);
    el.allowClear = true;
    expect(el.hasAttribute('allow-clear')).to.equal(false);
    expect(el.querySelector('.td-color-panel__clear')).to.not.equal(null);
    el.allowClear = false;
    expect(el.getAttribute('allow-clear')).to.equal('false');
    el.setAttribute('allow-clear', 'off');
    expect(el.querySelector('.td-color-panel__clear')).to.equal(null);
  });

  it('keyboard: one Tab stop; 2-D arrows by the measured columns; Home / End; Enter / Space pick', async () => {
    const el = await mount({ value: '#000000' });
    const picks = [];
    el.addEventListener('pick', (e) => picks.push(e.detail.value));
    root.querySelector('[data-before]').focus();
    await sendKeys({ press: 'Tab' });
    expect(active().dataset.value).to.equal('#000000', 'the selected swatch is the Tab stop');
    await sendKeys({ press: 'Tab' });
    expect(active().classList.contains('td-color-panel__clear')).to.equal(true, 'next Tab: "Xoá màu"');
    await sendKeys({ press: 'Tab' });
    expect(active().hasAttribute('data-after')).to.equal(true);
    const items = sw(el);
    const top = items[0].offsetTop;
    const cols = items.findIndex((b) => b.offsetTop !== top);
    expect(cols).to.be.greaterThan(1);
    items[0].focus();
    await sendKeys({ press: 'ArrowRight' });
    expect(active()).to.equal(items[1]);
    expect(stops(el)).to.deep.equal([items[1].dataset.value]);
    await sendKeys({ press: 'ArrowDown' });
    expect(active()).to.equal(items[1 + cols]);
    await sendKeys({ press: 'ArrowUp' });
    expect(active()).to.equal(items[1]);
    await sendKeys({ press: 'ArrowLeft' });
    await sendKeys({ press: 'ArrowLeft' });
    expect(active()).to.equal(items[0], 'clamped at the start');
    await sendKeys({ press: 'End' });
    expect(active()).to.equal(items[items.length - 1]);
    await sendKeys({ press: 'ArrowRight' });
    expect(active()).to.equal(items[items.length - 1], 'clamped at the end');
    await sendKeys({ press: 'Home' });
    expect(active()).to.equal(items[0]);
    await sendKeys({ press: 'Enter' });
    await sendKeys({ press: 'ArrowRight' });
    await sendKeys({ press: 'Space' });
    expect(picks).to.deep.equal([items[0].dataset.value, items[1].dataset.value]);
    expect(stops(el)).to.deep.equal([items[1].dataset.value]);
  });

  it('a narrow container wraps the grid into more rows: ↓ / ↑ follow the real column count', async () => {
    const el = await mount({}, { width: '140px' });
    const items = sw(el);
    const top = items[0].offsetTop;
    const cols = items.findIndex((b) => b.offsetTop !== top);
    expect(cols).to.be.greaterThan(0);
    items[0].focus();
    key(items[0], 'ArrowDown');
    expect(active()).to.equal(items[cols]);
    const last = items.length - 1;
    items[last].focus();
    const e = key(items[last], 'ArrowDown');
    expect(active()).to.equal(items[last], 'no row below: stays');
    expect(e.defaultPrevented).to.equal(true);
  });

  it('Escape is never handled: not prevented, reaches the document', async () => {
    const el = await mount();
    let seen = null;
    const onDoc = (e) => { if (e.key === 'Escape') seen = e; };
    document.addEventListener('keydown', onDoc);
    try {
      sw(el)[2].focus();
      const e = key(sw(el)[2], 'Escape');
      expect(e.defaultPrevented).to.equal(false);
      expect(seen).to.equal(e);
      expect(active()).to.equal(sw(el)[2]);
      const c = el.querySelector('.td-color-panel__clear');
      c.focus();
      expect(key(c, 'Escape').defaultPrevented).to.equal(false);
    } finally { document.removeEventListener('keydown', onDoc); }
  });

  it('focus(): the Tab stop, else "Xoá màu", else a no-op (host never focusable)', async () => {
    const el = await mount({ value: '#3b82f6' });
    el.focus();
    expect(active().dataset.value).to.equal('#3b82f6');
    const c = await mount({ presets: '' });
    c.focus();
    expect(active()).to.equal(c.querySelector('.td-color-panel__clear'));
    const n = await mount({ presets: '', 'allow-clear': 'false' });
    const before = root.querySelector('[data-before]');
    before.focus();
    n.focus();
    expect(active()).to.equal(before);
    expect(n.hasAttribute('tabindex')).to.equal(false);
  });

  it('a re-render (presets / label) keeps the focus inside', async () => {
    const el = await mount({ presets: '#111111 #222222 #333333' });
    sw(el)[1].focus();
    el.setAttribute('label', 'Màu nền');
    expect(active().dataset.value).to.equal('#222222');
    expect(stops(el)).to.deep.equal(['#222222']);
    el.setAttribute('presets', '#444444 #555555');
    expect(el.contains(active())).to.equal(true);
    expect(active().dataset.value).to.equal('#444444');
    el.querySelector('.td-color-panel__clear').focus();
    el.presets = ['#666666'];
    expect(active().classList.contains('td-color-panel__clear')).to.equal(true);
  });

  it('moved in the DOM: one pick per click (listeners not doubled)', async () => {
    const el = await mount({ presets: '#111111' });
    let n = 0;
    el.addEventListener('pick', () => { n += 1; });
    root.appendChild(el);
    await settle();
    sw(el)[0].click();
    expect(n).to.equal(1);
    expect(violations).to.deep.equal([]);
  });
});
