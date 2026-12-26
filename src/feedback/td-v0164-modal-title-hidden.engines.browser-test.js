// v0.164.0 (garagesale) — TdModal.setActionState(id, ref, { hidden }) and TdModal.setTitle(id, text, { pending }) on an open
// dialog. Chromium + Firefox + WebKit. Focus (a focused action that gets hidden → the dialog), the accessible name of a
// pending title ("Đang tải") replaced by the next setTitle, aria-label sync with showHeader:false.
import { expect } from '@esm-bundle/chai';
import { TdModal } from './td-modal.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = '/td.css';
document.head.appendChild(link);
await new Promise((r) => { link.onload = r; link.onerror = r; });

const raf = () => new Promise((r) => requestAnimationFrame(r));
async function until(cond, n = 180) {
  for (let i = 0; i < n && !cond(); i++) await raf();
  return cond();
}
const btns = (id) => [...document.getElementById(id).querySelectorAll('.td-modal__footer .td-btn')];
const dialogOf = (id) => document.getElementById(id).querySelector('.td-modal__dialog');
/** the name a screen reader computes for the dialog: aria-labelledby text, else aria-label (skeleton is aria-hidden) */
function nameOf(dlg) {
  const by = dlg.getAttribute('aria-labelledby');
  if (by) {
    const el = document.getElementById(by);
    return [...el.childNodes].filter((n) => n.nodeType === 3 || n.getAttribute('aria-hidden') !== 'true').map((n) => n.textContent).join('').trim();
  }
  return dlg.getAttribute('aria-label');
}
async function open(opts = {}) {
  let shown = false;
  const id = TdModal.show({ title: 'Chi tiết', body: '<p>Nội dung</p>', onShow: () => { shown = true; }, ...opts });
  await until(() => shown);
  await raf();
  return id;
}

afterEach(async () => {
  const roots = [...document.querySelectorAll('body > .td-modal')];
  TdModal.closeAll();
  await until(() => roots.every((r) => !r.isConnected));
});

describe('v0.164.0 TdModal.setActionState hidden', () => {
  it('hides and shows the button (not rendered while hidden); returns true', async () => {
    const id = await open({ actions: [{ label: 'Hủy' }, { label: 'Lưu', id: 'save', onClick: () => {} }] });
    const save = btns(id)[1];
    expect(TdModal.setActionState(id, 'save', { hidden: true })).to.equal(true);
    expect(save.hidden).to.equal(true);
    expect(getComputedStyle(save).display).to.equal('none');
    expect(TdModal.setActionState(id, 'save', { hidden: false })).to.equal(true);
    expect(getComputedStyle(save).display).to.not.equal('none');
  });

  it('a focused action that becomes hidden hands focus to the dialog (never <body>)', async () => {
    const id = await open({ actions: [{ label: 'Hủy' }, { label: 'Lưu', id: 'save', onClick: () => {} }] });
    const save = btns(id)[1];
    save.focus();
    expect(document.activeElement).to.equal(save);
    TdModal.setActionState(id, 'save', { hidden: true });
    expect(document.activeElement).to.equal(dialogOf(id));
  });

  it('hidden keeps the base disabled state', async () => {
    const id = await open({ actions: [{ label: 'Lưu', id: 'save', disabled: true, onClick: () => {} }] });
    TdModal.setActionState(id, 'save', { hidden: true });
    TdModal.setActionState(id, 'save', { hidden: false });
    expect(btns(id)[0].disabled).to.equal(true);
  });
});

describe('v0.164.0 TdModal.setTitle', () => {
  it('replaces the title text (text only); false for an unknown id', async () => {
    const id = await open();
    expect(TdModal.setTitle(id, '<b>Đơn #12</b>')).to.equal(true);
    const t = document.getElementById(id).querySelector('.td-modal__title');
    expect(t.textContent).to.equal('<b>Đơn #12</b>');
    expect(t.querySelector('b')).to.equal(null);
    expect(nameOf(dialogOf(id))).to.equal('<b>Đơn #12</b>');
    expect(TdModal.setTitle('td-modal-nope', 'x')).to.equal(false);
  });

  it('showHeader:false: aria-label follows every setTitle', async () => {
    const id = await open({ showHeader: false, title: 'Cũ' });
    expect(dialogOf(id).getAttribute('aria-label')).to.equal('Cũ');
    TdModal.setTitle(id, 'Mới');
    expect(dialogOf(id).getAttribute('aria-label')).to.equal('Mới');
    TdModal.setTitle(id, '', { pending: true });
    expect(dialogOf(id).getAttribute('aria-label')).to.equal('Đang tải');
    TdModal.setTitle(id, 'Xong');
    expect(dialogOf(id).getAttribute('aria-label')).to.equal('Xong');
  });

  it('pending: skeleton bar + sr-only "Đang tải" = the accessible name; the next setTitle replaces it', async () => {
    const id = await open({ title: '' });
    TdModal.setTitle(id, '', { pending: true });
    const t = document.getElementById(id).querySelector('.td-modal__title');
    const bar = t.querySelector('.td-skeleton');
    expect(bar).to.not.equal(null);
    expect(bar.getAttribute('aria-hidden')).to.equal('true');
    expect(bar.getBoundingClientRect().width).to.be.greaterThan(10);
    expect(t.querySelector('.td-sr-only').textContent).to.equal('Đang tải');
    expect(nameOf(dialogOf(id))).to.equal('Đang tải');
    TdModal.setTitle(id, 'Đơn #12');
    expect(t.querySelector('.td-skeleton')).to.equal(null);
    expect(t.querySelector('.td-sr-only')).to.equal(null);
    expect(nameOf(dialogOf(id))).to.equal('Đơn #12');
  });
});
