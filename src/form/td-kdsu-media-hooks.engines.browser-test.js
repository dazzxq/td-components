import { expect } from '@esm-bundle/chai';
import './td-media-field.js';
import './td-media-gallery.js';

// K-DSU-1 + K-DSU-12 (Chromium, Firefox AND WebKit).
// K-DSU-1: the radius tokens that already exist reach every box of a media slot — --td-media-field-frame-radius: the frame, the
// opener and (through the opener's overflow: hidden) the image; --td-media-gallery-radius: item, media (+ its image) and the
// Add tile. Default = the md radius, unchanged; 0 = square. No site override of .td-media-* is needed.
// K-DSU-12: td-media-gallery[empty-layout="tile"] — an empty list is ONE square tile (default: the full-row strip, unchanged);
// --td-media-gallery-empty-prompt-size / -empty-icon-size resize the prompt / icon in BOTH layouts (default = the old look).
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
const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;
const cs = (n) => getComputedStyle(n);
const corners = (n) => [cs(n).borderTopLeftRadius, cs(n).borderTopRightRadius, cs(n).borderBottomLeftRadius, cs(n).borderBottomRightRadius];
const ROOT_PX = parseFloat(cs(document.documentElement).fontSize) || 16;

/** test scaffolding only: a 600px wide box */
function box() {
  const wrap = document.createElement('div');
  wrap.style.inlineSize = '600px';
  document.body.appendChild(wrap);
  cleanup.push(() => wrap.remove());
  return wrap;
}

async function gallery(attrs = '', { n = 0, vars = {} } = {}) {
  const wrap = box();
  wrap.innerHTML = `<td-media-gallery name="g" label="G"${attrs}></td-media-gallery>`;
  const el = wrap.firstElementChild;
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  if (n) el.setAttribute('items', JSON.stringify(Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, src: `/test/fixtures/${(i % 4) + 1}.svg`, name: 'a' }))));
  await settle();
  const img = el.querySelector('.td-media-gallery__media img');
  if (img && !img.complete) await new Promise((r) => { img.onload = r; img.onerror = r; });
  return el;
}
const q = (el, sel) => el.querySelector(sel);

async function field(vars = {}) {
  const wrap = box();
  wrap.innerHTML = '<td-media-field name="f" label="F" value="m1" preview-src="/test/fixtures/1.svg" preview-alt="a"></td-media-field>';
  const el = wrap.firstElementChild;
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  await settle();
  const img = q(el, 'img.td-media-field__img');
  if (img && !img.complete) await new Promise((r) => { img.onload = r; img.onerror = r; });
  return el;
}

describe('K-DSU-1 — media radius tokens reach frame / opener / image and tile / media / Add', () => {
  it('td-media-field: default = md (frame 8px, opener 7px); the image has no radius of its own and is clipped by the opener', async () => {
    const el = await field();
    const frame = q(el, '.td-media-field__frame');
    const open = q(el, '.td-media-field__open');
    const img = q(el, '.td-media-field__img');
    expect(img, 'a filled field renders its image').to.not.equal(null);
    expect(corners(frame)).to.deep.equal(['8px', '8px', '8px', '8px']);
    expect(corners(open)).to.deep.equal(['7px', '7px', '7px', '7px']);
    expect(cs(open).overflow, 'the opener clips the image to its corners').to.equal('hidden');
    expect(corners(img)).to.deep.equal(['0px', '0px', '0px', '0px']);
  });

  it('td-media-field: --td-media-field-frame-radius: 0 squares the frame and the opener (so the clipped image) — no .td-* override', async () => {
    const el = await field({ '--td-media-field-frame-radius': '0' });
    expect(corners(q(el, '.td-media-field__frame'))).to.deep.equal(['0px', '0px', '0px', '0px']);
    expect(corners(q(el, '.td-media-field__open'))).to.deep.equal(['0px', '0px', '0px', '0px']);
    expect(cs(q(el, '.td-media-field__open')).overflow).to.equal('hidden');
  });

  it('td-media-gallery: default = md (item 8px, media 7px, Add 8px); the image has no radius and is clipped by the media box', async () => {
    const el = await gallery('', { n: 2 });
    const media = q(el, '.td-media-gallery__media');
    expect(corners(q(el, '.td-media-gallery__item'))).to.deep.equal(['8px', '8px', '8px', '8px']);
    expect(corners(media)).to.deep.equal(['7px', '7px', '7px', '7px']);
    expect(corners(q(el, '.td-media-gallery__add'))).to.deep.equal(['8px', '8px', '8px', '8px']);
    expect(cs(media).overflow).to.equal('hidden');
    expect(corners(q(media, 'img'))).to.deep.equal(['0px', '0px', '0px', '0px']);
  });

  it('td-media-gallery: --td-media-gallery-radius: 0 squares item, media and Add', async () => {
    const el = await gallery('', { n: 2, vars: { '--td-media-gallery-radius': '0' } });
    for (const sel of ['.td-media-gallery__item', '.td-media-gallery__media', '.td-media-gallery__add']) {
      expect(corners(q(el, sel)), sel).to.deep.equal(['0px', '0px', '0px', '0px']);
    }
  });

  it('one class can square a whole product-image slot (field + gallery) with the two tokens (docs recipe)', async () => {
    const wrap = box();
    wrap.className = 'site-square-media';
    wrap.style.setProperty('--td-media-field-frame-radius', '0');
    wrap.style.setProperty('--td-media-gallery-radius', '0');
    wrap.innerHTML = '<td-media-field name="f" label="F" value="m1" preview-src="/test/fixtures/1.svg"></td-media-field>'
      + '<td-media-gallery name="g" label="G" items=\'[{"id":"m1","src":"/test/fixtures/1.svg","name":"a"}]\'></td-media-gallery>';
    await settle(4);
    for (const sel of ['.td-media-field__frame', '.td-media-field__open', '.td-media-gallery__item', '.td-media-gallery__media', '.td-media-gallery__add']) {
      expect(corners(q(wrap, sel)), sel).to.deep.equal(['0px', '0px', '0px', '0px']);
    }
  });
});

describe('K-DSU-12 — empty-layout="tile" (opt-in) + prompt / icon size hooks', () => {
  it('default (no attribute): the empty Add is the full-row strip, prompt = the inherited size, icon 1.75rem — unchanged', async () => {
    const el = await gallery();
    const add = q(el, '.td-media-gallery__add');
    const list = q(el, '.td-media-gallery__list');
    expect(add.getAttribute('data-state')).to.equal('empty');
    expect(near(add.getBoundingClientRect().width, list.getBoundingClientRect().width, 1.5), 'full row').to.equal(true);
    expect(near(add.getBoundingClientRect().height, 8 * ROOT_PX, 1.5), 'empty-h 8rem').to.equal(true);
    expect(cs(q(add, '.td-media-gallery__prompt')).fontSize).to.equal(cs(add).fontSize);
    expect(cs(q(add, '.td-media-gallery__icon svg')).width).to.equal(`${1.75 * ROOT_PX}px`);
  });

  it('default: the hooks resize prompt / icon of the full-row strip too (works without the tile layout)', async () => {
    const el = await gallery('', { vars: { '--td-media-gallery-empty-prompt-size': '20px', '--td-media-gallery-empty-icon-size': '3rem' } });
    const add = q(el, '.td-media-gallery__add');
    expect(cs(q(add, '.td-media-gallery__prompt')).fontSize).to.equal('20px');
    expect(cs(q(add, '.td-media-gallery__icon svg')).width).to.equal(`${3 * ROOT_PX}px`);
    expect(near(add.getBoundingClientRect().width, q(el, '.td-media-gallery__list').getBoundingClientRect().width, 1.5)).to.equal(true);
  });

  it('empty-layout="tile": one square tile of one grid track, prompt text-xs, icon 1.5rem', async () => {
    const el = await gallery(' empty-layout="tile"');
    const add = q(el, '.td-media-gallery__add');
    const r = add.getBoundingClientRect();
    const list = q(el, '.td-media-gallery__list');
    expect(add.getAttribute('data-state')).to.equal('empty');
    expect(near(r.width, r.height, 1), `square ${r.width}×${r.height}`).to.equal(true);
    expect(r.width, 'not the full row').to.be.lessThan(list.getBoundingClientRect().width / 2);
    expect(parseFloat(cs(q(add, '.td-media-gallery__prompt')).fontSize), 'smaller than the strip prompt').to.be.lessThan(parseFloat(cs(el).fontSize));
    expect(cs(q(add, '.td-media-gallery__icon svg')).width).to.equal(`${1.5 * ROOT_PX}px`);
    const p = q(add, '.td-media-gallery__prompt').getBoundingClientRect();
    expect(p.left >= r.left - 0.5 && p.right <= r.right + 0.5, 'prompt inside the tile').to.equal(true);
  });

  it('empty-layout="tile": the tile has the size of an image tile once the list is not empty (same track)', async () => {
    const empty = await gallery(' empty-layout="tile"');
    const filled = await gallery(' empty-layout="tile"', { n: 1 });
    const a = q(empty, '.td-media-gallery__add').getBoundingClientRect();
    const i = q(filled, '.td-media-gallery__item').getBoundingClientRect();
    expect(near(a.width, i.width, 1), `tile ${a.width} vs item ${i.width}`).to.equal(true);
    expect(q(filled, '.td-media-gallery__add').getAttribute('data-state')).to.equal('filled');
  });

  it('empty-layout="tile": the hooks override the prompt size and the icon size', async () => {
    const el = await gallery(' empty-layout="tile"', { vars: { '--td-media-gallery-empty-prompt-size': '18px', '--td-media-gallery-empty-icon-size': '2.5rem' } });
    const add = q(el, '.td-media-gallery__add');
    expect(cs(q(add, '.td-media-gallery__prompt')).fontSize).to.equal('18px');
    expect(cs(q(add, '.td-media-gallery__icon svg')).width).to.equal(`${2.5 * ROOT_PX}px`);
  });

  it('empty-layout is case-insensitive and any other value keeps the default strip', async () => {
    const up = await gallery(' empty-layout="TILE"');
    const r = q(up, '.td-media-gallery__add').getBoundingClientRect();
    expect(near(r.width, r.height, 1)).to.equal(true);
    const other = await gallery(' empty-layout="strip"');
    const o = q(other, '.td-media-gallery__add').getBoundingClientRect();
    expect(near(o.width, q(other, '.td-media-gallery__list').getBoundingClientRect().width, 1.5)).to.equal(true);
  });

  it('touch (ADR 0019): a coarse-pointer rule restores --td-touch-min on the tile (it outranks the base tile min-block-size: 0)', () => {
    const found = [];
    const walk = (rules, inCoarse) => {
      for (const r of rules) {
        if (r.selectorText !== undefined) {
          if (inCoarse && r.selectorText.includes('empty-layout') && r.style.minBlockSize.includes('--td-touch-min')) found.push(r.selectorText);
        } else if (r.cssRules) walk(r.cssRules, inCoarse || (r.conditionText || r.media?.mediaText || '').includes('coarse'));
      }
    };
    for (const sheet of document.styleSheets) { try { walk(sheet.cssRules, false); } catch { /* cross-origin */ } }
    expect(found.length, 'coarse-pointer tile rule').to.be.greaterThan(0);
  });
});
