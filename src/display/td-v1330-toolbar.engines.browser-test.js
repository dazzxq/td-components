import { expect } from '@esm-bundle/chai';
import { sendKeys } from '@web/test-runner-commands';
import { TdToolbar } from './td-toolbar.js';
import '../form/td-action-button.js';

// v0.133.0 (plan docs/internal/plans/v0.133.0-toolbar.md) — <td-toolbar>: role + name (label / site aria-label restore /
// aria-labelledby / default), roving tabindex (one Tab stop, ←/→ wrap, Home / End, skip disabled / hidden, keep
// aria-disabled, text inputs keep arrows, modifiers / ↑↓ ignored), dynamic items (add / remove / disable / membership
// attributes), nested toolbar, disconnect restores tabindex, separators, wrap layout, pressed fill. Strict
// style-src-attr: no violation. Chromium + Firefox + WebKit.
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
const settle = async () => { await Promise.resolve(); await Promise.resolve(); await raf(); };
const key = (el, k, init = {}) => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, composed: true, ...init });
  el.dispatchEvent(e);
  return e;
};
const btn = (id, extra = '') => `<button type="button" class="td-btn td-btn--action td-btn--action-sm" data-id="${id}" aria-label="${id}"${extra}>${id}</button>`;
const zeros = (tb) => [...tb.querySelectorAll('[tabindex="0"]')].map((e) => e.dataset.id || e.localName);
const ids = (tb) => tb._items.map((e) => e.dataset.id || e.closest('[data-id]')?.dataset.id || e.localName);

async function mount(inner, attrs = '') {
  root.innerHTML = `<button type="button" data-before>avant</button><td-toolbar ${attrs}>${inner}</td-toolbar><button type="button" data-after>après</button>`;
  await settle();
  return root.querySelector('td-toolbar');
}

afterEach(() => { root.innerHTML = ''; });

describe('v0.133.0 td-toolbar — role and name', () => {
  it('role toolbar + default name; label → aria-label, changed, removed', async () => {
    const tb = await mount(btn('a'));
    expect(tb instanceof TdToolbar).to.equal(true);
    expect(tb.getAttribute('role')).to.equal('toolbar');
    expect(tb.getAttribute('aria-label')).to.equal(TdToolbar.labels.toolbar);
    tb.setAttribute('label', ' Định dạng ');
    expect(tb.getAttribute('aria-label')).to.equal('Định dạng');
    tb.setAttribute('label', 'Khác');
    expect(tb.getAttribute('aria-label')).to.equal('Khác');
    tb.removeAttribute('label');
    expect(tb.getAttribute('aria-label')).to.equal(TdToolbar.labels.toolbar);
  });

  it('a site aria-label is kept, overridden by label, restored when label goes', async () => {
    const tb = await mount(btn('a'), 'aria-label="Site"');
    expect(tb.getAttribute('aria-label')).to.equal('Site');
    tb.setAttribute('label', 'Kit');
    expect(tb.getAttribute('aria-label')).to.equal('Kit');
    tb.setAttribute('label', '');
    expect(tb.getAttribute('aria-label')).to.equal('Site');
  });

  it('a site aria-label set after the kit default is never removed by a later sync', async () => {
    const tb = await mount(btn('a'));
    tb.setAttribute('aria-label', 'Site sau');
    tb.refresh();
    expect(tb.getAttribute('aria-label')).to.equal('Site sau');
    tb.setAttribute('label', 'Kit');
    tb.removeAttribute('label');
    expect(tb.getAttribute('aria-label')).to.equal('Site sau');
  });

  it('aria-labelledby alone: no aria-label written', async () => {
    const tb = await mount(btn('a'), 'aria-labelledby="x"');
    expect(tb.hasAttribute('aria-label')).to.equal(false);
  });
});

describe('v0.133.0 td-toolbar — roving tabindex', () => {
  it('one Tab stop (the first item), td-action-button counts through its <button>', async () => {
    const tb = await mount(`${btn('a')}${btn('b')}<td-action-button icon="link" label="Liên kết" size="sm" data-id="c"></td-action-button>`);
    await settle();
    expect(ids(tb)).to.deep.equal(['a', 'b', 'c']);
    expect(zeros(tb)).to.deep.equal(['a']);
    expect(tb.querySelectorAll('[tabindex="-1"]').length).to.equal(2);
    expect(tb.querySelector('td-action-button button').getAttribute('tabindex')).to.equal('-1');
  });

  it('ArrowRight / ArrowLeft wrap around, Home / End', async () => {
    const tb = await mount(`${btn('a')}${btn('b')}${btn('c')}`);
    const [a, b, c] = tb._items;
    a.focus();
    expect(key(a, 'ArrowRight').defaultPrevented).to.equal(true);
    expect(document.activeElement).to.equal(b);
    expect(zeros(tb)).to.deep.equal(['b']);
    key(b, 'End');
    expect(document.activeElement).to.equal(c);
    key(c, 'ArrowRight');
    expect(document.activeElement).to.equal(a);
    key(a, 'ArrowLeft');
    expect(document.activeElement).to.equal(c);
    key(c, 'Home');
    expect(document.activeElement).to.equal(a);
    expect(zeros(tb)).to.deep.equal(['a']);
  });

  it('real keys: Tab enters on the current item, the next Tab leaves the toolbar', async () => {
    const tb = await mount(`${btn('a')}${btn('b')}${btn('c')}`);
    root.querySelector('[data-before]').focus();
    await sendKeys({ press: 'Tab' });
    expect(document.activeElement.dataset.id).to.equal('a');
    await sendKeys({ press: 'ArrowRight' });
    expect(document.activeElement.dataset.id).to.equal('b');
    await sendKeys({ press: 'Tab' });
    expect(document.activeElement.hasAttribute('data-after')).to.equal(true);
    await sendKeys({ press: 'Shift+Tab' });
    expect(document.activeElement.dataset.id).to.equal('b', 'back to the last focused item');
    expect(zeros(tb)).to.deep.equal(['b']);
  });

  it('disabled and hidden items skipped, aria-disabled kept', async () => {
    const tb = await mount(`${btn('a')}${btn('b', ' disabled')}<span hidden>${btn('c')}</span>${btn('d', ' aria-disabled="true"')}${btn('e', ' hidden')}`);
    expect(ids(tb)).to.deep.equal(['a', 'd']);
    const a = tb._items[0];
    a.focus();
    key(a, 'ArrowRight');
    expect(document.activeElement.dataset.id).to.equal('d');
    expect(tb.querySelector('[data-id="c"]').hasAttribute('tabindex')).to.equal(false);
  });

  it('a click (focus) makes that item the Tab stop', async () => {
    const tb = await mount(`${btn('a')}${btn('b')}${btn('c')}`);
    tb._items[2].focus();
    expect(zeros(tb)).to.deep.equal(['c']);
  });

  it('text input keeps its arrows; modifiers, ArrowUp / ArrowDown and prevented events are ignored', async () => {
    const tb = await mount(`${btn('a')}<input data-id="in" aria-label="Cỡ chữ">${btn('b')}`);
    expect(ids(tb)).to.deep.equal(['a', 'in', 'b']);
    const [a, input] = tb._items;
    input.focus();
    expect(key(input, 'ArrowRight').defaultPrevented).to.equal(false);
    expect(document.activeElement).to.equal(input);
    a.focus();
    expect(key(a, 'ArrowRight', { altKey: true }).defaultPrevented).to.equal(false);
    expect(key(a, 'ArrowDown').defaultPrevented).to.equal(false);
    expect(key(a, 'ArrowUp').defaultPrevented).to.equal(false);
    expect(document.activeElement).to.equal(a);
    a.addEventListener('keydown', (e) => e.preventDefault(), { once: true });
    key(a, 'ArrowRight');
    expect(document.activeElement).to.equal(a, 'a site handler that consumed the key wins');
  });
});

describe('v0.133.0 td-toolbar — dynamic items', () => {
  it('an added button gets -1; removing / disabling the current moves the Tab stop', async () => {
    const tb = await mount(`${btn('a')}${btn('b')}${btn('c')}`);
    tb.insertAdjacentHTML('beforeend', btn('d'));
    await settle();
    expect(tb.querySelector('[data-id="d"]').getAttribute('tabindex')).to.equal('-1');
    tb._items[1].focus();
    tb.querySelector('[data-id="b"]').remove();
    await settle();
    expect(zeros(tb)).to.deep.equal(['c'], 'the item now at the old index');
    tb.querySelector('[data-id="c"]').disabled = true;
    await settle();
    expect(zeros(tb)).to.deep.equal(['d']);
    expect(tb.querySelector('[data-id="c"]').hasAttribute('tabindex')).to.equal(false, 'original tabindex restored');
    tb.querySelector('[data-id="d"]').hidden = true;
    await settle();
    expect(zeros(tb)).to.deep.equal(['a'], 'clamped to the last item');
  });

  it('membership attributes: href, type, role', async () => {
    const tb = await mount(`${btn('a')}<a data-id="l">Liên kết</a><input data-id="i" type="hidden"><div data-id="r">R</div>`);
    expect(ids(tb)).to.deep.equal(['a']);
    tb.querySelector('[data-id="l"]').setAttribute('href', '#x');
    tb.querySelector('[data-id="i"]').setAttribute('type', 'checkbox');
    tb.querySelector('[data-id="r"]').setAttribute('role', 'button');
    await settle();
    expect(ids(tb)).to.deep.equal(['a', 'l', 'i', 'r']);
    expect(zeros(tb)).to.deep.equal(['a']);
    tb.querySelector('[data-id="l"]').removeAttribute('href');
    await settle();
    expect(ids(tb)).to.deep.equal(['a', 'i', 'r']);
    expect(tb.querySelector('[data-id="l"]').hasAttribute('tabindex')).to.equal(false);
  });

  it('refresh() re-reads at once (no microtask wait) and re-writes the default name', async () => {
    const tb = await mount(`${btn('a')}${btn('b')}`);
    tb.querySelector('[data-id="a"]').disabled = true;
    tb.refresh();
    expect(zeros(tb)).to.deep.equal(['b']);
    const old = TdToolbar.labels.toolbar;
    TdToolbar.labels.toolbar = 'Toolbar';
    try {
      tb.refresh();
      expect(tb.getAttribute('aria-label')).to.equal('Toolbar');
    } finally {
      TdToolbar.labels.toolbar = old;
    }
  });

  it('a nested td-toolbar owns its own items', async () => {
    const tb = await mount(`${btn('a')}<td-toolbar label="Trong">${btn('n1')}${btn('n2')}</td-toolbar>${btn('b')}`);
    const inner = tb.querySelector('td-toolbar');
    expect(ids(tb)).to.deep.equal(['a', 'b']);
    expect(ids(inner)).to.deep.equal(['n1', 'n2']);
    expect(inner.querySelector('[data-id="n1"]').getAttribute('tabindex')).to.equal('0');
  });

  it('disconnect restores the original tabindex values; re-connect rebinds', async () => {
    const tb = await mount(`${btn('a')}${btn('b', ' tabindex="3"')}`);
    expect(zeros(tb)).to.deep.equal(['a']);
    tb.remove();
    expect(tb.querySelector('[data-id="a"]').hasAttribute('tabindex')).to.equal(false);
    expect(tb.querySelector('[data-id="b"]').getAttribute('tabindex')).to.equal('3');
    root.appendChild(tb);
    await settle();
    expect(zeros(tb)).to.deep.equal(['a']);
    const a = tb._items[0];
    a.focus();
    key(a, 'ArrowRight');
    expect(document.activeElement.dataset.id).to.equal('b');
  });
});

describe('v0.133.0 td-toolbar — layout and look', () => {
  it('separator role / orientation (site values kept), not an item', async () => {
    const tb = await mount(`${btn('a')}<span class="td-toolbar__sep"></span><span class="td-toolbar__sep" role="none"></span>${btn('b')}`);
    const [s1, s2] = tb.querySelectorAll('.td-toolbar__sep');
    expect(s1.getAttribute('role')).to.equal('separator');
    expect(s1.getAttribute('aria-orientation')).to.equal('vertical');
    expect(s2.getAttribute('role')).to.equal('none');
    expect(s1.getBoundingClientRect().width).to.be.closeTo(1, 0.5);
    expect(ids(tb)).to.deep.equal(['a', 'b']);
  });

  it('wraps in a narrow container (no horizontal overflow); a group stays on one line while it fits', async () => {
    const many = Array.from({ length: 12 }, (_, i) => btn(`t${i}`)).join('');
    const tb = await mount(`<div class="td-toolbar__group" role="group" aria-label="G">${btn('g1')}${btn('g2')}${btn('g3')}</div><span class="td-toolbar__sep"></span>${many}`);
    tb.style.inlineSize = '200px';
    await raf();
    const tops = new Set([...tb.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().top)));
    expect(tops.size > 1, 'more than one line').to.equal(true);
    expect(tb.scrollWidth <= tb.clientWidth + 1, 'no horizontal overflow').to.equal(true);
    const g = [...tb.querySelectorAll('.td-toolbar__group button')].map((b) => Math.round(b.getBoundingClientRect().top));
    expect(new Set(g).size).to.equal(1);
    expect(getComputedStyle(tb).flexWrap).to.equal('wrap');
  });

  it('a pressed action button has the "on" fill; the toolbar has no surface', async () => {
    const tb = await mount(`${btn('a', ' aria-pressed="false"')}${btn('b', ' aria-pressed="true"')}`);
    const [a, b] = tb._items;
    const bgA = getComputedStyle(a).backgroundColor;
    const bgB = getComputedStyle(b).backgroundColor;
    expect(bgB).to.not.equal(bgA);
    expect(bgB).to.not.equal('rgba(0, 0, 0, 0)');
    const cs = getComputedStyle(tb);
    expect(cs.backgroundColor).to.equal('rgba(0, 0, 0, 0)');
    expect(cs.boxShadow).to.equal('none');
    expect(tb.getAttribute('aria-pressed')).to.equal(null);
    b.click();
    expect(b.getAttribute('aria-pressed')).to.equal('true', 'the kit never flips aria-pressed');
  });

  it('no CSP violation', () => {
    expect(violations).to.deep.equal([]);
  });
});
