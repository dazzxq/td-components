// v0.148.0 (ADR 0054): a page that imports ONLY ./icons/runtime (src/icons/runtime.js): site icons registered and drawn
// synchronously, the lazy registry never requested. Run on src and on dist (TD_DIST=1).
import { expect } from '@esm-bundle/chai';
import * as rt from './runtime.js';
import { _iconLazyState } from './icon-runtime.js';

describe('v0.148.0 ./icons/runtime alone', () => {
  it('exports exactly the icon API (no SVG-string helpers)', () => {
    expect(Object.keys(rt).sort()).to.deep.equal(['fillIconSlots', 'hasIcon', 'listIcons', 'registerIcons', 'resolveIconName', 'tdIcon']);
  });

  it('registerIcons + tdIcon of a site icon: synchronous, no loader', async () => {
    rt.registerIcons({ 'brand-dot': { viewBox: '0 0 24 24', paint: 'fill', nodes: [['circle', { cx: '12', cy: '12', r: '4' }]] } });
    const svg = rt.tdIcon('brand-dot', { size: 'l', label: 'Dấu' });
    expect(svg.getAttribute('class')).to.equal('td-icon td-icon--l');
    expect(svg.getAttribute('data-icon')).to.equal('brand-dot');
    expect(svg.getAttribute('aria-label')).to.equal('Dấu');
    expect(svg.innerHTML).to.equal('<title>Dấu</title><circle cx="12" cy="12" r="4"></circle>');
    expect(rt.hasIcon('brand-dot')).to.equal(true);
    expect(rt.listIcons()).to.deep.equal(['brand-dot']);
    const slot = document.createElement('div');
    slot.innerHTML = '<span data-td-icon="brand-dot"></span>';
    rt.fillIconSlots(slot);
    expect(slot.querySelector('svg[data-icon="brand-dot"] circle')).to.not.equal(null);
    await new Promise((r) => setTimeout(r, 50));
    expect(_iconLazyState().requested).to.deep.equal([]);
    expect(_iconLazyState().status).to.equal('idle');
  });

  it('a core name is still known (hasIcon true) and registerIcons refuses it', () => {
    expect(rt.hasIcon('close')).to.equal(true);
    expect(rt.resolveIconName('x')).to.equal('close');
    expect(() => rt.registerIcons({ close: { nodes: [['path', { d: 'M1 1' }]] } })).to.throw();
  });
});
