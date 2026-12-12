import { expect } from '@esm-bundle/chai';
import { lockScroll } from './scroll-lock.js';
import { TdModal } from '../feedback/td-modal.js';
import { TdToast } from '../feedback/td-toast.js';
import '../feedback/td-scroll-top.js';
import { setViewport } from '@web/test-runner-commands';

// v0.150.0 (dcms2, owner 2026-12-12): the DEFAULT lock is the padding path — overflow hidden + padding-inline-end =
// the classic scrollbar's width + --td-scroll-lock-gap on <html>; no gutter kept, the strip is never painted, the modal
// is full-bleed, and fixed kit elements that stay visible (toasts, td-scroll-top) do not move. The gutter path is an
// opt-in (--td-scroll-lock-strategy: gutter). Needs a classic scrollbar: the `scrollbars` group (Chromium with
// --hide-scrollbars dropped), Linux CI engines, or one forced with ::-webkit-scrollbar (Chromium / WebKit); an engine
// that yields none (Firefox on macOS: overlay scrollbars) skips the geometry cases.

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const root = document.documentElement;
const gap = () => window.innerWidth - root.clientWidth;

const sheet = document.createElement('style');
sheet.textContent = 'html{background-color:rgb(240,235,230)}body{margin:0}.sp-tall{height:300vh}';
document.head.appendChild(sheet);
const tall = document.createElement('div');
tall.className = 'sp-tall';
tall.innerHTML = '<div class="sp-mark">m</div>';
document.body.appendChild(tall);
await frames();

let forced = false;
if (!(gap() > 0)) {
  const f = document.createElement('style');
  f.textContent = 'html::-webkit-scrollbar{width:15px;height:15px;background:#ddd}html::-webkit-scrollbar-thumb{background:#888}';
  tall.remove(); // WebKit picks the scrollbar type when the page first overflows
  document.head.appendChild(f);
  await frames();
  document.body.appendChild(tall);
  await frames();
  if (gap() > 0) forced = true; else f.remove();
}
const W0 = gap();
const engine = /Firefox/.test(navigator.userAgent) ? 'firefox' : /Chrome/.test(navigator.userAgent) ? 'chromium' : 'webkit';
console.log(`[scroll-lock.padding] ${engine}: ${W0 > 0 ? `classic scrollbar ${W0}px${forced ? ' (forced ::-webkit-scrollbar)' : ' (real)'}` : 'OVERLAY scrollbars: geometry cases skipped'}`);
const needGap = (title, fn) => it(title, async function () { if (!(W0 > 0)) this.skip(); await fn(); });

/** width a fixed inset-0 box leaves uncovered (a kept gutter: CSSOM clientWidth only subtracts a drawn scrollbar) */
function strip() {
  const p = document.createElement('div');
  for (const [k, v] of [['position', 'fixed'], ['top', '0'], ['right', '0'], ['bottom', '0'], ['left', '0'], ['visibility', 'hidden']]) p.style.setProperty(k, v);
  root.appendChild(p);
  const w = Math.round(window.innerWidth - p.getBoundingClientRect().width);
  p.remove();
  return w;
}
const markRight = () => tall.firstElementChild.getBoundingClientRect().right;
const leases = [];
const lock = () => { const r = lockScroll(); leases.push(r); return r; };

describe('scroll lock default = padding path (v0.150.0)', () => {
  afterEach(async () => {
    while (leases.length) leases.pop()();
    TdModal.closeAll();
    TdToast.clear();
    document.querySelectorAll('td-scroll-top').forEach((e) => e.remove());
    root.style.removeProperty('--td-scroll-lock-strategy');
    root.style.removeProperty('background-color');
    await setViewport({ width: 800, height: 600 });
    await wait(30);
  });

  needGap('padding + --td-scroll-lock-gap, no inline scrollbar-gutter, nothing moves, everything restored', async () => {
    const x0 = markRight();
    const release = lock();
    expect(root.style.getPropertyValue('overflow')).to.equal('hidden');
    expect(root.style.getPropertyValue('scrollbar-gutter'), 'no gutter kept').to.equal('');
    expect(root.style.getPropertyValue('padding-inline-end')).to.equal(`${W0}px`);
    expect(root.style.getPropertyPriority('padding-inline-end')).to.equal('important');
    expect(root.style.getPropertyValue('--td-scroll-lock-gap')).to.equal(`${W0}px`);
    expect(gap(), 'the scrollbar is gone').to.equal(0);
    expect(markRight()).to.equal(x0);
    release();
    leases.pop();
    expect(root.getAttribute('style') || '').to.equal('');
    expect(markRight()).to.equal(x0);
  });

  needGap('the strip is never painted on the padding path (modal open → html background untouched)', async () => {
    root.style.setProperty('background-color', 'rgb(9, 8, 7)', 'important');
    TdModal.show({ title: 'x', body: '<p>b</p>' });
    expect(root.style.getPropertyValue('background-color')).to.equal('rgb(9, 8, 7)');
    expect(root.style.getPropertyValue('padding-inline-end')).to.not.equal('');
    TdModal.closeAll();
    await wait(30);
    expect(root.style.getPropertyValue('background-color')).to.equal('rgb(9, 8, 7)');
    expect(root.style.getPropertyPriority('background-color')).to.equal('important');
  });

  for (const [w, h] of [[390, 844], [1280, 800]]) {
    needGap(`modal is full-bleed on the padding path at ${w}×${h} (no inset by the gap)`, async () => {
      await setViewport({ width: w, height: h });
      await frames();
      const id = TdModal.show({ title: 'x', body: '<p>b</p>' });
      await frames();
      const m = document.getElementById(id);
      expect(root.style.getPropertyValue('--td-scroll-lock-gap')).to.equal(`${W0}px`);
      expect(getComputedStyle(m).insetInlineEnd ?? getComputedStyle(m).right).to.equal('0px');
      for (const el of [m, m.querySelector('.td-modal__backdrop')]) {
        const r = el.getBoundingClientRect();
        expect(Math.abs(r.left), el.className).to.be.at.most(0.5);
        expect(Math.abs(r.right - window.innerWidth), el.className).to.be.at.most(0.5);
      }
      if (w < 720) { // phone: the bottom sheet spans the whole width
        await wait(400);
        const d = m.querySelector('.td-modal__dialog').getBoundingClientRect();
        expect(Math.abs(d.right - window.innerWidth), 'sheet right edge').to.be.at.most(0.5);
      }
    });
  }

  for (const placement of ['top-end', 'bottom-start', 'top-center']) {
    needGap(`a visible ${placement} toast does not move when the lock removes the scrollbar`, async () => {
      TdToast.show('Đã lưu', 'success', { duration: 60000, placement });
      await wait(300);
      const t = document.querySelector('.td-toast');
      const before = t.getBoundingClientRect();
      const release = lock();
      await frames();
      const after = t.getBoundingClientRect();
      expect(Math.abs(after.left - before.left), 'left').to.be.at.most(0.5);
      expect(Math.abs(after.right - before.right), 'right').to.be.at.most(0.5);
      release();
      leases.pop();
      await frames();
      expect(Math.abs(t.getBoundingClientRect().right - before.right), 'after release').to.be.at.most(0.5);
    });
  }

  needGap('phone lanes (< 480): a visible toast keeps its box across the lock', async () => {
    await setViewport({ width: 390, height: 844 });
    await frames();
    TdToast.show('Đã lưu', 'info', { duration: 60000, placement: 'top-end' });
    await wait(300);
    const t = document.querySelector('.td-toast');
    const before = t.getBoundingClientRect();
    lock();
    await frames();
    const after = t.getBoundingClientRect();
    expect(Math.abs(after.left - before.left), 'left').to.be.at.most(0.5);
    expect(Math.abs(after.right - before.right), 'right').to.be.at.most(0.5);
  });

  needGap('td-scroll-top keeps its place across the lock', async () => {
    const el = document.createElement('td-scroll-top');
    document.body.appendChild(el);
    await frames();
    const b = el.querySelector('.td-scroll-top');
    const before = b.getBoundingClientRect().right;
    lock();
    await frames();
    expect(Math.abs(b.getBoundingClientRect().right - before)).to.be.at.most(0.5);
  });

  it('no classic scrollbar (short page) → overflow only, nothing else written', async () => {
    tall.className = '';
    await frames();
    try {
      if (gap() > 0) return; // a host / engine gutter on a short page: covered by scroll-lock.host-gutter
      lock();
      expect(root.style.getPropertyValue('padding-inline-end')).to.equal('');
      expect(root.style.getPropertyValue('--td-scroll-lock-gap')).to.equal('');
      expect(root.style.getPropertyValue('scrollbar-gutter')).to.equal('');
    } finally {
      while (leases.length) leases.pop()();
      tall.className = 'sp-tall';
      await frames();
    }
  });

  needGap('opt-in --td-scroll-lock-strategy: gutter → the ≤ 0.149 gutter path (or padding where the gutter cannot hold)', async () => {
    root.style.setProperty('--td-scroll-lock-strategy', 'gutter');
    const x0 = markRight();
    lock();
    const held = root.style.getPropertyValue('scrollbar-gutter') === 'stable';
    if (held) {
      expect(root.style.getPropertyValue('padding-inline-end')).to.equal('');
      expect(root.style.getPropertyValue('--td-scroll-lock-gap')).to.equal('');
      expect(strip(), 'gutter kept').to.equal(W0);
    } else {
      // Chromium ignores scrollbar-gutter on a root with a custom ::-webkit-scrollbar → padding fallback
      expect(forced || !CSS.supports('scrollbar-gutter', 'stable'), 'only a forced / unsupported gutter falls back').to.equal(true);
      expect(root.style.getPropertyValue('padding-inline-end')).to.equal(`${W0}px`);
    }
    expect(markRight()).to.equal(x0);
    console.log(`[scroll-lock.padding] ${engine}: opt-in gutter ${held ? 'held' : 'fell back to padding'}`);
  });
});
