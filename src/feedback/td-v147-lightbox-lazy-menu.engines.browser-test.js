// v0.147.0 (K3, dcms2) — td-lightbox no longer imports td-menu.js statically: the download-variants menu and "Thêm"
// import() it on first use. Trigger ARIA is set before the load; click / ArrowDown / ArrowUp open the asked-for menu once
// the module is in (same focus as TdMenu.bind); closing the lightbox while it loads opens nothing.
// This file must NOT import td-menu.js itself (the lazy load is what is under test). Chromium + Firefox + WebKit.
import { expect } from '@esm-bundle/chai';
import { sendKeys, setViewport } from '@web/test-runner-commands';
import { TdLightbox } from './td-lightbox.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const raf = () => new Promise((r) => requestAnimationFrame(r));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(cond, n = 300) {
  for (let i = 0; i < n && !cond(); i++) await raf();
  return cond();
}
const overlay = () => document.querySelector('.td-lightbox');
const $ = (sel) => overlay().querySelector(sel);
const menu = () => document.querySelector('body > .td-menu[data-state="open"]') || document.querySelector('body > .td-menu');
const menuItems = () => [...(menu()?.querySelectorAll('.td-menu__item') || [])];
const IMG = (n) => `/test/fixtures/${n}.svg`;
const two = (item) => [{ label: 'Gốc', url: `${item.src}?size=orig` }, { label: 'Nhỏ', url: `${item.src}?size=s` }];
const menuLoaded = () => performance.getEntriesByType('resource').some((e) => /\/td-menu\.js(\?|$)/.test(e.name));

async function openReady(items, opts) {
  const h = TdLightbox.open(items, opts);
  await until(() => overlay() && overlay().getAttribute('data-state') === 'open');
  await raf();
  return h;
}

afterEach(async () => {
  TdLightbox.close(); // closes an open lightbox menu too
  document.querySelectorAll('body > .td-menu').forEach((m) => m.remove());
  await setViewport({ width: 1280, height: 800 });
  await wait(30);
});

describe('v0.147.0 lightbox menus load td-menu.js lazily', () => {
  // ORDER MATTERS: the first two tests run before the module has ever been loaded in this page.
  it('importing + opening the lightbox does not load td-menu.js; trigger ARIA is already there', async () => {
    await openReady([IMG(1), IMG(2)], { downloads: two });
    expect(menuLoaded(), 'td-menu.js not fetched yet').to.equal(false);
    const dl = $('[data-action="downloads"]');
    expect(dl.hidden).to.equal(false);
    expect(dl.getAttribute('aria-haspopup')).to.equal('menu');
    expect(dl.getAttribute('aria-expanded')).to.equal('false');
    expect(dl.id, 'an id (the menu is labelled by its trigger)').to.not.equal('');
    const more = $('[data-action="more"]');
    expect(more.getAttribute('aria-haspopup')).to.equal('menu');
    expect(more.getAttribute('aria-expanded')).to.equal('false');
  });

  it('closing the lightbox while the module loads opens no menu (and a reopen does not inherit the request)', async () => {
    await openReady([IMG(1), IMG(2)], { downloads: two });
    $('[data-action="downloads"]').click();
    TdLightbox.close(); // before the import() can have resolved
    await openReady([IMG(3), IMG(4)], { downloads: two }); // a new viewer, same visible trigger: the old request must not open on it
    await until(() => menuLoaded());
    for (let i = 0; i < 10; i++) await raf();
    await wait(50);
    expect(menuLoaded(), 'the import was started').to.equal(true);
    expect(document.querySelector('body > .td-menu'), 'no menu').to.equal(null);
  });

  it('≥ 2 download variants: a click opens the menu with the items, focus on the first', async () => {
    await openReady([IMG(1), IMG(2)], { downloads: two });
    const dl = $('[data-action="downloads"]');
    dl.click();
    expect(await until(() => menuItems().length === 2), 'menu with 2 items').to.equal(true);
    expect(menuItems().map((n) => n.textContent.trim())).to.deep.equal(['Gốc', 'Nhỏ']);
    expect(menuItems().every((n) => n.localName === 'a' && n.hasAttribute('download'))).to.equal(true);
    expect(dl.getAttribute('aria-expanded')).to.equal('true');
    expect(menu().getAttribute('aria-labelledby')).to.equal(dl.id);
    expect(document.activeElement === menuItems()[0], 'first item focused').to.equal(true);
    dl.click(); // bound for real now: toggles synchronously
    expect(document.querySelector('body > .td-menu'), 'closed by the second click').to.equal(null);
    expect(dl.getAttribute('aria-expanded')).to.equal('false');
  });

  it('keyboard: ArrowUp opens with focus on the last item, Escape returns focus to the trigger', async () => {
    await openReady([IMG(1), IMG(2)], { downloads: two });
    const dl = $('[data-action="downloads"]');
    dl.focus();
    await sendKeys({ press: 'ArrowUp' });
    expect(await until(() => menuItems().length === 2), 'open').to.equal(true);
    expect(document.activeElement === menuItems()[1], 'last item focused').to.equal(true);
    expect($('.td-lightbox__counter').textContent, 'no slide change').to.equal('1 / 2');
    await sendKeys({ press: 'Escape' });
    expect(await until(() => !document.querySelector('body > .td-menu')), 'closed').to.equal(true);
    expect(TdLightbox.isOpen).to.equal(true);
    expect(document.activeElement === dl, 'focus back on the trigger').to.equal(true);
  });

  it('"Thêm" overflow menu still opens (< 480 px, Enter)', async () => {
    await setViewport({ width: 360, height: 780 });
    await openReady([IMG(1), IMG(2)], {
      toolbar: [{ id: 'share', label: 'Chia sẻ', icon: 'link', onClick: () => {} }],
    });
    const more = $('[data-action="more"]');
    expect(more.hidden, '"Thêm" has items').to.equal(false);
    more.focus();
    await sendKeys({ press: 'Enter' });
    expect(await until(() => menuItems().length > 0), 'menu open').to.equal(true);
    expect(menuItems().map((n) => n.textContent.trim())).to.include('Chia sẻ');
    expect(more.getAttribute('aria-expanded')).to.equal('true');
    expect(menu().contains(document.activeElement), 'focus in the menu').to.equal(true);
  });
});
