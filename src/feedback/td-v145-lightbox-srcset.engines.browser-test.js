// K5 (dcms2) — td-lightbox items take `srcset` / `sizes`: on the displayed <img>, on the main-load and preload Image
// (set BEFORE src), removed again when the slide has none, cancelled preloads drop the srcset, bind() reads
// data-td-lightbox-srcset / -sizes. A fake Image records what was set when src was assigned. Chromium + Firefox + WebKit.
import { expect } from '@esm-bundle/chai';
import { TdLightbox } from './td-lightbox.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const U = (i) => `/test/fixtures/${(i % 4) + 1}.svg?v145=${i}`;
const SS = (i) => `/test/fixtures/1.svg?v145=${i} 480w, /test/fixtures/2.svg?v145=${i} 1200w`;
const A = (u) => new URL(u, document.baseURI).href;
/** the canonical form of SS(i) (the kit canonicalises every candidate URL) */
const CSS = (i) => `${A(`/test/fixtures/1.svg?v145=${i}`)} 480w, ${A(`/test/fixtures/2.svg?v145=${i}`)} 1200w`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const overlay = () => document.querySelector('.td-lightbox');
const stageImg = () => overlay().querySelector('img');

async function openReady(items, opts) {
  const lb = TdLightbox.open(items, opts);
  for (let i = 0; i < 100 && getComputedStyle(overlay()).visibility !== 'visible'; i++) await wait(10);
  await wait(120);
  return lb;
}

const OrigImage = window.Image;
function fakeImages({ manual = false } = {}) {
  const made = [];
  window.Image = class {
    constructor() {
      made.push(this); this._src = ''; this.requested = ''; this.onload = null; this.onerror = null;
      this.referrerPolicy = ''; this.srcset = ''; this.sizes = '';
    }
    set src(v) {
      this._src = v;
      if (v) { this.requested = v; this.srcsetAtSrc = this.srcset; this.sizesAtSrc = this.sizes; }
      if (!v || manual) return;
      setTimeout(() => { if (this.onload) this.onload(); }, 0);
    }
    get src() { return this._src; }
  };
  return made;
}
const abs = A;

afterEach(async () => {
  window.Image = OrigImage;
  TdLightbox.close();
  await wait(30);
});

describe('K5 lightbox item srcset / sizes', () => {
  it('displayed <img> carries srcset + sizes; src stays the fallback', async () => {
    await openReady([{ src: U(0), srcset: SS(0), sizes: ' 100vw ' }, U(1)], { index: 0 });
    const img = stageImg();
    expect(img.getAttribute('srcset')).to.equal(CSS(0));
    expect(img.getAttribute('sizes')).to.equal('100vw');
    expect(img.getAttribute('src')).to.equal(abs(U(0)));
  });

  it('no field → no srcset / sizes attribute at all; non-string / blank values are ignored', async () => {
    const lb = await openReady([U(0), { src: U(1), srcset: 42, sizes: {} }, { src: U(2), srcset: '  ', sizes: '100vw' }], { index: 0 });
    for (const i of [0, 1, 2]) {
      if (i) { lb.goTo(i); await wait(150); }
      expect(stageImg().hasAttribute('srcset'), 'srcset ' + i).to.equal(false);
      expect(stageImg().hasAttribute('sizes'), 'sizes ' + i).to.equal(false);
    }
  });

  it('sizes without srcset is not applied', async () => {
    await openReady([{ src: U(0), sizes: '100vw' }, U(1)], { index: 0 });
    expect(stageImg().hasAttribute('sizes')).to.equal(false);
  });

  it('moving to an item without srcset removes the attributes; back again restores them', async () => {
    const lb = await openReady([{ src: U(0), srcset: SS(0), sizes: '100vw' }, U(1)], { index: 0 });
    expect(stageImg().hasAttribute('srcset')).to.equal(true);
    lb.next(); await wait(150);
    expect(stageImg().hasAttribute('srcset')).to.equal(false);
    expect(stageImg().hasAttribute('sizes')).to.equal(false);
    lb.prev(); await wait(150);
    expect(stageImg().getAttribute('srcset')).to.equal(CSS(0));
  });

  it('the main-load Image and the preload Image get srcset / sizes before src; a plain neighbour gets none', async () => {
    const made = fakeImages();
    await openReady([{ src: U(0), srcset: SS(0), sizes: '100vw' }, { src: U(1), srcset: SS(1), sizes: '50vw' }, U(2)], { index: 0 });
    const main = made.find((i) => i.requested === abs(U(0)) || i.requested === U(0));
    expect(main, 'main Image').to.exist;
    expect(main.srcsetAtSrc).to.equal(CSS(0));
    expect(main.sizesAtSrc).to.equal('100vw');
    expect(main.referrerPolicy).to.equal('');
    const pre = made.find((i) => i.referrerPolicy === 'no-referrer' && i.requested.includes('v145=1'));
    expect(pre, 'preload Image').to.exist;
    expect(pre.srcsetAtSrc).to.equal(CSS(1));
    expect(pre.sizesAtSrc).to.equal('50vw');
    const plain = made.find((i) => i.referrerPolicy === 'no-referrer' && i.requested.includes('v145=2'));
    expect(plain, 'plain preload').to.exist;
    expect(plain.srcsetAtSrc).to.equal('');
    expect(plain.sizesAtSrc).to.equal('');
  });

  it('a cancelled preload drops its srcset', async () => {
    const made = fakeImages({ manual: true });
    const items = Array.from({ length: 6 }, (_, i) => ({ src: U(i), srcset: SS(i), sizes: '100vw' }));
    const lb = TdLightbox.open(items, { index: 0 });
    await wait(150);
    made[0].onload && made[0].onload();
    await wait(50);
    const pre = made.find((i) => i.referrerPolicy === 'no-referrer');
    expect(pre, 'a preload was issued').to.exist;
    expect(pre.srcset).to.equal(CSS(1));
    lb.goTo(4); await wait(100);
    expect(pre.src).to.equal('');
    expect(pre.srcset).to.equal('');
  });

  it('bind(): data-td-lightbox-srcset / -sizes feed the item', async () => {
    const host = document.createElement('div');
    host.innerHTML = `<div data-td-lightbox-group>
      <a href="${U(0)}" data-td-lightbox-item data-td-lightbox-srcset="${SS(0)}" data-td-lightbox-sizes="100vw"><img src="${U(0)}" alt="a"></a>
      <a href="${U(1)}" data-td-lightbox-item><img src="${U(1)}" alt="b"></a></div>`;
    document.body.appendChild(host);
    const un = TdLightbox.bind(host);
    host.querySelector('a').click();
    await wait(300);
    expect(stageImg().getAttribute('srcset')).to.equal(CSS(0));
    expect(stageImg().getAttribute('sizes')).to.equal('100vw');
    TdLightbox.close(); await wait(50);
    host.querySelectorAll('a')[1].click();
    await wait(300);
    expect(stageImg().hasAttribute('srcset')).to.equal(false);
    un(); host.remove();
  });

  it('same src, different srcset → each item gets its own preload; a cross-origin srcset candidate needs the preload gate', async () => {
    let made = fakeImages();
    const same = [{ src: U(0) }, { src: U(1), srcset: SS(1), sizes: '100vw' }, { src: U(1), srcset: SS(9), sizes: '100vw' }];
    await openReady(same, { index: 0, preload: { ahead: 2, behind: 0 } });
    const specs = made.filter((i) => i.referrerPolicy === 'no-referrer');
    expect(specs.map((i) => i.srcsetAtSrc)).to.deep.equal([CSS(1), CSS(9)]);
    TdLightbox.close(); await wait(30);
    made = fakeImages();
    const cross = [{ src: U(0) }, { src: U(1), srcset: `${U(1)} 1x, http://cdn-x.example/b.svg 2x` }];
    await openReady(cross, { index: 0, isAllowedUrl: () => true });
    expect(made.filter((i) => i.referrerPolicy === 'no-referrer')).to.have.length(0);
    TdLightbox.close(); await wait(30);
    made = fakeImages();
    await openReady(cross, { index: 0, isAllowedUrl: () => true, preload: { allowCrossOrigin: true } });
    expect(made.filter((i) => i.referrerPolicy === 'no-referrer')).to.have.length(1);
  });
});
