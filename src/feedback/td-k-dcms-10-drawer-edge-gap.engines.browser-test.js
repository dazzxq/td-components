import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';

// K-DCMS-10 — --td-drawer-edge-gap: the page strip left beside a drawer below 720px. Default 3rem (unchanged), clamped at
// 0px, <720px only, host value copied to the body-child root like --td-drawer-w; full width = gap 0px + --td-drawer-w: 100%.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const { TdDrawer } = await import('./td-drawer.js');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const nextEvent = (el, name) => new Promise((r) => el.addEventListener(name, r, { once: true }));
const openRoot = () => [...document.body.querySelectorAll(':scope > .td-drawer-root')].filter((r) => r.getAttribute('data-state') !== 'closing').pop() || null;
const panelW = () => Math.round(openRoot().querySelector('.td-drawer__panel').getBoundingClientRect().width);
const cw = () => document.documentElement.clientWidth;

const extra = [];
afterEach(async () => {
  document.querySelectorAll('td-drawer').forEach((d) => { if (d.open) d._releaseNow?.(); });
  extra.splice(0).forEach((f) => f());
  document.documentElement.style.removeProperty('--td-drawer-edge-gap');
  document.documentElement.style.removeProperty('--td-drawer-w');
  await setViewport({ width: 800, height: 600 });
  await wait(350);
});

/** A declarative host with inline custom properties (CSSOM-safe: set through style.setProperty). */
async function openHost(props, size = 'xl') {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<td-drawer label="G" size="${size}"><p>x</p></td-drawer>`;
  document.body.appendChild(wrap);
  extra.push(() => wrap.remove());
  const host = wrap.querySelector('td-drawer');
  for (const [k, v] of Object.entries(props)) host.style.setProperty(k, v);
  const opened = nextEvent(host, 'open');
  host.show();
  await opened;
  return host;
}

describe('td-drawer --td-drawer-edge-gap (K-DCMS-10)', () => {
  beforeEach(async () => { await setViewport({ width: 400, height: 700 }); });

  it('default unchanged: below 720 the panel is at most 100% - 3rem', async () => {
    const h = TdDrawer.open({ label: 'm', size: 'xl', body: 'x' });
    await nextEvent(h.element, 'open');
    expect(panelW()).to.equal(cw() - 48);
    h.close();
    await h.closed;
  });

  it('a host value reaches the portaled root and sets the strip', async () => {
    await openHost({ '--td-drawer-edge-gap': '1rem' });
    expect(openRoot().style.getPropertyValue('--td-drawer-edge-gap')).to.equal('1rem');
    expect(panelW()).to.equal(cw() - 16);
  });

  it('a :root value applies to every drawer', async () => {
    document.documentElement.style.setProperty('--td-drawer-edge-gap', '2rem');
    const h = TdDrawer.open({ label: 'm', size: 'xl', body: 'x' });
    await nextEvent(h.element, 'open');
    expect(panelW()).to.equal(cw() - 32);
    h.close();
    await h.closed;
  });

  it('a stylesheet rule on .td-drawer-root applies (no inline copy shadows it), and a host value still wins over it', async () => {
    const st = document.createElement('style');
    st.textContent = '.td-drawer-root { --td-drawer-edge-gap: 0px; }';
    document.head.appendChild(st);
    extra.push(() => st.remove());
    const h = TdDrawer.open({ label: 'm', size: 'xl', body: 'x' });
    await nextEvent(h.element, 'open');
    expect(openRoot().style.getPropertyValue('--td-drawer-edge-gap')).to.equal('');
    expect(panelW()).to.equal(Math.min(768, cw()));
    h.close();
    await h.closed;
    await openHost({ '--td-drawer-edge-gap': '1rem' });
    expect(panelW()).to.equal(cw() - 16);
  });

  it('full width recipe: gap 0px + --td-drawer-w: 100% covers the whole viewport width; gap 0px alone only lifts the cap', async () => {
    await openHost({ '--td-drawer-edge-gap': '0px', '--td-drawer-w': '100%' }, 'sm');
    expect(panelW()).to.equal(cw());
    document.querySelectorAll('td-drawer').forEach((d) => d._releaseNow?.());
    await openHost({ '--td-drawer-edge-gap': '0px' }, 'sm');
    expect(panelW()).to.equal(Math.min(320, cw())); // sm = 20rem: gap alone does not widen it
  });

  it('negative gap is clamped at 0px (never wider than the viewport)', async () => {
    await openHost({ '--td-drawer-edge-gap': '-2rem', '--td-drawer-w': '100%' });
    expect(panelW()).to.equal(cw());
  });

  it('at 720px and wider the gap has no effect', async () => {
    await setViewport({ width: 1000, height: 700 });
    await openHost({ '--td-drawer-edge-gap': '20rem' }, 'lg');
    expect(panelW()).to.equal(576); // 36rem
  });
});
