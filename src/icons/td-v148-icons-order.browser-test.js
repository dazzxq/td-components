// v0.148.0 (ADR 0054): a real component (td-checkbox: its uses module installs "check") is imported BEFORE the full
// facade → listIcons() under the facade is still every core name in icons.json order, then site icons in registration
// order (the 0.146.0 list); hasIcon / tdIcon of a core name the checkbox did not bring are synchronous after the facade.
import { expect } from '@esm-bundle/chai';
import '../form/td-checkbox.js';
import { listIcons as before, _iconLazyState } from './icon-runtime.js';
import { CORE_NAMES } from './core-names.js';

const early = before();

describe('v0.148.0 listIcons order: component first, facade after', () => {
  it('before the facade: only the installed core icons (the checkbox brings "check")', () => {
    expect(early).to.include('check');
    expect(early.length).to.be.lessThan(CORE_NAMES.size);
    expect(_iconLazyState().requested).to.deep.equal([]);
  });

  it('after the facade: canonical core order, then site icons in registration order', async () => {
    const { listIcons, registerIcons, tdIcon } = await import('./td-icon.js');
    registerIcons({ 'site-b': { nodes: [['path', { d: 'M1 1h2' }]] }, 'site-a': { nodes: [['path', { d: 'M2 2h2' }]] } });
    expect(listIcons()).to.deep.equal([...CORE_NAMES, 'site-b', 'site-a']);
    const svg = tdIcon('calendar');
    expect(svg.querySelector('path, circle, rect, line, polyline')).to.not.equal(null);
    expect(_iconLazyState().pending).to.equal(0);
  });
});
