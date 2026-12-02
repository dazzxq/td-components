import { expect } from '@esm-bundle/chai';
import './td-dropdown.js';

// v0.134.0 (plan docs/internal/plans/v0.134.0-dropdown-render-value.md) — td-dropdown `renderValue` (the trigger's
// value drawn by the site), in Chromium, Firefox AND WebKit. DOM nodes are compared as booleans / strings (a failing
// chai assertion carrying DOM nodes hangs the runner).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const host = document.createElement('div');
document.body.appendChild(host);
const raf = () => new Promise((r) => requestAnimationFrame(r));
async function settle(n = 2) { for (let i = 0; i < n; i++) await raf(); }
afterEach(() => {
  for (const d of host.querySelectorAll('td-dropdown')) if (d._isOpen) d.close();
  host.innerHTML = '';
});
const value = (el) => el.querySelector('.td-dropdown__value');
const rendered = (el) => value(el).querySelector(':scope > .td-dropdown__value-render');
const sr = (el) => value(el).querySelector(':scope > .td-sr-only');
const STATUS = [
  { value: 'new', label: 'Mới', icon: 'star' },
  { value: 'used', label: 'Đã dùng', swatch: '#ca8a04' },
  { value: 'old', label: 'Cũ' },
];
function dd(attrs = 'aria-label="Tình trạng"', options = STATUS) {
  host.insertAdjacentHTML('beforeend', `<td-dropdown ${attrs}></td-dropdown>`);
  const el = host.lastElementChild;
  el.options = options.map((o) => ({ ...o }));
  return el;
}
function badge(item) {
  const b = document.createElement('span');
  b.className = 'site-badge';
  b.textContent = `● ${item.label}`;
  b.style.color = item.value === 'new' ? 'rgb(22, 163, 74)' : 'rgb(202, 138, 4)'; // CSSOM, CSP safe
  return b;
}

describe('v0.134.0 td-dropdown renderValue', () => {
  it('a Node replaces the trigger text; lead kept; site content aria-hidden + a visually hidden label; ctx.label, this', async () => {
    const el = dd('aria-label="Tình trạng" value="new"');
    const calls = [];
    el.renderValue = function (item, ctx) { calls.push([item.value, ctx.label, this === el]); return badge(item); };
    await settle();
    expect(rendered(el)?.querySelector('.site-badge')?.textContent).to.equal('● Mới');
    expect(rendered(el).getAttribute('aria-hidden')).to.equal('true');
    expect(sr(el)?.textContent).to.equal('Mới');
    expect(!!value(el).querySelector(':scope > .td-dropdown__value-icon')).to.equal(true);
    expect([...value(el).childNodes].some((n) => n.nodeType === 3)).to.equal(false);
    expect(calls[calls.length - 1]).to.deep.equal(['new', 'Mới', true]);
    expect(rendered(el).querySelector('.site-badge').style.color).to.equal('rgb(22, 163, 74)');
    // the swatch dot stays (coloured) for an option that has one
    el.setValue('used');
    await settle();
    expect(value(el).querySelector(':scope > svg.td-dropdown__swatch circle')?.getAttribute('fill')).to.equal('#ca8a04');
    expect(rendered(el)?.textContent).to.equal('● Đã dùng');
    expect(sr(el).textContent).to.equal('Đã dùng');
  });

  it('a string is text (never HTML); null / "" / a throw keep the label text (a throw is logged)', async () => {
    const el = dd('aria-label="Tình trạng" value="new"');
    const errs = [];
    const orig = console.error;
    console.error = (...a) => errs.push(a.map(String).join(' '));
    try {
      el.renderValue = (item) => {
        if (item.value === 'new') return '<img src=x onerror=alert(1)>';
        if (item.value === 'used') return null;
        if (item.value === 'old') return '';
        return undefined;
      };
      expect(rendered(el)?.textContent).to.equal('<img src=x onerror=alert(1)>');
      expect(value(el).querySelector('img')).to.equal(null);
      el.setValue('used');
      expect(value(el).textContent).to.equal('Đã dùng');
      expect(rendered(el)).to.equal(null);
      expect(sr(el)).to.equal(null);
      el.setValue('old');
      expect(value(el).textContent).to.equal('Cũ');
      expect(rendered(el)).to.equal(null);
      el.renderValue = () => { throw new Error('boom'); };
      expect(value(el).textContent).to.equal('Cũ');
      expect(rendered(el)).to.equal(null);
      expect(errs.some((m) => m.includes('renderValue failed'))).to.equal(true);
    } finally { console.error = orig; }
  });

  it('never for the placeholder nor action mode', async () => {
    let n = 0;
    const el = dd('aria-label="Tình trạng" placeholder="Chọn"');
    el.renderValue = (item) => { n++; return badge(item); };
    await settle();
    expect(value(el).textContent).to.equal('Chọn');
    expect(value(el).hasAttribute('data-placeholder')).to.equal(true);
    const act = dd('aria-label="Thêm" mode="action" placeholder="Thêm trạng thái"');
    act.renderValue = (item) => { n++; return badge(item); };
    await settle();
    expect(rendered(act)).to.equal(null);
    expect(value(act).textContent).to.equal('Thêm trạng thái');
    expect(n).to.equal(0);
  });

  it('selection changes re-draw (setValue, a user pick, clear); assigning / null re-draws; a non-function is null', async () => {
    const el = dd('aria-label="Tình trạng" allow-clear');
    el.renderValue = badge;
    el.setValue('old');
    expect(rendered(el)?.textContent).to.equal('● Cũ');
    el.open();
    await settle();
    el._menuElement.querySelector('.td-dropdown__option[data-value="new"]').click();
    await settle();
    expect(el.getValue()).to.equal('new');
    expect(rendered(el)?.textContent).to.equal('● Mới');
    el.setValue(null);
    expect(rendered(el)).to.equal(null);
    expect(value(el).hasAttribute('data-placeholder')).to.equal(true);
    el.setValue('used');
    el.renderValue = null;
    expect(rendered(el)).to.equal(null);
    expect(sr(el)).to.equal(null);
    expect(value(el).textContent).to.equal('Đã dùng');
    el.renderValue = (item) => `[${item.label}]`;
    expect(rendered(el)?.textContent).to.equal('[Đã dùng]');
    el.renderValue = 'nope';
    expect(el.renderValue).to.equal(null);
    expect(value(el).textContent).to.equal('Đã dùng');
  });

  it('a structural re-render (label-key) re-applies it; the label copy follows the label key', async () => {
    const el = dd('aria-label="Tình trạng" value="a"', [{ value: 'a', label: 'A', name: 'Tên A' }]);
    el.renderValue = (item, { label }) => `<${label}>`;
    expect(rendered(el)?.textContent).to.equal('<A>');
    el.setAttribute('label-key', 'name');
    await settle();
    expect(rendered(el)?.textContent).to.equal('<Tên A>');
    expect(sr(el)?.textContent).to.equal('Tên A');
  });

  it('a clipped value gets title = the item label (never the site Node text)', async () => {
    const long = 'Tình trạng rất dài để bị cắt bớt trong một trigger hẹp';
    const el = dd('aria-label="Tình trạng" value="x"', [{ value: 'x', label: long }]);
    el.style.width = '120px';
    el.style.display = 'block';
    el.renderValue = (item) => badge(item);
    await settle(4);
    expect(value(el).scrollWidth > value(el).clientWidth).to.equal(true);
    expect(value(el).getAttribute('title')).to.equal(long);
  });
});
