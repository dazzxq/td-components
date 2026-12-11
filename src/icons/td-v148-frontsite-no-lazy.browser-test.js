// v0.148.0 (ADR 0054) — the frontsite no-lazy net: the 9 frontsite entries, used the way a frontsite uses them, draw
// only icons their own uses modules install → the lazy registry is NEVER requested (a forgotten icon-uses.json entry
// would show here as a lazy load). No facade, no barrel on this page. Run on src and on dist (TD_DIST=1).
import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';
import { TdLightbox } from '../feedback/td-lightbox.js';
import { TdMenu } from '../feedback/td-menu.js';
import { TdModal } from '../feedback/td-modal.js';
import { TdToast } from '../feedback/td-toast.js';
import '../form/td-dropdown.js';
import '../form/td-input-field.js';
import '../form/td-toggle.js';
import '../form/td-button.js';
import '../form/td-checkbox.js';
import { _iconLazyState } from './icon-runtime.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
const settle = async () => { await raf(); await raf(); await new Promise((r) => setTimeout(r, 30)); };
const noLazy = () => expect(_iconLazyState().requested, 'lazy registry requested').to.deep.equal([]);
const root = document.createElement('div');
document.body.append(root);

describe('v0.148.0 frontsite entries never load the full registry', () => {
  afterEach(async () => { TdMenu.close(); TdLightbox.close(); root.innerHTML = ''; await settle(); noLazy(); });

  it('form controls: button, checkbox, toggle, input-field (password), dropdown (open)', async () => {
    root.innerHTML = '<td-button label="Lưu" variant="primary"></td-button>'
      + '<td-checkbox label="Đồng ý" checked></td-checkbox>'
      + '<td-toggle label="Bật" checked></td-toggle>'
      + '<td-input-field label="Mật khẩu" type="password" name="p" value="x"></td-input-field>'
      + '<td-dropdown label="Chọn" name="d"></td-dropdown>';
    const dd = root.querySelector('td-dropdown');
    dd.options = [{ value: '1', label: 'Một' }, { value: '2', label: 'Hai' }];
    dd.value = '1';
    await settle();
    expect(root.querySelector('td-checkbox svg[data-icon="check"]')?.childElementCount).to.be.greaterThan(0);
    root.querySelector('td-input-field [data-td-action], td-input-field button')?.click();
    dd.querySelector('button, [role="combobox"]')?.click();
    await settle();
    for (const svg of document.querySelectorAll('svg.td-icon[data-icon]')) expect(svg.childElementCount, svg.getAttribute('data-icon')).to.be.greaterThan(0);
  });

  it('modal (success / confirm), toast, menu', async () => {
    TdModal.success({ title: 'Xong', message: 'Đã lưu' });
    TdToast.show('Đã lưu', 'success');
    await settle();
    const b = document.createElement('button');
    root.append(b);
    TdMenu.open(b, [{ label: 'Một', checked: true }, { label: 'Hai' }]);
    await settle();
    for (const svg of document.querySelectorAll('svg.td-icon[data-icon]')) expect(svg.childElementCount, svg.getAttribute('data-icon')).to.be.greaterThan(0);
    document.querySelectorAll('.td-modal, .td-toast, td-modal').forEach((n) => n.remove());
  });

  it('lightbox: two images, downloads, narrow viewport (overflow "Thêm")', async () => {
    await setViewport({ width: 400, height: 800 });
    TdLightbox.open([{ src: '/test/fixtures/1.svg' }, { src: '/test/fixtures/2.svg' }], {
      downloads: (item) => [{ label: 'Gốc', url: item.src }, { label: 'Nhỏ', url: item.src }],
    });
    await settle();
    document.querySelector('.td-lightbox [data-action="more"]')?.click();
    await settle();
    for (const svg of document.querySelectorAll('svg.td-icon[data-icon]')) expect(svg.childElementCount, svg.getAttribute('data-icon')).to.be.greaterThan(0);
    await setViewport({ width: 1280, height: 800 });
  });
});
