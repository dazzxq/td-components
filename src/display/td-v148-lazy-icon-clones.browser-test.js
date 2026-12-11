// v0.148.0 (ADR 0054) risk "clone of a pending SVG": a host passes a core icon name its component does not draw itself
// (no facade on this page) → the SVG is pending until the lazy registry lands. The td-page-actions mirror (rebuilt from
// the SVG child, allowlist clone) and the lightbox "Thêm" overflow menu (TdMenu redraws by name) end with full icons.
import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';
import './td-page-actions.js';
import '../form/td-button.js';
import { TdLightbox } from '../feedback/td-lightbox.js';
import { TdMenu } from '../feedback/td-menu.js';
import { _iconLazyState } from '../icons/icon-runtime.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
async function until(cond, ms = 5000) {
  const end = performance.now() + ms;
  while (performance.now() < end) { if (cond()) return true; await raf(); }
  return cond();
}
const full = (svg) => !!svg && svg.childElementCount > 0;

describe('v0.148.0 pending icons in clones', () => {
  it('td-page-actions mirror: the proxy icon ends complete after the lazy load', async () => {
    const root = document.createElement('div');
    root.innerHTML = '<td-page-actions mirror="v148-m"><td-button label="Lịch" icon="calendar" data-pa="cal"></td-button></td-page-actions><div id="v148-m"></div>';
    document.body.append(root);
    await customElements.whenDefined('td-button');
    const m = root.querySelector('#v148-m');
    expect(await until(() => m.children.length === 1), 'mirror filled').to.equal(true);
    expect(m.querySelector('svg.td-icon'), 'mirror icon (allowlist clone keeps no data-icon)').to.not.equal(null);
    expect(await until(() => full(m.querySelector('svg.td-icon'))), 'mirror icon complete').to.equal(true);
    expect(full(root.querySelector('td-button svg[data-icon="calendar"]'))).to.equal(true);
    expect(_iconLazyState().pending).to.equal(0);
    root.remove();
  });

  it('lightbox overflow menu: a toolbar extra with a host core icon is drawn complete in "Thêm"', async () => {
    await setViewport({ width: 400, height: 800 });
    TdLightbox.open([{ src: '/test/fixtures/1.svg' }, { src: '/test/fixtures/2.svg' }], {
      toolbar: [{ id: 'share', label: 'Chia sẻ', icon: 'link', onClick: () => {} }],
    });
    const more = () => document.querySelector('.td-lightbox [data-action="more"]');
    expect(await until(() => more() && !more().hidden), '"Thêm" shown').to.equal(true);
    expect(await until(() => _iconLazyState().status === 'loaded')).to.equal(true);
    more().click();
    expect(await until(() => document.querySelector('.td-menu[data-state="open"]'))).to.be.ok;
    const icon = () => document.querySelector('.td-menu svg[data-icon="link"]');
    expect(await until(() => full(icon())), 'menu item icon complete').to.equal(true);
    TdMenu.close();
    TdLightbox.close();
    await setViewport({ width: 1280, height: 800 });
  });
});
