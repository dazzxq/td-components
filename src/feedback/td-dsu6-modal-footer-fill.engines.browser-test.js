// K-DSU-6 — TdModal show({ footerLayout: 'fill', class, dialogClass, titleClass, bodyClass }). Opt-in: without them the
// dialog is exactly as before (no extra classes, footer buttons keep their intrinsic width).
import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';
import { TdModal } from './td-modal.js';
import { TdModalStackManager } from './td-modal-stack.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const frame = () => new Promise((r) => requestAnimationFrame(r));
async function until(fn, ms = 3000, what = 'condition') {
  const end = performance.now() + ms;
  while (!fn()) {
    if (performance.now() > end) throw new Error(`timeout waiting for ${what}`);
    await frame();
  }
}
const rootOf = (id) => document.getElementById(id);
const btns = (id) => [...rootOf(id).querySelectorAll('.td-modal__footer > .td-btn')];
const open = async (opts = {}) => {
  const id = TdModal.show({ title: 'Chọn', body: '<p>Nội dung</p>', actions: [{ label: 'Hủy' }, { label: 'Lưu thay đổi', variant: 'primary' }], ...opts });
  await until(() => rootOf(id) && rootOf(id).querySelector('.td-modal__dialog'), 3000, 'modal');
  return id;
};
const cs = (el, p) => getComputedStyle(el)[p];

afterEach(async () => {
  TdModal.closeAll();
  await until(() => TdModalStackManager.stack.length === 0, 3000, 'stack empty');
  await setViewport({ width: 1000, height: 700 });
  document.querySelectorAll('.td-modal').forEach((n) => n.remove());
});

describe('K-DSU-6 defaults unchanged', () => {
  for (const w of [1000, 400]) {
    it(`no options: no extra class, footer buttons do not grow, text may wrap (${w}px)`, async () => {
      await setViewport({ width: w, height: 700 });
      const id = await open();
      const root = rootOf(id);
      expect(root.className).to.equal('td-modal td-modal--md');
      expect(root.querySelector('.td-modal__dialog').className)
        .to.equal('td-modal__dialog td-glass-surface td-glass-surface--strong td-glass-surface--lg');
      expect(root.querySelector('.td-modal__title').className).to.equal('td-modal__title');
      expect(root.querySelector('.td-modal__body').className).to.equal('td-modal__body');
      for (const b of btns(id)) expect(cs(b, 'flexGrow')).to.equal('0');
    });
  }

  it('an unknown footerLayout value changes nothing', async () => {
    const id = await open({ footerLayout: 'stretch' });
    expect(rootOf(id).classList.contains('td-modal--footer-fill')).to.equal(false);
    for (const b of btns(id)) expect(cs(b, 'flexGrow')).to.equal('0');
  });
});

describe("K-DSU-6 footerLayout: 'fill'", () => {
  for (const w of [1000, 400]) {
    it(`actions flex 1 1 auto + nowrap at ${w}px and fill the row`, async () => {
      await setViewport({ width: w, height: 700 });
      const id = await open({ footerLayout: 'fill' });
      expect(rootOf(id).classList.contains('td-modal--footer-fill')).to.equal(true);
      const bs = btns(id);
      for (const b of bs) {
        expect(cs(b, 'flexGrow')).to.equal('1');
        expect(cs(b, 'flexShrink')).to.equal('1');
        expect(cs(b, 'whiteSpace')).to.equal('nowrap');
      }
      const footer = rootOf(id).querySelector('.td-modal__footer');
      // layout widths (the dialog may still be scaling in, which skews getBoundingClientRect)
      const pad = parseFloat(cs(footer, 'paddingLeft')) + parseFloat(cs(footer, 'paddingRight'));
      const used = bs.reduce((s, b) => s + b.offsetWidth, 0) + parseFloat(cs(footer, 'columnGap')) * (bs.length - 1);
      expect(Math.abs(used - (footer.clientWidth - pad))).to.be.below(2);
    });
  }

  it('coexists with grow + shortLabel (short text under 720px, still one line)', async () => {
    await setViewport({ width: 400, height: 700 });
    const id = await open({
      footerLayout: 'fill',
      actions: [{ label: 'Hủy' }, { label: 'Lưu thay đổi', shortLabel: 'Lưu', grow: true, variant: 'primary' }],
    });
    const b = btns(id)[1];
    expect(b.querySelector('.td-btn__label').textContent).to.equal('Lưu');
    expect(cs(b, 'flexGrow')).to.equal('1');
    expect(cs(b.querySelector('.td-btn__label'), 'whiteSpace')).to.equal('nowrap');
  });

  it('a hand-built footer is filled too; Promise dialogs ignore the option', async () => {
    const a = document.createElement('button');
    a.className = 'td-btn td-btn--secondary';
    a.textContent = 'A';
    const id = TdModal.show({ title: 'x', body: 'y', footer: [a], footerLayout: 'fill' });
    await until(() => rootOf(id), 3000, 'modal');
    expect(cs(a, 'flexGrow')).to.equal('1');
    TdModal.closeAll();
    await until(() => TdModalStackManager.stack.length === 0, 3000, 'stack empty');
    document.querySelectorAll('.td-modal').forEach((n) => n.remove());
    TdModal.confirm({ title: 'c', message: 'm', footerLayout: 'fill', class: 'x' });
    await until(() => document.querySelector('.td-modal'), 3000, 'confirm');
    const root = document.querySelector('.td-modal');
    expect(root.classList.contains('td-modal--footer-fill')).to.equal(false);
    expect(root.classList.contains('x')).to.equal(false);
  });
});

describe('K-DSU-6 part classes', () => {
  it('class / dialogClass / titleClass / bodyClass land on the right parts and keep the kit classes', async () => {
    const id = await open({ class: 'shop a-b', dialogClass: 'shop__dialog', titleClass: 'shop__title', bodyClass: 'shop__body _x1' });
    const root = rootOf(id);
    expect(root.classList.contains('shop') && root.classList.contains('a-b')).to.equal(true);
    expect(root.classList.contains('td-modal') && root.classList.contains('td-modal--md')).to.equal(true);
    expect(root.querySelector('.td-modal__dialog').classList.contains('shop__dialog')).to.equal(true);
    expect(root.querySelector('.td-modal__title').classList.contains('shop__title')).to.equal(true);
    const body = root.querySelector('.td-modal__body');
    expect(body.classList.contains('shop__body') && body.classList.contains('_x1')).to.equal(true);
    expect(root.querySelector('.td-modal__dialog').hasAttribute('style') && /--td-modal-/.test(root.querySelector('.td-modal__dialog').getAttribute('style') || '')).to.equal(false);
  });

  it('invalid tokens (td- prefix, injection, digits first) are skipped with a warning; valid ones still apply', async () => {
    const warns = [];
    const orig = console.warn;
    console.warn = (...a) => warns.push(a.join(' '));
    try {
      const id = await open({ class: 'ok td-modal--viewport 9bad a"onclick=1 x<y -lead', dialogClass: 42, titleClass: '', bodyClass: 'fine' });
      const root = rootOf(id);
      expect(root.className).to.equal('td-modal td-modal--md ok');
      expect(root.querySelector('.td-modal__dialog').className).to.not.include('42');
      expect(root.querySelector('.td-modal__body').classList.contains('fine')).to.equal(true);
      expect(root.hasAttribute('onclick')).to.equal(false);
      expect(warns.filter((w) => w.includes('invalid class')).length).to.equal(5);
      expect(warns.some((w) => w.includes('dialogClass'))).to.equal(true);
    } finally {
      console.warn = orig;
    }
  });
});
