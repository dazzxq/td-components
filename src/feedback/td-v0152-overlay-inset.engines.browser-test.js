// v0.152 — host token --td-overlay-inset-block-start (dsuite Critical Bar): the full-viewport layers (modal, drawer,
// lightbox, loading, toast root) start below a fixed site bar and stay inside the viewport; the default 0px changes nothing.
// Chromium, Firefox AND WebKit (group `engines`). Real signals only (rAF, data-state) — no fixed sleeps before geometry.
import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';
import { TdModal } from './td-modal.js';
import { TdDrawer } from './td-drawer.js';
import { TdLightbox } from './td-lightbox.js';
import { TdLoading } from './td-loading.js';
import { TdToast } from './td-toast.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const TOKEN = '--td-overlay-inset-block-start';
const html = document.documentElement;
const raf = () => new Promise((r) => requestAnimationFrame(r));
async function settle() {
  await raf();
  // finite animations only: the loading spinner / lightbox spinner repeat forever and never finish
  await Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
  await raf();
}
/** resolve with the element once it exists (a toast is rendered on a later frame) */
async function found(sel) {
  for (let i = 0; i < 120; i++) {
    const el = document.querySelector(sel);
    if (el && (!el.classList.contains('td-toast') || el.getAttribute('data-state') === 'open')) return el;
    await raf();
  }
  throw new Error('not found: ' + sel);
}
const near = (a, b) => Math.abs(a - b) <= 0.75;
const IMG = '/td-v0152-missing.png'; // never loads: the error state is enough for the geometry of the root

function geometry(el) {
  const r = el.getBoundingClientRect();
  return { top: r.top, bottom: r.bottom, height: r.height };
}
function expectBelowBar(name, el, bar) {
  const g = geometry(el);
  expect(near(g.top, bar), name + ' top ' + g.top + ' = ' + bar).to.equal(true);
  expect(g.bottom <= innerHeight + 0.75, name + ' bottom ' + g.bottom + ' <= ' + innerHeight).to.equal(true);
  expect(near(g.height, innerHeight - bar), name + ' height ' + g.height + ' = ' + (innerHeight - bar)).to.equal(true);
}

const cleanups = [];
afterEach(async () => {
  html.style.removeProperty(TOKEN);
  TdLightbox.close();
  TdModal.closeAll();
  TdLoading.hide();
  TdToast.clear();
  cleanups.splice(0).forEach((f) => f());
  document.querySelectorAll('.td-drawer-root').forEach((r) => r.remove());
  await setViewport({ width: 800, height: 600 });
  await settle();
});

/** open each layer and hand back its root */
async function openAll() {
  const modalId = TdModal.show({ title: 'M', body: 'body' });
  const drawer = TdDrawer.open({ label: 'D', body: 'body' });
  cleanups.push(() => drawer.close());
  TdLightbox.open([IMG]);
  TdLoading.show('x');
  await settle();
  return {
    modal: document.getElementById(modalId),
    drawer: document.querySelector('.td-drawer-root'),
    lightbox: document.querySelector('.td-lightbox'),
    loading: document.getElementById('td-loading'),
  };
}

describe('--td-overlay-inset-block-start', () => {
  it('default: every layer fills the viewport from y = 0 (nothing changes)', async () => {
    const l = await openAll();
    for (const [name, el] of Object.entries(l)) expectBelowBar(name, el, 0);
  });

  it('40px: modal, drawer, lightbox and loading start at 40 and end inside the viewport', async () => {
    html.style.setProperty(TOKEN, '40px');
    const l = await openAll();
    for (const [name, el] of Object.entries(l)) expectBelowBar(name, el, 40);
    // the modal dialog and the drawer panel stay inside the shifted root (never under the bar)
    expect(l.modal.querySelector('.td-modal__dialog').getBoundingClientRect().top >= 40 - 0.75).to.equal(true);
    expect(l.drawer.querySelector('.td-drawer__panel').getBoundingClientRect().top >= 40 - 0.75).to.equal(true);
  });

  it('40px on a phone viewport: the full-bleed layers still start at 40', async () => {
    await setViewport({ width: 390, height: 700 });
    html.style.setProperty(TOKEN, '40px');
    const l = await openAll();
    for (const [name, el] of Object.entries(l)) expectBelowBar(name, el, 40);
  });

  it('lightbox media are bounded by the viewport minus the bar', async () => {
    html.style.setProperty(TOKEN, '40px');
    const { lightbox } = await openAll();
    for (const el of lightbox.querySelectorAll('.td-lightbox__stage, .td-lightbox__img')) {
      const g = geometry(el);
      if (g.height === 0) continue; // the broken image has no box: only the stage / a laid-out image can be measured
      expect(g.top >= 40 - 0.75 && g.bottom <= innerHeight + 0.75, el.className + ' inside').to.equal(true);
    }
  });

  it('a tall bar (300px): the lightbox 88vh media / 72dvh sheet bounds are capped by the shifted root', async () => {
    html.style.setProperty(TOKEN, '300px');
    const { lightbox } = await openAll();
    const cap = (sel) => [...lightbox.querySelectorAll(sel)].map((el) => parseFloat(getComputedStyle(el).maxHeight)).filter((v) => !Number.isNaN(v));
    for (const v of [...cap('.td-lightbox__stage'), ...cap('.td-lightbox__img'), ...cap('.td-lightbox__video-el'), ...cap('.td-lightbox__panel')]) {
      expect(v <= innerHeight - 300 + 0.75, 'max-height ' + v + ' <= ' + (innerHeight - 300)).to.equal(true);
    }
  });

  it('toast root starts at 40; a top toast sits below the bar, a bottom toast does not move', async () => {
    const top = async () => {
      TdToast.show('top', 'info', { duration: 60000, placement: 'top-end' });
      const el = await found('.td-toasts[data-placement="top-end"] .td-toast');
      await settle();
      return el.getBoundingClientRect().top;
    };
    const bottom = async () => {
      TdToast.show('bottom', 'info', { duration: 60000, placement: 'bottom-end' });
      const el = await found('.td-toasts[data-placement="bottom-end"] .td-toast');
      await settle();
      return el.getBoundingClientRect().bottom;
    };
    const t0 = await top();
    const b0 = await bottom();
    expect(near(document.querySelector('.td-toast-root').getBoundingClientRect().top, 0)).to.equal(true);
    TdToast.clear();
    await settle();
    html.style.setProperty(TOKEN, '40px');
    const t1 = await top();
    const b1 = await bottom();
    expect(near(document.querySelector('.td-toast-root').getBoundingClientRect().top, 40), 'root top').to.equal(true);
    expect(near(t1, t0 + 40), 'top toast ' + t1 + ' = ' + (t0 + 40)).to.equal(true);
    expect(near(b1, b0), 'bottom toast does not move').to.equal(true);
  });

  it('toast narrow lane (< 480 px): the top lane moves by the bar, the bottom lane does not', async () => {
    await setViewport({ width: 400, height: 700 });
    const lane = async (edge, placement, prop) => {
      TdToast.show(edge, 'info', { duration: 60000, placement });
      const el = await found('.td-toast-lane[data-edge="' + edge + '"] .td-toast');
      await settle();
      return el.getBoundingClientRect()[prop];
    };
    const t0 = await lane('top', 'top-end', 'top');
    const b0 = await lane('bottom', 'bottom-end', 'bottom');
    TdToast.clear();
    await settle();
    html.style.setProperty(TOKEN, '40px');
    const t1 = await lane('top', 'top-end', 'top');
    const b1 = await lane('bottom', 'bottom-end', 'bottom');
    expect(near(t1, t0 + 40), 'top lane ' + t1 + ' = ' + (t0 + 40)).to.equal(true);
    expect(near(b1, b0), 'bottom lane does not move').to.equal(true);
  });
});
