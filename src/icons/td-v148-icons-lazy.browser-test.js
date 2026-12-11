import { expect } from '@esm-bundle/chai';
// v0.148.0 (K1, ADR 0054): the icon runtime alone in a real browser (src, and dist with TD_DIST=1): a core name whose
// geometry is not installed renders a pending svg and ONE real dynamic import of registry.js completes it in place
// (same markup as the facade); SSR icons printed by php/td.php are kept without loading anything; the barrel (.)
// imported later lists every core icon in icons.json order, then site icons in registration order.
// DOM nodes are compared as booleans (a chai failure carrying nodes can hang the runner).
import { tdIcon, fillIconSlots, hasIcon, listIcons, registerIcons, _iconLazyState } from './icon-runtime.js';

const settle = async () => {
  for (let i = 0; i < 400 && ['idle', 'loading'].includes(_iconLazyState().status); i += 1) await new Promise((r) => setTimeout(r, 10));
};
const SITE = { viewBox: '0 0 24 24', nodes: [['path', { d: 'M4 4h16' }]] };

describe('v0.148.0 icon runtime: SSR adoption, lazy fallback, barrel order', () => {
  it('keeps the SSR icons of php/td.php (button + empty-state fixtures) without loading the registry', async () => {
    const root = document.createElement('div');
    root.innerHTML = (await (await fetch('/test/ssr/fixtures/button.html')).text())
      + (await (await fetch('/test/ssr/fixtures/empty.html')).text());
    document.body.appendChild(root);
    const slots = [...root.querySelectorAll('[data-td-icon]')].filter((s) => s.firstElementChild?.matches('svg.td-icon'));
    expect(slots.length).to.be.greaterThan(3);
    const before = slots.map((s) => s.firstElementChild);
    fillIconSlots(root);
    expect(slots.every((s, i) => s.firstElementChild === before[i])).to.equal(true);
    expect(_iconLazyState()).to.deep.equal({ requested: [], pending: 0, status: 'idle' });
    expect(listIcons()).to.deep.equal([]);
    root.remove();
  });

  it('a core name not installed: pending svg, one dynamic import, completed in place', async () => {
    expect(hasIcon('close')).to.equal(true);
    registerIcons({ 'site-one': SITE }); // before the facade: listed after every core icon later
    const host = document.createElement('div');
    document.body.appendChild(host);
    const a = tdIcon('close');
    const b = tdIcon('x', { size: 'l', label: 'Đóng' });
    host.append(a, b);
    expect(a.hasAttribute('viewBox')).to.equal(false);
    expect(_iconLazyState().status).to.equal('loading');
    await settle();
    expect(_iconLazyState().status).to.equal('loaded');
    expect(_iconLazyState().pending).to.equal(0);
    expect(a.getAttribute('viewBox')).to.equal('0 0 24 24');
    expect(a.querySelectorAll('path, line, circle, rect, polyline').length).to.be.greaterThan(0);
    expect(a.outerHTML).to.equal(tdIcon('close').outerHTML);
    expect(b.outerHTML).to.equal(tdIcon('x', { size: 'l', label: 'Đóng' }).outerHTML);
    host.remove();
  });

  it('the barrel imported later: listIcons() = core (icons.json order) then site icons', async function () {
    this.timeout(60000); // the barrel = ~280 modules (dist: one request each), slow under three parallel engines
    const core = Object.keys((await import('./registry.js')).default);
    const barrel = await import('../../index.js');
    barrel.registerIcons({ 'site-two': SITE });
    expect(barrel.listIcons()).to.deep.equal([...core, 'site-one', 'site-two']);
    expect(listIcons()).to.deep.equal(barrel.listIcons());
  });
});
