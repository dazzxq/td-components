import { expect } from '@esm-bundle/chai';
import './td-media-gallery.js';

// v0.130.2 (plan docs/internal/plans/v0.130.2-media-gallery-add-tile.md, aetv-garagesale): the filled Add tile has the
// image tile's exact size (it was 2 × --td-space-2xs shorter: its inline padding shrank the sizer), and one token
// --td-media-gallery-radius rounds (default --td-radius-md) or squares (0) every tile and the Add tile.
// Chromium, Firefox AND WebKit.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const extra = [];
afterEach(() => { extra.splice(0).forEach((f) => f()); });

async function mount(width, { attrs = '', n = 2, radius } = {}) {
  const wrap = document.createElement('div');
  wrap.style.setProperty('width', `${width}px`);
  wrap.innerHTML = `<td-media-gallery name="g" label="G"${attrs}></td-media-gallery>`;
  const el = wrap.querySelector('td-media-gallery');
  if (radius != null) el.style.setProperty('--td-media-gallery-radius', radius);
  el.setAttribute('items', JSON.stringify(Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, src: `/test/fixtures/${(i % 4) + 1}.svg`, name: 'a' }))));
  document.body.appendChild(wrap);
  extra.push(() => wrap.remove());
  await frame();
  return {
    el,
    item: el.querySelector('.td-media-gallery__item'),
    media: el.querySelector('.td-media-gallery__media'),
    add: el.querySelector('.td-media-gallery__add'),
    prompt: el.querySelector('.td-media-gallery__add .td-media-gallery__prompt'),
  };
}
const rect = (n) => n.getBoundingClientRect();
const radii = (n) => { const cs = getComputedStyle(n); return [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius]; };

describe('td-media-gallery v0.130.2 — the Add tile has the image tile size', () => {
  for (const width of [600, 470, 333]) {
    for (const attrs of ['', ' aspect-ratio="4/3"', ' aspect-ratio="16/9"', ' aspect-ratio="2/1"']) {
      it(`width ${width}${attrs || ' (1:1)'}`, async () => {
        const { item, add, prompt } = await mount(width, { attrs });
        expect(add.getAttribute('data-state')).to.equal('filled');
        const a = rect(add);
        const i = rect(item);
        expect(Math.abs(a.height - i.height), `height add ${a.height} item ${i.height}`).to.be.at.most(0.5);
        expect(Math.abs(a.width - i.width), `width add ${a.width} item ${i.width}`).to.be.at.most(0.5);
        const p = rect(prompt);
        expect(p.left >= a.left && p.right <= a.right, 'the prompt stays inside the tile').to.equal(true);
      });
    }
  }
});

describe('td-media-gallery v0.130.2 — --td-media-gallery-radius', () => {
  it('default: tiles and Add keep the md radius (8px; media 7px)', async () => {
    const { item, media, add } = await mount(600);
    expect(radii(item)).to.deep.equal(['8px', '8px', '8px', '8px']);
    expect(radii(media)).to.deep.equal(['7px', '7px', '7px', '7px']);
    expect(radii(add)).to.deep.equal(['8px', '8px', '8px', '8px']);
  });
  it('0 squares every tile, its media and the Add tile', async () => {
    const { item, media, add } = await mount(600, { radius: '0' });
    for (const n of [item, media, add]) expect(radii(n)).to.deep.equal(['0px', '0px', '0px', '0px']);
  });
  it('the empty-state Add follows the token too', async () => {
    const { add } = await mount(600, { n: 0, radius: '0' });
    expect(add.getAttribute('data-state')).to.equal('empty');
    expect(radii(add)).to.deep.equal(['0px', '0px', '0px', '0px']);
  });
});
