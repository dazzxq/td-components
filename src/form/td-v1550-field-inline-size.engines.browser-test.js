import { expect } from '@esm-bundle/chai';

// K-DSU-7 — `--td-field-inline-size`: the opt-in fixed inline size of ONE field (td-input-field / td-number-input host, or the
// bare `.td-field` root of PHP td_field / td_number_input without element mode). Unset => nothing changes (host: auto, native
// root: 100%, stepper: 9rem). The token does not inherit; `full-width` wins. Chromium, Firefox AND WebKit.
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
/** test scaffolding only (not kit CSS): the block / flex row / grid the field sits in */
function mount(html, containerCss) {
  const wrap = document.createElement('div');
  wrap.style.cssText = containerCss;
  wrap.innerHTML = html;
  document.body.appendChild(wrap);
  cleanup.push(() => wrap.remove());
  return wrap;
}
const W = (el) => el.getBoundingClientRect().width;
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
const TOKEN = '--td-field-inline-size';
const BLOCK = 'inline-size:600px';
const ROW = 'display:flex;inline-size:600px;gap:8px;align-items:flex-start';
const GRID = 'display:grid;grid-template-columns:300px;justify-items:start';
const REM = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
const NATIVE = '<div class="td-field td-field--md"><label class="td-field__label">a</label><div class="td-field__box"><input class="td-field__control"></div></div>';
const HOSTS = { 'td-input-field': '<td-input-field label="a"></td-input-field>', 'td-number-input': '<td-number-input label="a"></td-number-input>' };

describe('K-DSU-7 field inline size — default unchanged (token unset)', () => {
  for (const [tag, html] of Object.entries(HOSTS)) {
    it(tag + ': block host fills its parent, flex host keeps its content width, computed inline-size is auto-like', async () => {
      const b = mount(html, BLOCK);
      const f = mount(html, ROW);
      await settle();
      expect(near(W(b.firstElementChild), 600), 'block: full width as before').to.equal(true);
      expect(W(f.firstElementChild) < 400, 'flex row: content width as before').to.equal(true);
      expect(getComputedStyle(f.firstElementChild).flexGrow).to.equal('0');
    });
  }

  it('native .td-field root: 100% of its parent in block, flex and grid', async () => {
    for (const css of [BLOCK, ROW, GRID]) {
      const w = mount(NATIVE, css);
      await settle();
      const root = w.firstElementChild;
      const parent = css === GRID ? 300 : 600;
      // flex item / grid item with width:100% = the parent's inline size (as before the token existed)
      expect(near(W(root), parent), css + ' → ' + W(root)).to.equal(true);
    }
  });

  it('td-number-input[stepper]: still 9rem (--td-number-stepper-w) without the token', async () => {
    const w = mount('<td-number-input stepper label="a"></td-number-input>', BLOCK);
    await settle();
    expect(near(W(w.firstElementChild), 9 * REM)).to.equal(true);
  });
});

describe('K-DSU-7 field inline size — the token', () => {
  for (const [tag, html] of Object.entries(HOSTS)) {
    it(tag + ': token on the host sets the width in a block and in a flex row, and is capped at the parent', async () => {
      for (const css of [BLOCK, ROW]) {
        const w = mount(html, css);
        const host = w.firstElementChild;
        await settle();
        const before = W(host);
        host.style.setProperty(TOKEN, '7rem');
        await settle();
        expect(near(W(host), 7 * REM), css + ' → ' + W(host)).to.equal(true);
        host.style.setProperty(TOKEN, '50%');
        await settle();
        expect(near(W(host), 300), '50% of the parent').to.equal(true);
        host.style.setProperty(TOKEN, '200rem');
        await settle();
        expect(near(W(host), 600), 'never wider than the parent').to.equal(true);
        host.style.removeProperty(TOKEN);
        await settle();
        expect(near(W(host), before, 0.5), 'removing the token restores the default (' + before + ')').to.equal(true);
      }
    });
  }

  it('native .td-field root: the token sets the width (the class option of td_field lands on this root)', async () => {
    const w = mount(NATIVE, BLOCK);
    const root = w.firstElementChild;
    root.style.setProperty(TOKEN, '7rem');
    await settle();
    expect(near(W(root), 7 * REM)).to.equal(true);
    root.style.setProperty(TOKEN, '99rem');
    await settle();
    expect(near(W(root), 600), 'capped at the parent').to.equal(true);
  });

  it('td-number-input[stepper]: the token replaces the 9rem default', async () => {
    const w = mount('<td-number-input stepper label="a"></td-number-input>', BLOCK);
    const host = w.firstElementChild;
    host.style.setProperty(TOKEN, '12rem');
    await settle();
    expect(near(W(host), 12 * REM)).to.equal(true);
  });

  it('td-number-input[stepper] + full-width: keeps its own 9rem (the token is skipped), as before the token existed', async () => {
    const w = mount('<td-number-input stepper full-width label="a"></td-number-input>', BLOCK);
    const host = w.firstElementChild;
    await settle();
    expect(near(W(host), 9 * REM)).to.equal(true);
    host.style.setProperty(TOKEN, '12rem');
    await settle();
    expect(near(W(host), 9 * REM), 'token ignored with full-width').to.equal(true);
  });

  it('keywords are not lengths: auto => the field is auto-sized; `initial` resets the token (stepper back to 9rem)', async () => {
    const w = mount('<td-number-input stepper label="a"></td-number-input>', BLOCK);
    const host = w.firstElementChild;
    host.style.setProperty(TOKEN, '12rem');
    await settle();
    host.style.setProperty(TOKEN, 'initial');
    await settle();
    expect(near(W(host), 9 * REM), 'initial = unset').to.equal(true);
  });

  it('does not inherit: a token on a wrapper resizes neither the nested hosts nor the inner .td-field', async () => {
    const w = mount(Object.values(HOSTS).join('') + NATIVE, BLOCK);
    w.style.setProperty(TOKEN, '7rem');
    await settle();
    for (const el of w.children) expect(near(W(el), 600), el.localName + ' ' + W(el)).to.equal(true);
  });

  it('upgraded td-input-field: the inner .td-field follows the host width (not the token twice)', async () => {
    await import('./td-input-field.js');
    const w = mount('<td-input-field label="Nhãn" name="n"></td-input-field>', BLOCK);
    const host = w.firstElementChild;
    host.style.setProperty(TOKEN, '7rem');
    await settle();
    const inner = host.querySelector('.td-field');
    expect(near(W(host), 7 * REM)).to.equal(true);
    expect(inner && near(W(inner), W(host), 1.5), 'inner fills the host').to.equal(true);
  });

  it('full-width wins: host / native root with both fill the grid cell', async () => {
    const w = mount('<td-input-field full-width></td-input-field><td-number-input full-width></td-number-input>' + NATIVE.replace('td-field--md', 'td-field--md td-field--full'), GRID);
    for (const el of w.children) el.style.setProperty(TOKEN, '7rem');
    await settle();
    const [a, b, c] = w.children;
    expect(near(W(a), 300), 'td-input-field ' + W(a)).to.equal(true);
    expect(near(W(b), 300), 'td-number-input ' + W(b)).to.equal(true);
    expect(near(W(c), 300), 'native ' + W(c)).to.equal(true);
  });
});
