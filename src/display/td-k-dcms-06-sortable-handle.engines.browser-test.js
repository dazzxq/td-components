import { expect } from '@esm-bundle/chai';
import './td-sortable.js';

// K-DCMS-06 — --td-sortable-handle-w / -h: opt-in size of the drag handle. Unset => the old 2rem x 2rem box (default unchanged,
// for the kit button, the app-printed button[data-td-sort-handle] and the empty placeholder). Set on the host => inherited by the handle.
// The coarse-pointer floor (max(--td-touch-min, token)) is pinned by the node CSS test (a coarse pointer cannot be emulated here).
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const root = document.createElement('div');
document.body.appendChild(root);
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
afterEach(() => { root.innerHTML = ''; });

async function mk(hostStyle = '') {
  root.innerHTML = '<td-sortable role="none"><div data-td-sort-item data-id="a"><span data-td-sort-handle></span>A</div>'
    + '<div data-td-sort-item data-id="b"><button type="button" data-td-sort-handle aria-label="b"></button>B</div>'
    + '<div data-td-sort-item data-id="c">C</div></td-sortable>';
  const host = root.firstElementChild;
  if (hostStyle) for (const [k, v] of Object.entries(hostStyle)) host.style.setProperty(k, v);
  await raf(); await raf();
  return host;
}
const box = (n) => { const r = n.getBoundingClientRect(); return [Math.round(r.width * 100) / 100, Math.round(r.height * 100) / 100]; };
const handles = (host) => [...host.querySelectorAll('.td-sortable__handle')];

describe('K-DCMS-06 sortable handle size tokens', () => {
  it('default unchanged: every handle is 2rem x 2rem (32px)', async () => {
    const host = await mk();
    const hs = handles(host);
    expect(hs.length).to.equal(3);
    for (const h of hs) expect(box(h)).to.deep.equal([32, 32]);
  });

  it('tokens on the host size every handle (w x h), kit-created and app-printed alike', async () => {
    const host = await mk({ '--td-sortable-handle-w': '1.25rem', '--td-sortable-handle-h': '2rem' });
    for (const h of handles(host)) expect(box(h)).to.deep.equal([20, 32]);
  });

  it('one token alone leaves the other axis at the default', async () => {
    const host = await mk({ '--td-sortable-handle-w': '3rem' });
    for (const h of handles(host)) expect(box(h)).to.deep.equal([48, 32]);
  });

  it('the not-yet-upgraded empty placeholder follows the tokens too (no layout shift)', async () => {
    const wrap = document.createElement('div');
    wrap.style.setProperty('--td-sortable-handle-w', '1.25rem');
    wrap.innerHTML = '<span data-td-sort-handle id="ph"></span>';
    root.appendChild(wrap);
    await raf();
    const ph = wrap.firstElementChild;
    expect(getComputedStyle(ph).minWidth).to.equal('20px');
    expect(getComputedStyle(ph).minHeight).to.equal('32px');
    wrap.style.removeProperty('--td-sortable-handle-w');
    expect(getComputedStyle(ph).minWidth).to.equal('32px');
  });
});
