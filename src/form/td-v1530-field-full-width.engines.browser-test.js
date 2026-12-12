import { expect } from '@esm-bundle/chai';

// K-DSU-13 — `full-width` on a field host in Chromium, Firefox AND WebKit: in a flex row the host grows into the space the
// siblings leave (default: it keeps its content width — the grow is 0), in a grid whose items are start-aligned it spans
// the cell (default: it shrinks to its content). Without the attribute NOTHING changes (computed flex-grow 0 /
// justify-self auto on every host, before AND after the upgrade). Pure CSS: also true for the pre-upgrade host.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
await document.fonts?.ready;

const raf = () => new Promise((r) => requestAnimationFrame(r));
async function settle(n = 3) { for (let i = 0; i < n; i++) await raf(); }
const cleanup = [];
afterEach(() => cleanup.splice(0).forEach((f) => f()));
/** test scaffolding only (not kit CSS): the row / grid the host sits in */
function mount(html, containerCss) {
  const wrap = document.createElement('div');
  wrap.style.cssText = containerCss;
  wrap.innerHTML = html;
  document.body.appendChild(wrap);
  cleanup.push(() => wrap.remove());
  return wrap;
}
const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol;

const TAGS = ['input-field', 'number-input', 'dropdown', 'datetime-picker', 'datetime-range', 'chip-input', 'tree-select',
  'color-picker', 'scan-input', 'icon-picker', 'slider', 'rich-text', 'otp-input', 'dropzone', 'check-matrix'];
const ROW = 'display:flex;inline-size:600px;gap:8px;align-items:flex-start';
const SIDE = '<span style="flex:none;inline-size:80px;block-size:10px"></span>';

describe('K-DSU-13 full-width — pre-upgrade hosts (CSS only, no module loaded)', () => {
  it('default: no field host grows or stretches (computed flex-grow 0, justify-self auto)', async () => {
    const w = mount(TAGS.map((t) => `<td-${t}></td-${t}>`).join(''), ROW);
    await settle();
    for (const el of w.children) {
      const cs = getComputedStyle(el);
      expect(cs.flexGrow, el.localName + ' flex-grow').to.equal('0');
      expect(cs.justifySelf, el.localName + ' justify-self').to.equal('auto');
    }
  });

  for (const tag of TAGS) {
    it(`td-${tag}[full-width] fills the rest of a flex row; without it the host stays at its content width`, async () => {
      const w = mount(`<td-${tag}></td-${tag}>${SIDE}`, ROW);
      const host = w.firstElementChild;
      await settle();
      const natural = host.getBoundingClientRect().width;
      expect(natural < 400, 'default stays narrow').to.equal(true);
      host.setAttribute('full-width', ''); // live toggle works too
      await settle();
      expect(near(host.getBoundingClientRect().width, 600 - 80 - 8), 'fills the remainder').to.equal(true);
      host.removeAttribute('full-width');
      await settle();
      expect(near(host.getBoundingClientRect().width, natural, 0.5), 'back to the default').to.equal(true);
    });
  }

  it('grid with start-aligned items: the host spans its cell only with full-width', async () => {
    const w = mount('<td-dropdown></td-dropdown><td-dropdown full-width></td-dropdown>', 'display:grid;grid-template-columns:300px;justify-items:start');
    await settle();
    const [a, b] = w.children;
    expect(a.getBoundingClientRect().width < 100, 'default shrinks to content').to.equal(true);
    expect(near(b.getBoundingClientRect().width, 300), 'spans the cell').to.equal(true);
  });
});

describe('K-DSU-13 full-width — upgraded hosts', () => {
  const MODS = {
    'input-field': './td-input-field.js', 'number-input': './td-number-input.js', dropdown: './td-dropdown.js',
    'datetime-picker': './td-datetime-picker.js', 'chip-input': './td-chip-input.js', 'color-picker': './td-color-picker.js',
  };
  before(async () => { for (const m of Object.values(MODS)) await import(m); });

  for (const tag of Object.keys(MODS)) {
    it(`td-${tag} (defined): default unchanged, full-width fills the row`, async () => {
      const w = mount(`<td-${tag} label="Nhãn" name="n"></td-${tag}>${SIDE}`, ROW);
      const host = w.firstElementChild;
      await settle();
      const cs = getComputedStyle(host);
      expect(cs.flexGrow, 'default flex-grow').to.equal('0');
      expect(cs.justifySelf, 'default justify-self').to.equal('auto');
      const natural = host.getBoundingClientRect().width;
      host.setAttribute('full-width', '');
      await settle();
      expect(near(host.getBoundingClientRect().width, 600 - 80 - 8), 'fills the remainder').to.equal(true);
      expect(host.getBoundingClientRect().width >= natural - 0.5, 'never narrower than the default').to.equal(true);
      // the inner control follows the host (it is not left at its own narrow width)
      const inner = host.querySelector('.td-field, .td-dropdown, .td-dtp, .td-chip-input, .td-color, .td-number');
      expect(inner === null || inner.getBoundingClientRect().width >= host.getBoundingClientRect().width - 1.5, 'control fills the host').to.equal(true);
    });
  }

  it('a sibling that cannot shrink keeps its width (the host takes only the remainder)', async () => {
    const w = mount(`<td-input-field label="a" full-width></td-input-field>${SIDE}`, ROW);
    await settle();
    expect(near(w.lastElementChild.getBoundingClientRect().width, 80, 0.5)).to.equal(true);
  });
});
