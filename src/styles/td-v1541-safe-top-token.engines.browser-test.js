import { expect } from '@esm-bundle/chai';

// v0.154.1 (dcms2, iOS 26 Safari): the top safe-area inset of the kit overlays reads --td-safe-area-inset-block-start.
// Desktop engines report env(safe-area-inset-top) = 0, so the default case is the 0 case; a host value is added
// exactly where env() used to be, and 0px removes it. Chromium / Firefox / WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const root = document.documentElement;
const extra = [];
afterEach(() => { extra.splice(0).forEach((f) => f()); root.style.removeProperty('--td-safe-area-inset-block-start'); });
const px = (v) => parseFloat(v);

function mount(markup) {
  const wrap = document.createElement('div');
  wrap.innerHTML = markup;
  document.body.appendChild(wrap);
  extra.push(() => wrap.remove());
  return wrap;
}
const setToken = (v) => { if (v == null) root.style.removeProperty('--td-safe-area-inset-block-start'); else root.style.setProperty('--td-safe-area-inset-block-start', v); };

// [name, markup, selector, property, kind]: 'add' = token is added to a fixed base; 'max' = max(floor, token [+ 8px])
const CASES = [
  ['modal fullViewport header', '<div class="td-modal td-modal--viewport"><div class="td-modal__header">t</div></div>', '.td-modal__header', 'paddingTop', 'add'],
  ['drawer header', '<div class="td-drawer"><div class="td-drawer__header">t</div></div>', '.td-drawer__header', 'paddingTop', 'max'],
  ['datetime popover safe-area probe', '<div class="td-dtp-pop__inset"></div>', '.td-dtp-pop__inset', 'paddingTop', 'add'],
  ['toast root', '<div class="td-toasts"></div>', '.td-toasts', 'top', 'max8'],
  // --td-lb-bar-top = max(14px | 6px short, token) on :root, read by the toolbar
  ['lightbox toolbar (--td-lb-bar-top)', '<div class="td-lightbox"><div class="td-lightbox__toolbar"></div></div>', '.td-lightbox__toolbar', 'top', 'max'],
];

describe('v0.154.1 --td-safe-area-inset-block-start', () => {
  it('the token defaults to the env() inset (0px on a desktop engine)', () => {
    const probe = mount('<div class="td-dtp-pop__inset"></div>').firstElementChild;
    expect(px(getComputedStyle(probe).paddingTop)).to.equal(0);
  });

  for (const [name, markup, sel, prop, kind] of CASES) {
    it(name + ': a host value applies, 0px removes it', () => {
      const el = mount(markup).querySelector(sel);
      const base = px(getComputedStyle(el)[prop]);
      setToken('200px');
      const big = px(getComputedStyle(el)[prop]);
      if (kind === 'add') expect(big).to.be.closeTo(base + 200, 0.5);
      else if (kind === 'max') expect(big).to.be.closeTo(200, 0.5);
      else expect(big).to.be.closeTo(208, 0.5);
      setToken('0px');
      expect(px(getComputedStyle(el)[prop])).to.be.closeTo(base, 0.5);
    });
  }
});
