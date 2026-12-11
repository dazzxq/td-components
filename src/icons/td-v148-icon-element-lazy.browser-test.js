// v0.148.0 (ADR 0054): a page that imports ONLY ./icon-element (td-icon-element.js → icon-runtime.js, no registry in
// the static closure). <td-icon name="…"> of any core name renders at once (pending SVG) and is completed after ONE lazy
// load of the registry — the same outerHTML as under the full facade. Run on src and on dist (TD_DIST=1).
import { expect } from '@esm-bundle/chai';
import './td-icon-element.js';
import { _iconLazyState } from './icon-runtime.js';

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
async function until(cond, ms = 5000) {
  const end = performance.now() + ms;
  while (performance.now() < end) { if (cond()) return true; await raf(); }
  return cond();
}

describe('v0.148.0 ./icon-element alone: host names via the lazy registry', () => {
  it('pending at once with the final attributes, completed after one load; parity with the facade', async () => {
    const box = document.createElement('div');
    box.innerHTML = '<td-icon name="calendar" size="l"></td-icon><td-icon name="x" label="Đóng"></td-icon><td-icon name="eye" variant="filled"></td-icon>';
    document.body.append(box);
    const svgs = () => [...box.querySelectorAll('td-icon > svg')];
    expect(svgs().map((s) => s.getAttribute('data-icon'))).to.deep.equal(['calendar', 'close', 'eye-filled']);
    expect(svgs()[1].getAttribute('aria-label')).to.equal('Đóng');
    expect(svgs()[1].getAttribute('role')).to.equal('img');
    expect(await until(() => _iconLazyState().status === 'loaded' && svgs().every((s) => s.childElementCount > 0))).to.equal(true);
    expect(_iconLazyState().requested).to.include.members(['calendar', 'close', 'eye-filled']);
    expect(_iconLazyState().pending).to.equal(0);
    const lazy = svgs().map((s) => s.outerHTML);
    const { tdIcon } = await import('./td-icon.js');
    const eager = [
      tdIcon('calendar', { size: 'l' }).outerHTML,
      tdIcon('x', { label: 'Đóng' }).outerHTML,
      tdIcon('eye', { variant: 'filled' }).outerHTML,
    ];
    expect(lazy).to.deep.equal(eager);
    box.remove();
  });
});
