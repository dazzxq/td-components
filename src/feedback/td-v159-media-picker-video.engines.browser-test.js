import { expect } from '@esm-bundle/chai';

// v0.159.0 — td-media-picker detail: a video asset with `urls.video` renders a <video controls> (CSP-safe: attributes only,
// no style), Copy link copies the video FILE (not the poster), the media is released on item change / close; without
// `urls.video` and for images nothing changes. No network: the video URL is a missing same-origin path.
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const { TdMediaPicker } = await import('./td-media-picker.js');
const { TdModal } = await import('./td-modal.js');
const { createMockAdapter } = await import('../../test/fixtures/media-adapter.js');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 4000, what = 'condition') {
  const t0 = performance.now();
  for (;;) {
    let v;
    try { v = fn(); } catch { v = false; }
    if (v) return v;
    if (performance.now() - t0 > ms) throw new Error(`timeout: ${what}`);
    await wait(10);
  }
}
const root = () => [...document.body.querySelectorAll(':scope > .td-media-picker')].find((r) => r.getAttribute('data-state') !== 'closing') || null;
const q = (sel) => root()?.querySelector(sel) || null;
const VIDEO = '/test/fixtures/no-such-clip.mp4';

async function openReady(ad) {
  TdMediaPicker.open({ autoSelectFirst: false, adapter: ad, capabilities: { copyLink: true }, selection: { mode: 'single' } });
  await until(() => root()?.getAttribute('data-state') === 'open', 4000, 'open');
  await until(() => root().querySelectorAll('[data-td-media-item]').length > 0, 4000, 'first page');
}
async function view(id) {
  root().querySelector(`[data-td-media-item][data-id="${id}"] [data-td-media-open]`).click();
  await until(() => q('.td-media-picker__detail-name') && !q('.td-media-picker__detail').hasAttribute('data-loading')
    && q('.td-media-picker__detail')?.querySelector('.td-media-picker__preview'), 4000, `detail ${id}`);
  await wait(30);
}
async function closeAll() {
  for (const h of document.querySelectorAll('td-media-picker')) if (h.isOpen) h.close('programmatic');
  TdModal.closeAll();
  await until(() => !document.body.querySelector(':scope > .td-media-picker, :scope > .td-modal'), 4000, 'closed').catch(() => {});
  document.querySelectorAll('td-media-picker').forEach((h) => h.remove());
}
afterEach(closeAll);

describe('v0.159 td-media-picker detail video', () => {
  it('video with urls.video → <video controls preload=metadata playsinline poster src>, no inline style, no poster <img>', async () => {
    const ad = createMockAdapter({ count: 12 });
    ad.db.get('m4').urls = { thumbnail: '/test/fixtures/1.svg', preview: '/test/fixtures/2.svg', video: VIDEO };
    await openReady(ad);
    await view('m4');
    const fig = q('.td-media-picker__preview');
    expect(fig.getAttribute('data-kind')).to.equal('video');
    const v = fig.querySelector('video');
    expect(v).to.not.equal(null);
    expect(v.controls).to.equal(true);
    expect(v.getAttribute('preload')).to.equal('metadata');
    expect(v.hasAttribute('playsinline')).to.equal(true);
    expect(v.getAttribute('poster')).to.equal(new URL('/test/fixtures/2.svg', location.href).href);
    expect(v.getAttribute('src')).to.equal(new URL(VIDEO, location.href).href);
    expect(v.hasAttribute('style')).to.equal(false);
    expect(fig.querySelector('img')).to.equal(null);
    const box = v.getBoundingClientRect();
    const fb = fig.getBoundingClientRect();
    expect(box.width).to.be.closeTo(fb.width, 1);
    expect(box.height).to.be.at.most(fb.height + 1);
  });

  it('Copy link copies the video FILE url (not the poster)', async () => {
    const ad = createMockAdapter({ count: 12 });
    ad.db.get('m4').urls = { thumbnail: '/test/fixtures/1.svg', preview: '/test/fixtures/2.svg', video: VIDEO };
    await openReady(ad);
    await view('m4');
    expect(q('.td-media-picker__copy').getAttribute('value')).to.equal(new URL(VIDEO, location.href).href);
  });

  it('src is released on item change and on close', async () => {
    const ad = createMockAdapter({ count: 12 });
    ad.db.get('m4').urls = { thumbnail: '/test/fixtures/1.svg', preview: '/test/fixtures/2.svg', video: VIDEO };
    await openReady(ad);
    await view('m4');
    const v = q('.td-media-picker__preview video');
    expect(v.hasAttribute('src')).to.equal(true);
    await view('m1'); // an image
    expect(v.hasAttribute('src')).to.equal(false);
    expect(v.paused).to.equal(true);
    expect(q('.td-media-picker__preview video')).to.equal(null);
    await view('m4');
    const v2 = q('.td-media-picker__preview video');
    expect(v2 && v2.hasAttribute('src')).to.equal(true);
    for (const h of document.querySelectorAll('td-media-picker')) if (h.isOpen) h.close('programmatic');
    await until(() => !v2.hasAttribute('src'), 4000, 'released on close');
    expect(v2.paused).to.equal(true);
  });

  it('video WITHOUT urls.video keeps the poster <img> + kind badge, copy = urls.preview (default unchanged)', async () => {
    const ad = createMockAdapter({ count: 12 });
    await openReady(ad);
    await view('m4');
    const fig = q('.td-media-picker__preview');
    expect(fig.querySelector('video')).to.equal(null);
    expect(fig.querySelector('img')).to.not.equal(null);
    expect(fig.querySelector('.td-media-picker__kind')).to.not.equal(null);
    expect(q('.td-media-picker__copy').getAttribute('value')).to.equal(new URL(ad.db.get('m4').urls.preview, location.href).href);
  });

  it('an unsafe urls.video (javascript:) is dropped → poster <img>, copy = preview', async () => {
    const ad = createMockAdapter({ count: 12 });
    ad.db.get('m4').urls = { thumbnail: '/test/fixtures/1.svg', preview: '/test/fixtures/2.svg', video: 'javascript:alert(1)' };
    await openReady(ad);
    await view('m4');
    expect(q('.td-media-picker__preview video')).to.equal(null);
    expect(q('.td-media-picker__preview img')).to.not.equal(null);
    expect(q('.td-media-picker__copy').getAttribute('value')).to.equal(new URL('/test/fixtures/2.svg', location.href).href);
  });

  it('image item: img preview + copy preview, untouched even when urls.video is set', async () => {
    const ad = createMockAdapter({ count: 12 });
    ad.db.get('m1').urls = { thumbnail: '/test/fixtures/1.svg', preview: '/test/fixtures/3.svg', video: VIDEO };
    await openReady(ad);
    await view('m1');
    expect(q('.td-media-picker__preview video')).to.equal(null);
    expect(q('.td-media-picker__preview img')).to.not.equal(null);
    expect(q('.td-media-picker__copy').getAttribute('value')).to.equal(new URL('/test/fixtures/3.svg', location.href).href);
  });
});
