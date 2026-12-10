import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';
import { TdMenu } from './td-menu.js';

// v0.142.0 (dcms2): the menu height cap is host-settable — opts.maxHeight (px) > --td-menu-max-h read on the anchor
// (the menu is portaled into body) > 448px; the viewport still bounds it; submenus follow the same cap. 3 engines.

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const host = document.createElement('div');
document.body.appendChild(host);
const frames = (n = 2) => new Promise((r) => {
  const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r());
  step(n);
});
const root = () => document.querySelector('body > .td-menu:not(.td-menu--sub)');
const sub = () => document.querySelector('body > .td-menu--sub');
const cap = (m) => m.style.getPropertyValue('max-height');
const many = (n = 60, p = 'Mục') => Array.from({ length: n }, (_, i) => ({ label: `${p} ${i + 1}` }));

function trigger(wrap = false) {
  host.innerHTML = wrap ? '<div id="w"><button type="button" id="t">Mở</button></div>' : '<button type="button" id="t">Mở</button>';
  const t = host.querySelector('#t');
  t.style.setProperty('position', 'fixed');
  t.style.setProperty('left', '40px');
  t.style.setProperty('top', '8px');
  return t;
}
async function open(opts = {}, items = many(), wrap = false) {
  const t = trigger(wrap);
  TdMenu.open(t, items, opts);
  await frames(2);
  return root();
}

describe('v0.142 TdMenu max height', () => {
  before(async () => { await setViewport({ width: 1000, height: 1000 }); });
  afterEach(() => {
    TdMenu.close();
    document.documentElement.style.removeProperty('--td-menu-max-h');
    host.innerHTML = '';
  });

  it('default stays 448px', async () => {
    const m = await open();
    expect(cap(m)).to.equal('448px');
    expect(m.scrollHeight).to.be.above(m.clientHeight);
  });

  it('opts.maxHeight sets the cap; the menu scrolls inside', async () => {
    const m = await open({ maxHeight: 640 });
    expect(cap(m)).to.equal('640px');
    expect(m.getBoundingClientRect().height).to.be.closeTo(640, 1);
    expect(m.scrollHeight).to.be.above(m.clientHeight);
  });

  it('a :root token (rem) sets the cap; opts.maxHeight beats it', async () => {
    document.documentElement.style.setProperty('--td-menu-max-h', '40rem');
    const px = 40 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    let m = await open();
    expect(parseFloat(cap(m))).to.be.closeTo(px, 0.5);
    TdMenu.close();
    m = await open({ maxHeight: 300 });
    expect(cap(m)).to.equal('300px');
  });

  it('a token on a wrapper around the trigger applies (portaled menu), not outside it', async () => {
    trigger(true);
    host.querySelector('#w').style.setProperty('--td-menu-max-h', '600px');
    TdMenu.open(host.querySelector('#t'), many());
    await frames(2);
    expect(cap(root())).to.equal('600px');
    TdMenu.close();
    const m = await open();
    expect(cap(m)).to.equal('448px');
  });

  it('none and an oversized cap are bounded by the viewport', async () => {
    document.documentElement.style.setProperty('--td-menu-max-h', 'none');
    let m = await open({}, many(120));
    const bound = window.innerHeight - 16;
    expect(parseFloat(cap(m))).to.be.at.most(bound + 0.5);
    expect(parseFloat(cap(m))).to.be.above(448);
    TdMenu.close();
    document.documentElement.style.removeProperty('--td-menu-max-h');
    m = await open({ maxHeight: 5000 }, many(120));
    expect(parseFloat(cap(m))).to.be.at.most(bound + 0.5);
    expect(m.getBoundingClientRect().bottom).to.be.at.most(window.innerHeight);
  });

  it('a % token, a junk token and a bad option fall back to 448 (one warn per open)', async () => {
    for (const v of ['50%', 'invalid', '0px']) {
      document.documentElement.style.setProperty('--td-menu-max-h', v);
      const m = await open();
      expect(cap(m), v).to.equal('448px');
      TdMenu.close();
    }
    document.documentElement.style.removeProperty('--td-menu-max-h');
    const warn = console.warn;
    let n = 0;
    console.warn = (...a) => { if (String(a[0]).includes('maxHeight')) n += 1; };
    try {
      const m = await open({ maxHeight: -5 });
      expect(cap(m)).to.equal('448px');
      window.dispatchEvent(new Event('resize'));
      window.dispatchEvent(new Event('resize'));
      await frames(3);
      expect(n).to.equal(1);
    } finally { console.warn = warn; }
  });

  it('a flyout child follows the same cap', async () => {
    await open({ maxHeight: 600 }, [{ label: 'Cha', items: many(60, 'Con') }]);
    const parent = root().querySelector('.td-menu__item--parent');
    parent.click();
    await frames(3);
    expect(cap(sub())).to.equal(`${Math.min(600, window.innerHeight - 16)}px`);
  });
});
