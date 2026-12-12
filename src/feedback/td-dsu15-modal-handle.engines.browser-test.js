// K-DSU-15 — TdModal.getAction / setActionState + actions[].id + labelledBy. All opt-in: without them the dialog is
// exactly as before (no extra attributes, aria-labelledby = the title).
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
const btns = (id) => [...document.getElementById(id).querySelectorAll('.td-modal__footer .td-btn')];
const labelOf = (b) => b.querySelector('.td-btn__label').textContent;
const dialogOf = (id) => document.getElementById(id).querySelector('.td-modal__dialog');
const open = async (opts = {}) => {
  const id = TdModal.show({ title: 'Xoá album', body: '<p>Album</p>', ...opts });
  await until(() => document.getElementById(id) && dialogOf(id), 3000, 'modal');
  return id;
};
function deferred() {
  let resolve;
  const promise = new Promise((res) => { resolve = res; });
  return { promise, resolve };
}

afterEach(async () => {
  TdModal.closeAll();
  await until(() => TdModalStackManager.stack.length === 0, 3000, 'stack empty');
  await setViewport({ width: 1000, height: 700 });
  document.querySelectorAll('.td-modal').forEach((n) => n.remove());
});

describe('K-DSU-15 defaults unchanged', () => {
  it('actions without id: no extra attributes, getAction by index returns the footer button', async () => {
    const id = await open({ actions: [{ label: 'Hủy' }, { label: 'Lưu', variant: 'primary' }] });
    const [a, b] = btns(id);
    for (const x of [a, b]) {
      expect([...x.attributes].map((at) => at.name).sort()).to.deep.equal(['class', 'type']);
    }
    expect(TdModal.getAction(id, 1)).to.equal(b);
    expect(TdModal.getAction(id, 'confirm')).to.equal(null);
  });

  it('without labelledBy the dialog is named by the title (aria-labelledby), header on or off', async () => {
    const id = await open({ actions: [{ label: 'OK' }] });
    const title = document.getElementById(id).querySelector('.td-modal__title');
    expect(dialogOf(id).getAttribute('aria-labelledby')).to.equal(title.id);
    expect(dialogOf(id).hasAttribute('aria-label')).to.equal(false);
    const id2 = await open({ showHeader: false });
    expect(dialogOf(id2).hasAttribute('aria-labelledby')).to.equal(false);
    expect(dialogOf(id2).getAttribute('aria-label')).to.equal('Xoá album');
  });

  it('setActionDisabled keeps working by index', async () => {
    const id = await open({ actions: [{ label: 'A' }, { label: 'B' }] });
    expect(TdModal.setActionDisabled(id, 1, true)).to.equal(true);
    expect(btns(id)[1].disabled).to.equal(true);
    expect(TdModal.setActionDisabled(id, 1.5, true)).to.equal(false);
  });
});

describe('K-DSU-15 getAction', () => {
  it('by id and by index; null for unknown modal / ref / closed / footer-only dialogs', async () => {
    const id = await open({ actions: [{ label: 'Hủy', id: 'cancel' }, null, { label: 'Lưu', id: 'save' }] });
    const [cancel, save] = btns(id);
    expect(TdModal.getAction(id, 'cancel')).to.equal(cancel);
    expect(TdModal.getAction(id, 'save')).to.equal(save);
    expect(TdModal.getAction(id, 0)).to.equal(cancel);
    expect(TdModal.getAction(id, 2)).to.equal(save);
    expect(TdModal.getAction(id, 1), 'the null entry is no button').to.equal(null);
    for (const bad of ['nope', '', -1, 9, 1.5, null, undefined, {}]) expect(TdModal.getAction(id, bad), String(bad)).to.equal(null);
    expect(TdModal.getAction('td-modal-nope', 'save')).to.equal(null);
    const own = document.createElement('button');
    const id2 = await open({ footer: own });
    expect(TdModal.getAction(id2, 0)).to.equal(null);
    TdModal.closeById(id);
    await until(() => !document.getElementById(id), 3000, 'closed');
    expect(TdModal.getAction(id, 'save')).to.equal(null);
  });

  it('a duplicate id is ignored with a warning (the first wins); the second is still reachable by index', async () => {
    const warns = [];
    const w = console.warn;
    console.warn = (...a) => warns.push(a.join(' '));
    let id;
    try { id = await open({ actions: [{ label: 'A', id: 'x' }, { label: 'B', id: 'x' }] }); } finally { console.warn = w; }
    expect(TdModal.getAction(id, 'x')).to.equal(btns(id)[0]);
    expect(TdModal.getAction(id, 1)).to.equal(btns(id)[1]);
    expect(warns.some((m) => m.includes('duplicate action id'))).to.equal(true);
  });
});

describe('K-DSU-15 setActionState', () => {
  it('disabled is the BASE state (same as setActionDisabled) and survives busy cycles', async () => {
    const id = await open({ actions: [{ label: 'A', id: 'a' }, { label: 'B', id: 'b' }] });
    expect(TdModal.setActionState(id, 'a', { disabled: true })).to.equal(true);
    expect(btns(id)[0].disabled).to.equal(true);
    expect(TdModal.setActionState(id, 'b', { busy: true })).to.equal(true);
    expect(btns(id)[0].disabled).to.equal(true);
    expect(TdModal.setActionState(id, 'b', { busy: false })).to.equal(true);
    expect(btns(id)[0].disabled, 'still the base state after the cycle').to.equal(true);
    expect(btns(id)[1].disabled).to.equal(false);
    TdModal.setActionState(id, 0, { disabled: false });
    expect(btns(id)[0].disabled).to.equal(false);
  });

  it('label changes the text only; keys not given are untouched', async () => {
    const id = await open({ actions: [{ label: 'Lưu', id: 'save', variant: 'primary', disabled: true }] });
    expect(TdModal.setActionState(id, 'save', { label: '<b>Đang lưu</b>' })).to.equal(true);
    const b = btns(id)[0];
    expect(labelOf(b)).to.equal('<b>Đang lưu</b>');
    expect(b.querySelector('b')).to.equal(null);
    expect(b.disabled).to.equal(true);
    expect(b.classList.contains('td-btn--primary')).to.equal(true);
    TdModal.setActionState(id, 'save', { label: undefined, disabled: false });
    expect(labelOf(b)).to.equal('<b>Đang lưu</b>');
  });

  it('busy: aria-busy + spinner on that button, the other action and X locked, Escape ignored; release restores', async () => {
    const id = await open({ escapeCloses: true, actions: [{ label: 'Hủy', id: 'cancel' }, { label: 'Lưu', id: 'save', close: false }] });
    const [cancel, save] = btns(id);
    const x = document.getElementById(id).querySelector('.td-modal__close');
    expect(TdModal.setActionState(id, 'save', { busy: true })).to.equal(true);
    expect(save.getAttribute('aria-busy')).to.equal('true');
    expect(save.getAttribute('aria-disabled')).to.equal('true');
    expect(save.querySelector('.td-btn__spinner').hidden).to.equal(false);
    expect(cancel.disabled).to.equal(true);
    expect(x.disabled).to.equal(true);
    save.click();
    cancel.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await frame();
    expect(document.getElementById(id)).to.not.equal(null);
    expect(TdModal.setActionState(id, 'save', { busy: false })).to.equal(true);
    expect(save.hasAttribute('aria-busy')).to.equal(false);
    expect(save.hasAttribute('aria-disabled')).to.equal(false);
    expect(save.querySelector('.td-btn__spinner').hidden).to.equal(true);
    expect(cancel.disabled).to.equal(false);
    expect(x.disabled).to.equal(false);
  });

  it('busy while another action is busy is refused; its own pending onClick busy is never ended from outside', async () => {
    const d = deferred();
    const id = await open({ actions: [{ label: 'A', id: 'a', close: false, onClick: () => d.promise }, { label: 'B', id: 'b' }] });
    btns(id)[0].click();
    await frame();
    expect(btns(id)[0].getAttribute('aria-busy')).to.equal('true');
    expect(TdModal.setActionState(id, 'b', { busy: true })).to.equal(false);
    expect(btns(id)[1].hasAttribute('aria-busy')).to.equal(false);
    expect(TdModal.setActionState(id, 'a', { busy: false })).to.equal(true);
    expect(btns(id)[0].getAttribute('aria-busy'), 'own cycle keeps running').to.equal('true');
    d.resolve(false);
    await until(() => !btns(id)[0].hasAttribute('aria-busy'), 3000, 'own cycle end');
    expect(btns(id)[1].disabled).to.equal(false);
  });

  it('external busy while another action or the X holds focus hands focus to the dialog (not <body>)', async () => {
    const id = await open({ actions: [{ label: 'A', id: 'a' }, { label: 'B', id: 'b' }] });
    const x = document.getElementById(id).querySelector('.td-modal__close');
    for (const holder of [btns(id)[1], x]) {
      holder.focus();
      expect(document.activeElement, 'precondition').to.equal(holder);
      expect(TdModal.setActionState(id, 'a', { busy: true })).to.equal(true);
      expect(holder.disabled).to.equal(true);
      expect(document.activeElement).to.equal(dialogOf(id));
      TdModal.setActionState(id, 'a', { busy: false });
    }
  });

  it('external busy and the onClick thenable hold the button independently: it stays busy until both release', async () => {
    const d = deferred();
    const id = await open({ actions: [{ label: 'A', id: 'a', close: false, onClick: (ctx) => {
      TdModal.setActionState(ctx.id, 'a', { busy: true });
      return d.promise;
    } }, { label: 'B', id: 'b' }] });
    const [a, b] = btns(id);
    a.click();
    await frame();
    expect(a.getAttribute('aria-busy')).to.equal('true');
    d.resolve(false);
    await frame();
    await frame();
    expect(a.getAttribute('aria-busy'), 'promise settled, external hold remains').to.equal('true');
    expect(b.disabled).to.equal(true);
    expect(TdModal.setActionState(id, 'a', { busy: false })).to.equal(true);
    expect(a.hasAttribute('aria-busy')).to.equal(false);
    expect(b.disabled).to.equal(false);
    // the other order: external released while the thenable still runs
    const d2 = deferred();
    const id2 = await open({ actions: [{ label: 'A', id: 'a', close: false, onClick: (ctx) => {
      TdModal.setActionState(ctx.id, 'a', { busy: true });
      return d2.promise;
    } }] });
    const a2 = btns(id2)[0];
    a2.click();
    await frame();
    TdModal.setActionState(id2, 'a', { busy: false });
    expect(a2.getAttribute('aria-busy'), 'thenable still holds it').to.equal('true');
    d2.resolve(false);
    await until(() => !a2.hasAttribute('aria-busy'), 3000, 'both released');
  });

  it('refuses unknown targets and non-object state without throwing', async () => {
    const id = await open({ actions: [{ label: 'A', id: 'a' }] });
    expect(TdModal.setActionState(id, 'zzz', { busy: true })).to.equal(false);
    expect(TdModal.setActionState('td-modal-nope', 'a', { busy: true })).to.equal(false);
    for (const bad of [null, undefined, 'x', 3]) expect(TdModal.setActionState(id, 'a', bad), String(bad)).to.equal(false);
    expect(btns(id)[0].hasAttribute('aria-busy')).to.equal(false);
  });

  it('with shortLabel: label updates the full label; the short text stays while narrow', async () => {
    await setViewport({ width: 400, height: 700 });
    const id = await open({ actions: [{ label: 'Lưu thay đổi', shortLabel: 'Lưu', id: 'save' }] });
    const b = btns(id)[0];
    expect(labelOf(b)).to.equal('Lưu');
    TdModal.setActionState(id, 'save', { label: 'Đang lưu thay đổi' });
    expect(labelOf(b)).to.equal('Lưu');
    expect(b.getAttribute('aria-label')).to.equal('Đang lưu thay đổi');
    expect(b.getAttribute('data-tooltip')).to.equal('Đang lưu thay đổi');
    await setViewport({ width: 1000, height: 700 });
    await until(() => labelOf(b) === 'Đang lưu thay đổi', 3000, 'wide label');
    expect(b.hasAttribute('aria-label')).to.equal(false);
    TdModal.setActionState(id, 'save', { label: 'Lưu lại' });
    expect(labelOf(b)).to.equal('Lưu lại');
  });
});

describe('K-DSU-15 labelledBy', () => {
  it('HTML-string body: aria-labelledby points at the body heading, aria-label dropped', async () => {
    const id = await open({ body: '<h3 id="dsu15-h">Chỉnh sửa bài</h3><p>x</p>', labelledBy: 'dsu15-h' });
    expect(dialogOf(id).getAttribute('aria-labelledby')).to.equal('dsu15-h');
    expect(dialogOf(id).hasAttribute('aria-label')).to.equal(false);
  });

  it('Node body, header hidden: labelledBy wins over the title aria-label', async () => {
    const body = document.createElement('div');
    body.innerHTML = '<div><h3 id="dsu15-n">Tiêu đề riêng</h3></div>';
    const id = await open({ body, showHeader: false, labelledBy: 'dsu15-n' });
    expect(dialogOf(id).getAttribute('aria-labelledby')).to.equal('dsu15-n');
    expect(dialogOf(id).hasAttribute('aria-label')).to.equal(false);
  });

  it('an id outside the body (the built-in title, the page) or missing keeps the default name and warns', async () => {
    const outside = document.createElement('h1');
    outside.id = 'dsu15-out';
    document.body.appendChild(outside);
    const warns = [];
    const w = console.warn;
    console.warn = (...a) => warns.push(a.join(' '));
    try {
      const id = await open({ body: '<p>x</p>', labelledBy: 'dsu15-out' });
      const title = document.getElementById(id).querySelector('.td-modal__title');
      expect(dialogOf(id).getAttribute('aria-labelledby')).to.equal(title.id);
      const id2 = await open({ body: '<p>x</p>', labelledBy: title.id });
      expect(dialogOf(id2).getAttribute('aria-labelledby')).to.equal(document.getElementById(id2).querySelector('.td-modal__title').id);
      const id3 = await open({ body: '<p>x</p>', showHeader: false, labelledBy: 'missing' });
      expect(dialogOf(id3).getAttribute('aria-label')).to.equal('Xoá album');
    } finally {
      console.warn = w;
      outside.remove();
    }
    expect(warns.filter((m) => m.includes('labelledBy')).length).to.equal(3);
  });
});
